import fs from "node:fs";
import path from "node:path";
import type { CaptureReportData } from "../capture";
import {
	injectReportDataIntoTemplate,
	resolveReportTemplatePath,
} from "./template";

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
	templatePath?: string,
): string => {
	fs.mkdirSync(reportDir, { recursive: true });
	const htmlPath = path.join(reportDir, "index.html");
	fs.writeFileSync(
		htmlPath,
		generateCaptureReportHtml(data, templatePath),
		"utf-8",
	);
	fs.writeFileSync(
		path.join(reportDir, "report.json"),
		JSON.stringify(data, null, 2),
		"utf-8",
	);
	return htmlPath;
};
