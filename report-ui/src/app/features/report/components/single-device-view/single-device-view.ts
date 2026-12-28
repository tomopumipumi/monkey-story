import { Component, computed, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import type { ReportAnnotation } from '../../../../shared/models/annotations.model';
import type {
  CaptureDeviceResult,
  CapturedStoryItem,
} from '../../../../shared/models/report.model';
import { resolveStoryOutcome } from '../../data/story-outcome.data';
import { StoryOutcomeBadge } from '../story-outcome/story-outcome-badge';
import { StoryOutcomeFallback } from '../story-outcome/story-outcome-fallback';
import { DeviceFilmstrip } from './device-filmstrip/device-filmstrip';
import { ImageCompareStage } from './image-compare-stage/image-compare-stage';

@Component({
  selector: 'app-single-device-view',
  imports: [StoryOutcomeBadge, StoryOutcomeFallback, DeviceFilmstrip, ImageCompareStage],
  templateUrl: './single-device-view.html',
  styleUrl: './single-device-view.css',
})
export class SingleDeviceView {
  readonly story = input.required<CapturedStoryItem>();
  readonly device = input<CaptureDeviceResult | undefined>(undefined);
  readonly devices = input.required<readonly CaptureDeviceResult[]>();
  readonly actualSize = input.required<boolean>();
  readonly annotations = input<readonly ReportAnnotation[]>([]);

  readonly selectDevice = output<string>();
  readonly toggleActualSize = output<void>();

  protected readonly i18n = inject(I18nStore);

  protected readonly outcome = computed(() => {
    const current = this.device();
    return current ? resolveStoryOutcome(current, this.story().id) : undefined;
  });

  protected readonly scaleLabel = computed(() =>
    this.actualSize()
      ? this.i18n.t('stage.scaleActualCaption')
      : this.i18n.t('stage.scaleFitCaption'),
  );
}
