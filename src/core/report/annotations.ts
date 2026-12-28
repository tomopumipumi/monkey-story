export const ANNOTATIONS_FILENAME = "annotations.json";
export const ANNOTATIONS_SCHEMA_VERSION = 1 as const;

export type AnnotationStatus = "pass" | "warn" | "fail" | "info";
export type AnnotationSeverity = "pass" | "info" | "warn" | "error";
export type AnnotationMetricTone = "neutral" | "ok" | "warn" | "danger";
export type AnnotationSourceKind = "vrt" | "ai" | "lint" | "human" | "custom";
export type AnnotationRegionUnits = "px" | "ratio";

export interface AnnotationLink {
	readonly label: string;
	readonly url: string;
}

export interface AnnotationMetric {
	readonly key?: string;
	readonly label: string;
	readonly value: number | string;
	readonly unit?: string;
	readonly tone?: AnnotationMetricTone;
}

export interface AnnotationBaseline {
	readonly label?: string;
	readonly commit?: string;
	readonly branch?: string;
	readonly generatedAt?: string;
	readonly url?: string;
}

export interface AnnotationsSummary {
	readonly title?: string;
	readonly status?: AnnotationStatus;
	readonly description?: string;
	readonly baseline?: AnnotationBaseline;
	readonly metrics?: readonly AnnotationMetric[];
	readonly links?: readonly AnnotationLink[];
}

export interface AnnotationSourceMeta {
	readonly label: string;
	readonly kind?: AnnotationSourceKind;
	readonly version?: string;
	readonly model?: string;
	readonly url?: string;
	readonly generatedAt?: string;
}

export interface AnnotationTarget {
	readonly storyId?: string;
	readonly device?: string;
}

export interface AnnotationImageAsset {
	readonly label: string;
	readonly src: string;
}

export interface AnnotationImages {
	readonly before?: string;
	readonly diff?: string;
	readonly overlay?: string;
	readonly extra?: readonly AnnotationImageAsset[];
}

interface AnnotationRegionBase {
	readonly units?: AnnotationRegionUnits;
	readonly label?: string;
	readonly severity?: AnnotationSeverity;
	readonly color?: string;
}

export interface AnnotationRectRegion extends AnnotationRegionBase {
	readonly shape: "rect";
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

export interface AnnotationCircleRegion extends AnnotationRegionBase {
	readonly shape: "circle";
	readonly cx: number;
	readonly cy: number;
	readonly r: number;
}

export interface AnnotationPointRegion extends AnnotationRegionBase {
	readonly shape: "point";
	readonly x: number;
	readonly y: number;
}

export type AnnotationRegion =
	AnnotationRectRegion | AnnotationCircleRegion | AnnotationPointRegion;

export interface AnnotationCodeLocation {
	readonly file: string;
	readonly line: number;
	readonly endLine?: number;
	readonly column?: number;
}

export interface ReportAnnotation {
	readonly id?: string;
	readonly source: string;
	readonly target: AnnotationTarget;
	readonly severity: AnnotationSeverity;
	readonly label: string;
	readonly message?: string;
	readonly details?: string;
	readonly tags?: readonly string[];
	readonly metrics?: readonly AnnotationMetric[];
	readonly images?: AnnotationImages;
	readonly regions?: readonly AnnotationRegion[];
	readonly codeLocation?: AnnotationCodeLocation;
	readonly links?: readonly AnnotationLink[];
	readonly data?: Readonly<Record<string, unknown>>;
}

export interface AnnotationsDocument {
	readonly $schema?: string;
	readonly version: typeof ANNOTATIONS_SCHEMA_VERSION;
	readonly generatedAt?: string;
	readonly summary?: AnnotationsSummary;
	readonly sources?: Readonly<Record<string, AnnotationSourceMeta>>;
	readonly annotations: readonly ReportAnnotation[];
}
