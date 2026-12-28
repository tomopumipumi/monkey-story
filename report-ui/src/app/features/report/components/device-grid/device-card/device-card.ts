import { Component, computed, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../../shared/i18n/i18n.store';
import type {
  AnnotationSeverity,
  ReportAnnotation,
} from '../../../../../shared/models/annotations.model';
import type {
  CaptureDeviceResult,
  CapturedStoryItem,
} from '../../../../../shared/models/report.model';
import { StatusBadge } from '../../../../../shared/ui/status-badge/status-badge';
import { severityToBadgeTone } from '../../../data/annotations.data';
import { resolveStoryOutcome } from '../../../data/story-outcome.data';
import { StoryOutcomeBadge } from '../../story-outcome/story-outcome-badge';
import { StoryOutcomeFallback } from '../../story-outcome/story-outcome-fallback';

@Component({
  selector: 'app-device-card',
  imports: [StoryOutcomeBadge, StoryOutcomeFallback, StatusBadge],
  templateUrl: './device-card.html',
  styleUrl: './device-card.css',
})
export class DeviceCard {
  readonly story = input.required<CapturedStoryItem>();
  readonly device = input.required<CaptureDeviceResult>();
  readonly annotations = input<readonly ReportAnnotation[]>([]);

  readonly selectDevice = output<string>();

  protected readonly i18n = inject(I18nStore);
  protected readonly outcome = computed(() => resolveStoryOutcome(this.device(), this.story().id));
  protected readonly topAnnotation = computed(() => this.annotations()[0]);
  protected readonly extraAnnotationCount = computed(() =>
    Math.max(0, this.annotations().length - 1),
  );
  protected readonly severityTone = severityToBadgeTone;

  protected severityLabel(severity: AnnotationSeverity): string {
    return this.i18n.t(`annotations.severity.${severity}`);
  }
}
