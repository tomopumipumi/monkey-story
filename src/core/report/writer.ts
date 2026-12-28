import fs from "node:fs";
import path from "node:path";
import type { CaptureReportData } from "../capture";
import { ANNOTATIONS_FILENAME } from "./annotations";
import {
	injectReportDataIntoTemplate,
	resolveReportTemplatePath,
} from "./template";

export interface WriteCaptureReportOptions {
	readonly templatePath?: string;
	readonly keepAnnotations?: boolean;
}

export const generateCaptureReportHtml = (
	data: CaptureReportData,
	templatePath: string = resolveReportTemplatePath(),
): string => {
	const templateHtml = fs.readFileSync(templatePath, "utf-8");
	return injectReportDataIntoTemplate(templateHtml, data);
};

export const writeCaptureReport = (
	reportDir: string,
	data: CaptureReportData,
	templatePathOrOptions?: string | WriteCaptureReportOptions,
): string => {
	const options: WriteCaptureReportOptions =
		typeof templatePathOrOptions === "string"
			? { templatePath: templatePathOrOptions }
			: (templatePathOrOptions ?? {});

	fs.mkdirSync(reportDir, { recursive: true });

	if (options.keepAnnotations !== true) {
		fs.rmSync(path.join(reportDir, ANNOTATIONS_FILENAME), { force: true });
	}

	const htmlPath = path.join(reportDir, "index.html");
	fs.writeFileSync(
		htmlPath,
		generateCaptureReportHtml(data, options.templatePath),
		"utf-8",
	);
	fs.writeFileSync(
		path.join(reportDir, "report.json"),
		JSON.stringify(data, null, 2),
		"utf-8",
	);
	return htmlPath;
};
