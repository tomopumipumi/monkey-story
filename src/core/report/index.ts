export {
	ANNOTATIONS_FILENAME,
	ANNOTATIONS_SCHEMA_VERSION,
	type AnnotationBaseline,
	type AnnotationCircleRegion,
	type AnnotationCodeLocation,
	type AnnotationImageAsset,
	type AnnotationImages,
	type AnnotationLink,
	type AnnotationMetric,
	type AnnotationMetricTone,
	type AnnotationPointRegion,
	type AnnotationRectRegion,
	type AnnotationRegion,
	type AnnotationRegionUnits,
	type AnnotationSeverity,
	type AnnotationSourceKind,
	type AnnotationSourceMeta,
	type AnnotationStatus,
	type AnnotationsDocument,
	type AnnotationsSummary,
	type AnnotationTarget,
	type ReportAnnotation,
} from "./annotations";
export {
	injectReportDataIntoTemplate,
	REPORT_DATA_PLACEHOLDER,
} from "./template";
export {
	generateCaptureReportHtml,
	type WriteCaptureReportOptions,
	writeCaptureReport,
} from "./writer";
