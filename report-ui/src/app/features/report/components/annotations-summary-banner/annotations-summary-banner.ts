import { Component, computed, inject, input, output, signal } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import type {
  AnnotationsSummary,
  AnnotationSourceMeta,
  ReportAnnotation,
  AnnotationCodeLocation,
} from '../../../../shared/models/annotations.model';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import {
  formatMetricValue,
  isSafeUrl,
  metricToneToBadgeTone,
  statusToBadgeTone,
} from '../../data/annotations.data';
import { AnnotationDetailList } from '../annotation-detail-list/annotation-detail-list';

@Component({
  selector: 'app-annotations-summary-banner',
  imports: [StatusBadge, AnnotationDetailList],
  templateUrl: './annotations-summary-banner.html',
  styleUrl: './annotations-summary-banner.css',
})
export class AnnotationsSummaryBanner {
  readonly summary = input<AnnotationsSummary | undefined>(undefined);
  readonly reportAnnotations = input<readonly ReportAnnotation[]>([]);
  readonly sources = input<Readonly<Record<string, AnnotationSourceMeta>>>({});
  readonly availableSourceFiles = input<ReadonlySet<string>>(new Set());

  readonly jumpToCode = output<AnnotationCodeLocation>();

  protected readonly i18n = inject(I18nStore);
  protected readonly collapsed = signal(false);

  protected readonly statusTone = computed(() => {
    const status = this.summary()?.status;
    return status ? statusToBadgeTone(status) : 'neutral';
  });

  protected readonly statusLabel = computed(() => {
    const status = this.summary()?.status;
    return status ? this.i18n.t(`annotations.status.${status}`) : '';
  });

  protected readonly baselineText = computed(() => {
    const b = this.summary()?.baseline;
    if (!b) return '';
    const parts = [b.label, b.branch, b.commit ? b.commit.slice(0, 7) : undefined].filter(Boolean);
    return parts.join(' · ');
  });

  protected readonly formatMetric = formatMetricValue;
  protected readonly metricTone = metricToneToBadgeTone;
  protected readonly isSafeUrl = isSafeUrl;

  protected toggleCollapsed(): void {
    this.collapsed.update((v) => !v);
  }
}
