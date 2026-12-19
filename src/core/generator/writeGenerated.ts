import fs from "node:fs";
import path from "node:path";
import type { ResolvedConfig } from "../../config";
import type { StoryTreeNode } from "../discovery";
import { extractManifestDevices } from "../manifest";
import { generateStoryCaptureConfigCode } from "./captureConfig";
import { generateStoryJungle } from "./jungle";
import { generateStoryManifest } from "./manifest";
import { generateStoryRegistryCode } from "./registry";
import { generateStoryTargetDeviceCode } from "./targetDevice";
import { copyStaticTemplates, resolveTemplatesDir } from "./templates";
import type { CaptureBuildOptions, GenerateResult } from "./types";

const normalizePosixPath = (p: string): string => p.replace(/\\/g, "/");

const writeDynamicFile = (
	generatedDir: string,
	relPath: string,
	content: string,
	staticFiles: ReadonlySet<string>,
): string => {
	const normalized = normalizePosixPath(relPath);
	if (staticFiles.has(normalized)) {
		throw new Error(
			`[monkey-story] Generated file collision: "${normalized}" exists both as a static ".mc" template and a dynamic output. Rename the template to ".mc.tmpl".`,
		);
	}
	const dest = path.join(generatedDir, relPath);
	fs.mkdirSync(path.dirname(dest), { recursive: true });
	fs.writeFileSync(dest, content, "utf-8");
	return dest;
};

export const writeGeneratedFiles = (
	config: ResolvedConfig,
	root: StoryTreeNode,
	templateDir: string = resolveTemplatesDir(),
	capture?: CaptureBuildOptions,
	extraDevices?: readonly string[],
): GenerateResult => {
	const generatedDir = path.resolve(config.cwd, config.outDir, "generated");
	fs.rmSync(generatedDir, { recursive: true, force: true });
	fs.mkdirSync(generatedDir, { recursive: true });

	const staticFiles = copyStaticTemplates(templateDir, generatedDir);

	const registryPath = writeDynamicFile(
		generatedDir,
		"StoryRegistry.mc",
		generateStoryRegistryCode(root),
		staticFiles,
	);

	writeDynamicFile(
		generatedDir,
		"StoryCaptureConfig.mc",
		generateStoryCaptureConfigCode(capture),
		staticFiles,
	);

	const origManifestPath = path.resolve(config.cwd, config.manifestPath);
	if (!fs.existsSync(origManifestPath)) {
		throw new Error(
			`[monkey-story] manifest.xml not found at "${origManifestPath}".`,
		);
	}

	const origManifestXml = fs.readFileSync(origManifestPath, "utf-8");

	const targetDevices =
		extraDevices && extraDevices.length > 0 ? extraDevices : [config.device];

	writeDynamicFile(
		generatedDir,
		"StoryTargetDevice.mc",
		generateStoryTargetDeviceCode(targetDevices[0] ?? config.device),
		staticFiles,
	);

	const existingProducts = new Set(extractManifestDevices(origManifestXml));
	const addedDevices = [
		...new Set(targetDevices.filter((id) => !existingProducts.has(id))),
	];
	if (addedDevices.length > 0) {
		console.log(
			`[monkey-story] Added device(s) to generated manifest.xml <iq:products>: ${addedDevices.join(", ")}`,
		);
	}

	const manifestPath = path.join(generatedDir, "manifest.xml");
	fs.writeFileSync(
		manifestPath,
		generateStoryManifest(origManifestXml, { devices: targetDevices }),
		"utf-8",
	);

	const originalJungles = config.junglePaths.map((relOrAbs) => {
		const fullPath = path.resolve(config.cwd, relOrAbs);
		if (!fs.existsSync(fullPath)) {
			throw new Error(`[monkey-story] Jungle file not found at "${fullPath}".`);
		}
		return {
			filePath: fullPath,
			content: fs.readFileSync(fullPath, "utf-8"),
		};
	});

	const junglePath = path.join(generatedDir, "monkey-story.jungle");
	fs.writeFileSync(
		junglePath,
		generateStoryJungle(
			config,
			generatedDir,
			originalJungles.length > 0 ? originalJungles : undefined,
		),
		"utf-8",
	);

	return { generatedDir, registryPath, junglePath, manifestPath };
};
