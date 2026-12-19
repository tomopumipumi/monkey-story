import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const normalizePosixPath = (p: string): string => p.replace(/\\/g, "/");

export const resolveTemplatesDir = (): string => {
	const candidates = [
		path.resolve(__dirname, "..", "templates"),
		path.resolve(__dirname, "..", "..", "..", "templates"),
	];
	return candidates.find((dir) => fs.existsSync(dir)) ?? candidates[1] ?? "";
};

const walkFilesRecursive = (
	rootDir: string,
	currentDir: string,
	predicate: (fileName: string) => boolean,
): readonly string[] =>
	fs
		.readdirSync(currentDir, { withFileTypes: true })
		.flatMap((entry): readonly string[] => {
			const fullPath = path.join(currentDir, entry.name);
			if (entry.isDirectory()) {
				return walkFilesRecursive(rootDir, fullPath, predicate);
			}
			if (entry.isFile() && predicate(entry.name)) {
				return [path.relative(rootDir, fullPath)];
			}
			return [];
		});

export const collectStaticTemplateFiles = (
	templateDir: string,
): readonly string[] => {
	if (!fs.existsSync(templateDir)) {
		throw new Error(
			`[monkey-story] Templates directory not found at "${templateDir}".`,
		);
	}
	const files = walkFilesRecursive(templateDir, templateDir, (name) =>
		name.endsWith(".mc"),
	);
	if (files.length === 0) {
		throw new Error(
			`[monkey-story] No static ".mc" runner templates found in "${templateDir}".`,
		);
	}
	return [...files].sort();
};

export const copyStaticTemplates = (
	templateDir: string,
	generatedDir: string,
): ReadonlySet<string> => {
	const relPaths = collectStaticTemplateFiles(templateDir);
	for (const relPath of relPaths) {
		const src = path.join(templateDir, relPath);
		const dest = path.join(generatedDir, relPath);
		fs.mkdirSync(path.dirname(dest), { recursive: true });
		fs.copyFileSync(src, dest);
	}
	return new Set(relPaths.map(normalizePosixPath));
};
