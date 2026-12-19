export type CaptureWindowFn = (destPngPath: string) => Promise<void>;

export interface CaptureSession {
	readonly capture: CaptureWindowFn;
	readonly dispose: () => Promise<void>;
}
