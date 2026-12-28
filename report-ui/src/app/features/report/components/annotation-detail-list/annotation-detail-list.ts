import { Component, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import type {
  AnnotationCodeLocation,
  AnnotationSeverity,
  AnnotationSourceMeta,
  ReportAnnotation,
} from '../../../../shared/models/annotations.model';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import {
  formatMetricValue,
  isSafeUrl,
  type MarkdownBlock,
  metricToneToBadgeTone,
  parseSimpleMarkdown,
  severityToBadgeTone,
} from '../../data/annotations.data';

@Component({
  selector: 'app-annotation-detail-list',
  imports: [StatusBadge],
  templateUrl: './annotation-detail-list.html',
  styleUrl: './annotation-detail-list.css',
})
export class AnnotationDetailList {
  readonly title = input<string | undefined>(undefined);
  readonly annotations = input.required<readonly ReportAnnotation[]>();
  readonly sources = input<Readonly<Record<string, AnnotationSourceMeta>>>({});
  readonly allowDeviceSelect = input<boolean>(false);
  readonly availableSourceFiles = input<ReadonlySet<string>>(new Set());

  readonly selectDevice = output<string>();
  readonly jumpToCode = output<AnnotationCodeLocation>();

  protected readonly i18n = inject(I18nStore);
  protected readonly severityTone = severityToBadgeTone;
  protected readonly metricTone = metricToneToBadgeTone;
  protected readonly formatMetric = formatMetricValue;
  protected readonly isSafeUrl = isSafeUrl;

  protected canJumpToCode(loc: AnnotationCodeLocation): boolean {
    return this.availableSourceFiles().has(loc.file);
  }

  protected formatCodeLocation(loc: AnnotationCodeLocation): string {
    const range =
      loc.endLine && loc.endLine > loc.line ? `L${loc.line}-L${loc.endLine}` : `L${loc.line}`;
    return `${loc.file}:${range}`;
  }

  protected severityLabel(severity: AnnotationSeverity): string {
    return this.i18n.t(`annotations.severity.${severity}`);
  }

  protected getSourceLabel(sourceKey: string): string {
    const meta = this.sources()[sourceKey];
    if (!meta) return sourceKey;
    return meta.model ? `${meta.label} (${meta.model})` : meta.label;
  }

  protected parseDetails(details: string): readonly MarkdownBlock[] {
    return parseSimpleMarkdown(details);
  }
}
