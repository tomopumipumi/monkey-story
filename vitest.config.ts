import fs from "node:fs";
import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
	plugins: [
		{
			name: "raw-ps1-loader",
			transform(_code, id) {
				if (id.endsWith(".ps1") || id.endsWith(".jxa")) {
					const content = fs.readFileSync(id, "utf-8");
					return {
						code: `export default ${JSON.stringify(content)};`,
						map: null,
					};
				}
				return null;
			},
		},
	],
	test: {
		include: ["src/**/*.{test,spec}.ts", "test/**/*.{test,spec}.ts"],
		exclude: [
			...configDefaults.exclude,
			"report-ui/**",
			"examples/**",
			".pnpm-store/**",
		],
		passWithNoTests: true,
	},
});
