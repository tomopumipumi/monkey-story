import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export type SchemaTarget = "config" | "annotations";

export interface AssetCommandOptions {
	out?: string;
	pathOnly?: boolean;
}

const SCHEMA_FILE_MAP: Readonly<Record<SchemaTarget, string>> = {
	config: "monkey-story.schema.json",
	annotations: "annotations.schema.json",
};

const SCHEMA_ALIASES: Readonly<Record<string, SchemaTarget>> = {
	config: "config",
	"monkey-story": "config",
	annotations: "annotations",
	annotation: "annotations",
};

export const resolvePackageRoot = (
	fromUrl: string = import.meta.url,
): string => {
	let dir = path.dirname(fileURLToPath(fromUrl));
	for (;;) {
		if (fs.existsSync(path.join(dir, "package.json"))) {
			return dir;
		}
		const parent = path.dirname(dir);
		if (parent === dir) {
			throw new Error(
				"Could not locate monkey-story package root (package.json not found).",
			);
		}
		dir = parent;
	}
};

export function resolveBundledAssetPath(
	relativeFile: string,
	packageRoot: string = resolvePackageRoot(),
): string {
	const fullPath = path.join(packageRoot, relativeFile);
	if (!fs.existsSync(fullPath)) {
		throw new Error(
			`Bundled asset not found: ${relativeFile} (expected at ${fullPath})`,
		);
	}
	return fullPath;
}

export function normalizeSchemaTarget(
	raw: string | undefined,
): SchemaTarget | undefined {
	if (!raw) return undefined;
	return SCHEMA_ALIASES[raw.trim().toLowerCase()];
}

function emitAsset(
	relativeFile: string,
	options: AssetCommandOptions,
	io: {
		cwd?: string;
		packageRoot?: string;
		stdout?: (text: string) => void;
		stderr?: (text: string) => void;
	} = {},
): void {
	const stdout = io.stdout ?? ((text) => process.stdout.write(text));
	const stderr = io.stderr ?? ((text) => process.stderr.write(text));
	const assetPath = resolveBundledAssetPath(relativeFile, io.packageRoot);

	if (options.pathOnly) {
		stdout(`${assetPath}\n`);
		return;
	}

	const content = fs.readFileSync(assetPath, "utf-8");

	if (options.out) {
		const outPath = path.resolve(io.cwd ?? process.cwd(), options.out);
		fs.mkdirSync(path.dirname(outPath), { recursive: true });
		fs.writeFileSync(outPath, content, "utf-8");
		stderr(`Wrote ${relativeFile} to ${outPath}\n`);
		return;
	}

	stdout(content.endsWith("\n") ? content : `${content}\n`);
}

export function runAiContextCommand(
	options: AssetCommandOptions = {},
	io?: Parameters<typeof emitAsset>[2],
): void {
	emitAsset("llms-full.md", options, io);
}

export function runSchemaCommand(
	targetName: string | undefined,
	options: AssetCommandOptions = {},
	io: Parameters<typeof emitAsset>[2] = {},
): void {
	const stdout = io.stdout ?? ((text) => process.stdout.write(text));

	if (!targetName) {
		const lines = [
			"Available schemas:",
			`  config       ${SCHEMA_FILE_MAP.config}`,
			`  annotations  ${SCHEMA_FILE_MAP.annotations}`,
			"",
			"Usage: monkey-story schema <config|annotations> [-o <path>] [--path]",
			"",
		];
		stdout(lines.join("\n"));
		return;
	}

	const target = normalizeSchemaTarget(targetName);
	if (!target) {
		throw new Error(
			`Unknown schema "${targetName}". Available schemas: ${Object.keys(SCHEMA_FILE_MAP).join(", ")}`,
		);
	}

	emitAsset(SCHEMA_FILE_MAP[target], options, io);
}
