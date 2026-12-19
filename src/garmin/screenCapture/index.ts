export { createCustomCommandCapture } from "./custom";
export {
	assertSimulatorCaptureDependencies,
	hasExecutableInPath,
} from "./preflight";
export {
	type CreateSimulatorCaptureSessionOptions,
	captureSimulatorWindow,
	createSimulatorCaptureSession,
} from "./session";
export type { CaptureSession, CaptureWindowFn } from "./types";
