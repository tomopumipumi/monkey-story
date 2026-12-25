import { Component, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../../shared/i18n/i18n.store';
import type {
  CaptureDeviceResult,
  CapturedStoryItem,
} from '../../../../../shared/models/report.model';
import { resolveStoryOutcome } from '../../../data/story-outcome.data';

@Component({
  selector: 'app-single-device-controls',
  templateUrl: './single-device-controls.html',
  styleUrl: './single-device-controls.css',
})
export class SingleDeviceControls {
  readonly story = input<CapturedStoryItem | undefined>(undefined);
  readonly devices = input.required<readonly CaptureDeviceResult[]>();
  readonly selectedDeviceId = input<string | null>(null);
  readonly actualSize = input.required<boolean>();

  readonly deviceSelect = output<string>();
  readonly prevDevice = output<void>();
  readonly nextDevice = output<void>();
  readonly toggleActualSize = output<void>();

  protected readonly i18n = inject(I18nStore);

  protected onDeviceSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.deviceSelect.emit(target.value);
  }

  protected getDeviceOptionLabel(device: CaptureDeviceResult): string {
    const currentStory = this.story();
    if (!currentStory) {
      return device.status === 'ok' ? device.deviceId : `${device.deviceId} (${device.status})`;
    }

    const outcome = resolveStoryOutcome(device, currentStory.id);
    switch (outcome.kind) {
      case 'captured':
        return device.deviceId;
      case 'skipped':
        return `${device.deviceId} (${this.i18n.t('stage.skipped')})`;
      case 'story_error':
        return `${device.deviceId} (${this.i18n.t('stage.storyError')})`;
      case 'device_error':
        return `${device.deviceId} (${outcome.status})`;
      case 'missing':
        return `${device.deviceId} (${this.i18n.t('stage.missing')})`;
    }
  }
}
