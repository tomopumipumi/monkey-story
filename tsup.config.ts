import { readFileSync } from "node:fs";
import { defineConfig } from "tsup";

const pkg = JSON.parse(
	readFileSync(new URL("./package.json", import.meta.url), "utf8"),
) as { version: string };

const versionDefine = {
	__MONKEY_STORY_VERSION__: JSON.stringify(pkg.version),
};

const sharedLoader = {
	".ps1": "text",
	".jxa": "text",
} as const;

export default defineConfig([
	{
		entry: { index: "src/index.ts" },
		format: ["esm"],
		dts: true,
		clean: false,
		target: "node20",
		loader: sharedLoader,
		define: versionDefine,
	},
	{
		entry: { cli: "src/cli.ts" },
		format: ["esm"],
		dts: false,
		target: "node20",
		banner: {
			js: "#!/usr/bin/env node",
		},
		loader: sharedLoader,
		define: versionDefine,
	},
]);
