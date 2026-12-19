import { Component, computed, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import type {
  CaptureDeviceResult,
  CapturedStoryItem,
} from '../../../../shared/models/report.model';
import { ErrorBox } from '../../../../shared/ui/error-box/error-box';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';

@Component({
  selector: 'app-single-device-view',
  imports: [StatusBadge, ErrorBox],
  templateUrl: './single-device-view.html',
  styleUrl: './single-device-view.css',
})
export class SingleDeviceView {
  readonly story = input.required<CapturedStoryItem>();
  readonly device = input<CaptureDeviceResult | undefined>(undefined);
  readonly devices = input.required<readonly CaptureDeviceResult[]>();
  readonly actualSize = input.required<boolean>();

  readonly selectDevice = output<string>();
  readonly toggleActualSize = output<void>();

  protected readonly i18n = inject(I18nStore);

  protected readonly scaleLabel = computed(() =>
    this.actualSize() ? 'Scale: 1:1 (Actual)' : 'Scale: Fit',
  );
}
