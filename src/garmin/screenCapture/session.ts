import fs from "node:fs";
import path from "node:path";
import {
	captureLinuxSimulator,
	captureMacSimulator,
	createWindowsCaptureSession,
} from "./platforms";
import { assertSimulatorCaptureDependencies } from "./preflight";
import type { CaptureSession, CaptureWindowFn } from "./types";

export interface CreateSimulatorCaptureSessionOptions {
	readonly env?: NodeJS.ProcessEnv;
}

export const createSimulatorCaptureSession = (
	options: CreateSimulatorCaptureSessionOptions = {},
): CaptureSession => {
	assertSimulatorCaptureDependencies();

	if (process.platform === "win32") {
		return createWindowsCaptureSession();
	}

	const capture: CaptureWindowFn = async (destPngPath: string) => {
		fs.mkdirSync(path.dirname(destPngPath), { recursive: true });
		if (process.platform === "darwin") {
			return captureMacSimulator(destPngPath);
		}
		return captureLinuxSimulator(destPngPath, options.env);
	};

	return {
		capture,
		dispose: async () => {},
	};
};

export const captureSimulatorWindow: CaptureWindowFn = async (
	destPngPath: string,
): Promise<void> => {
	const session = createSimulatorCaptureSession();
	try {
		await session.capture(destPngPath);
	} finally {
		await session.dispose();
	}
};
