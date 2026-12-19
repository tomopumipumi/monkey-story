import { exec } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import { assertPngCreated } from "./common";
import type { CaptureWindowFn } from "./types";

const execAsync = promisify(exec);

export const createCustomCommandCapture =
	(
		commandTemplate: string,
		env: NodeJS.ProcessEnv = process.env,
	): CaptureWindowFn =>
	async (destPngPath: string): Promise<void> => {
		fs.mkdirSync(path.dirname(destPngPath), { recursive: true });
		const quoted = `"${destPngPath.replace(/"/g, '\\"')}"`;
		const cmd = commandTemplate.includes("{output}")
			? commandTemplate.replace(/\{output\}/g, quoted)
			: `${commandTemplate} ${quoted}`;

		await execAsync(cmd, {
			env: { ...env, MONKEY_STORY_OUT: destPngPath },
		});
		assertPngCreated(
			destPngPath,
			`Check custom captureCommand: "${commandTemplate}".`,
		);
	};
