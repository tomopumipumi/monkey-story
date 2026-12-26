import fs from "node:fs";
import path from "node:path";
import {
	type CaptureSession,
	compileStories,
	createCustomCommandCapture,
	createDisplaySession,
	createSimulatorCaptureSession,
	createSimulatorController,
	type DisplaySession,
	isSimulatorRunning,
	resolveSdkBin,
} from "../../garmin";
import { type KeepAwakeSession, startKeepAwake } from "../../utils";
import { generateStoryTargetDeviceCode } from "../generator";
import { captureSingleDevice } from "./deviceCapture";
import { attachStorySources } from "./storySources";
import type {
	CaptureDeviceResult,
	CapturedStoryItem,
	CaptureReportData,
	RunAllDeviceCapturesOptions,
} from "./types";

const WSLG_HEADLESS_HINT_THRESHOLD = 5;

const sleep = (ms: number): Promise<void> =>
	new Promise((resolve) => setTimeout(resolve, ms));

const createCaptureSession = (
	options: RunAllDeviceCapturesOptions,
	env: NodeJS.ProcessEnv,
): CaptureSession => {
	if (options.captureWindow) {
		return { capture: options.captureWindow, dispose: async () => {} };
	}
	if (options.captureCommand) {
		return {
			capture: createCustomCommandCapture(options.captureCommand, env),
			dispose: async () => {},
		};
	}
	return createSimulatorCaptureSession({ env });
};

const writeTargetDeviceForBuild = (
	junglePath: string,
	deviceId: string,
): void => {
	if (!fs.existsSync(junglePath)) return;
	const targetDevicePath = path.join(
		path.dirname(junglePath),
		"StoryTargetDevice.mc",
	);
	fs.writeFileSync(
		targetDevicePath,
		generateStoryTargetDeviceCode(deviceId),
		"utf-8",
	);
};

export const runAllDeviceCaptures = async (
	options: RunAllDeviceCapturesOptions,
): Promise<CaptureReportData> => {
	const sdkBin = resolveSdkBin(options.sdkBinDir);
	const simulator = createSimulatorController();
	const displaySession: DisplaySession = await createDisplaySession(
		options.displayMode ?? "auto",
		{ onLog: options.onProgress },
	);

	options.onProgress?.(
		`[monkey-story] Display mode: ${displaySession.summary}`,
	);

	if (
		displaySession.isWslg &&
		displaySession.mode === "gui" &&
		options.devices.length >= WSLG_HEADLESS_HINT_THRESHOLD
	) {
		options.onProgress?.(
			`[monkey-story] Hint: Capturing ${options.devices.length} devices under WSLg. To avoid screen-lock or focus interruption, you can also use "--headless" (requires xvfb).`,
		);
	}

	let captureSession: CaptureSession | null = null;
	let keepAwake: KeepAwakeSession | null = null;

	const storyMap = new Map<string, CapturedStoryItem>();
	const results: CaptureDeviceResult[] = [];
	const betweenDelayMs = options.betweenDevicesDelayMs ?? 350;

	try {
		captureSession = createCaptureSession(options, displaySession.env);
		keepAwake = options.keepAwake !== false ? startKeepAwake() : null;

		if (keepAwake?.backend === "container") {
			options.onProgress?.(
				"[monkey-story] Running inside a container: cannot prevent host OS sleep. Keep the host awake during long captures.",
			);
		}

		if (options.autoStartSimulator !== false) {
			if (await isSimulatorRunning()) {
				options.onProgress?.(
					"[monkey-story] Existing Connect IQ simulator detected. Stopping it for a clean start...",
				);
				const stopped = await simulator.stop();
				if (!stopped) {
					throw new Error(
						`[monkey-story] Could not stop the existing Connect IQ simulator instance. Close it manually and retry.`,
					);
				}
			}
			await simulator.ensureRunning(sdkBin, undefined, displaySession.env);
		}

		const prgDir = path.join(options.outDir, "capture-prgs");
		fs.rmSync(prgDir, { recursive: true, force: true });
		fs.mkdirSync(prgDir, { recursive: true });

		const imagesDir = path.join(options.reportDir, "images");
		fs.rmSync(imagesDir, { recursive: true, force: true });
		fs.mkdirSync(imagesDir, { recursive: true });

		for (const [i, deviceId] of options.devices.entries()) {
			options.onProgress?.(
				`[monkey-story] (${i + 1}/${options.devices.length}) Building for ${deviceId}...`,
			);
			writeTargetDeviceForBuild(options.junglePath, deviceId);
			const prgPath = path.join(prgDir, `${deviceId}.prg`);

			try {
				await compileStories({
					sdkBin,
					device: deviceId,
					developerKey: options.developerKeyPath,
					junglePath: options.junglePath,
					outputPath: prgPath,
					typecheckLevel: options.typecheckLevel ?? 3,
					warnings: true,
					onLog: options.onProgress,
				});
			} catch (err) {
				const message = err instanceof Error ? err.message : String(err);
				options.onProgress?.(
					`[monkey-story] Build failed for ${deviceId}: ${message}`,
				);
				results.push({
					deviceId,
					status: "build_failed",
					error: message,
					images: {},
				});
				continue;
			}

			options.onProgress?.(
				`[monkey-story] Capturing stories on ${deviceId}...`,
			);
			try {
				const { images, skipped, errors } = await captureSingleDevice(
					sdkBin,
					deviceId,
					prgPath,
					captureSession.capture,
					options,
					storyMap,
				);
				results.push({
					deviceId,
					status: "ok",
					images,
					...(Object.keys(skipped).length > 0 ? { skipped } : {}),
					...(Object.keys(errors).length > 0 ? { errors } : {}),
				});
			} catch (err) {
				const message = err instanceof Error ? err.message : String(err);
				options.onProgress?.(
					`[monkey-story] Runtime failed for ${deviceId}: ${message}`,
				);
				results.push({
					deviceId,
					status: "runtime_failed",
					error: message,
					images: {},
				});
			}

			if (i < options.devices.length - 1 && betweenDelayMs > 0) {
				await sleep(betweenDelayMs);
			}
		}
	} finally {
		await captureSession?.dispose();
		await simulator.stopIfSpawned();
		await displaySession.dispose();
		await keepAwake?.stop();
	}

	const sortedStories = [...storyMap.values()].sort(
		(a, b) => a.order - b.order,
	);
	const { stories, sources } = attachStorySources(
		sortedStories,
		options.storySources,
	);

	return {
		generatedAt: new Date().toISOString(),
		projectName: options.projectName,
		devices: results,
		stories,
		...(sources ? { sources } : {}),
	};
};
