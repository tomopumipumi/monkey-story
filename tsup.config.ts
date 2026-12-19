import { defineConfig } from "tsup";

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
	},
]);
