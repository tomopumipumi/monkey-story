export type DeviceCaptureStatus = 'ok' | 'build_failed' | 'runtime_failed';

export interface StorySourceLocation {
  readonly filePath: string;
  readonly startLine?: number;
  readonly endLine?: number;
}

export interface CapturedStoryItem {
  readonly id: string;
  readonly folderPath: string;
  readonly label: string;
  readonly order: number;
  readonly source?: StorySourceLocation;
}

export interface CaptureDeviceResult {
  readonly deviceId: string;
  readonly status: DeviceCaptureStatus;
  readonly error?: string;
  readonly images: Readonly<Record<string, string>>;
  readonly skipped?: Readonly<Record<string, string>>;
  readonly errors?: Readonly<Record<string, string>>;
}

export interface CaptureReportData {
  readonly generatedAt: string;
  readonly projectName: string;
  readonly devices: readonly CaptureDeviceResult[];
  readonly stories: readonly CapturedStoryItem[];
  readonly sources?: Readonly<Record<string, string>>;
}
