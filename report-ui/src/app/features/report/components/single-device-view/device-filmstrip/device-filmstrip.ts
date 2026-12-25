import { Component, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../../shared/i18n/i18n.store';
import type { CaptureDeviceResult } from '../../../../../shared/models/report.model';
import { resolveStoryOutcome, type StoryDeviceOutcome } from '../../../data/story-outcome.data';

@Component({
  selector: 'app-device-filmstrip',
  templateUrl: './device-filmstrip.html',
  styleUrl: './device-filmstrip.css',
})
export class DeviceFilmstrip {
  readonly storyId = input.required<string>();
  readonly devices = input.required<readonly CaptureDeviceResult[]>();
  readonly selectedDeviceId = input.required<string>();

  readonly selectDevice = output<string>();

  protected readonly i18n = inject(I18nStore);

  protected getOutcome(device: CaptureDeviceResult): StoryDeviceOutcome {
    return resolveStoryOutcome(device, this.storyId());
  }
}
