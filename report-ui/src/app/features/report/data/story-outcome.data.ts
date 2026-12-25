import type { CaptureDeviceResult, DeviceCaptureStatus } from '../../../shared/models/report.model';

export type StoryDeviceOutcome =
  | { readonly kind: 'captured'; readonly imageSrc: string }
  | { readonly kind: 'skipped'; readonly reason: string }
  | { readonly kind: 'story_error'; readonly message: string }
  | {
      readonly kind: 'device_error';
      readonly status: Exclude<DeviceCaptureStatus, 'ok'>;
      readonly message?: string;
    }
  | { readonly kind: 'missing' };

export const resolveStoryOutcome = (
  device: CaptureDeviceResult,
  storyId: string,
): StoryDeviceOutcome => {
  const imageSrc = device.images[storyId];
  if (imageSrc) {
    return { kind: 'captured', imageSrc };
  }

  const skipReason = device.skipped?.[storyId];
  if (skipReason !== undefined) {
    return { kind: 'skipped', reason: skipReason };
  }

  const storyError = device.errors?.[storyId];
  if (storyError !== undefined) {
    return { kind: 'story_error', message: storyError };
  }

  if (device.status !== 'ok') {
    return {
      kind: 'device_error',
      status: device.status,
      message: device.error,
    };
  }

  return { kind: 'missing' };
};

export const countStoryErrors = (
  devices: readonly CaptureDeviceResult[],
): ReadonlyMap<string, number> => {
  const counts = new Map<string, number>();
  for (const device of devices) {
    if (!device.errors) continue;
    for (const storyId of Object.keys(device.errors)) {
      counts.set(storyId, (counts.get(storyId) ?? 0) + 1);
    }
  }
  return counts;
};
