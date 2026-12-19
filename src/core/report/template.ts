import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { CaptureReportData } from "../capture";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const REPORT_DATA_PLACEHOLDER = "__MONKEY_STORY_REPORT_DATA__";

export const resolveReportTemplatePath = (): string => {
	const candidates = [
		path.resolve(__dirname, "report-template", "index.html"),
		path.resolve(
			__dirname,
			"..",
			"..",
			"..",
			"dist",
			"report-template",
			"index.html",
		),
	];

	const found = candidates.find((p) => fs.existsSync(p));
	if (!found) {
		throw new Error(
			`[monkey-story] Report HTML template not found. Checked:\n` +
				candidates.map((c) => `  - ${c}`).join("\n") +
				`\nRun "pnpm build:report" to build the report template.`,
		);
	}
	return found;
};

const escapeJsonForScript = (data: unknown): string =>
	JSON.stringify(data)
		.replace(/</g, "\\u003c")
		.replace(/\u2028/g, "\\u2028")
		.replace(/\u2029/g, "\\u2029");

const escapeHtml = (value: string): string =>
	value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");

export const injectReportDataIntoTemplate = (
	templateHtml: string,
	data: CaptureReportData,
): string => {
	if (!templateHtml.includes(REPORT_DATA_PLACEHOLDER)) {
		throw new Error(
			`[monkey-story] Report template is missing placeholder "${REPORT_DATA_PLACEHOLDER}".`,
		);
	}

	const title = escapeHtml(`${data.projectName} - monkey-story Capture Report`);
	const embeddedJson = escapeJsonForScript(data);

	return templateHtml
		.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${title}</title>`)
		.replace(REPORT_DATA_PLACEHOLDER, () => embeddedJson);
};
