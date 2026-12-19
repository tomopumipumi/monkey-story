import fs from "node:fs";

export const assertPngCreated = (destPngPath: string, hint: string): void => {
	if (!fs.existsSync(destPngPath) || fs.statSync(destPngPath).size === 0) {
		throw new Error(
			`[monkey-story] Screenshot file was not created at "${destPngPath}". ${hint}`,
		);
	}
};
