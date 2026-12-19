import { Component, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import type {
  CaptureDeviceResult,
  CapturedStoryItem,
} from '../../../../shared/models/report.model';
import { ErrorBox } from '../../../../shared/ui/error-box/error-box';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';

@Component({
  selector: 'app-device-grid',
  imports: [StatusBadge, ErrorBox],
  templateUrl: './device-grid.html',
  styleUrl: './device-grid.css',
})
export class DeviceGrid {
  readonly story = input.required<CapturedStoryItem>();
  readonly devices = input.required<readonly CaptureDeviceResult[]>();
  readonly cardMinWidth = input<number>(250);

  readonly selectDevice = output<string>();

  protected readonly i18n = inject(I18nStore);
}
