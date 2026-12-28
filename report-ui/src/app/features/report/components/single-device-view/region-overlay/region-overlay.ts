import { Component, computed, input, signal } from '@angular/core';
import type { AnnotationSeverity } from '../../../../../shared/models/annotations.model';
import type { OverlayRegionItem } from '../../../data/annotations.data';

type ResolvedOverlayShape =
  | {
      readonly kind: 'rect';
      readonly key: string;
      readonly label: string;
      readonly color: string;
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly labelX: number;
      readonly labelY: number;
    }
  | {
      readonly kind: 'circle';
      readonly key: string;
      readonly label: string;
      readonly color: string;
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      readonly labelX: number;
      readonly labelY: number;
    }
  | {
      readonly kind: 'point';
      readonly key: string;
      readonly label: string;
      readonly color: string;
      readonly x: number;
      readonly y: number;
      readonly labelX: number;
      readonly labelY: number;
    };

const SEVERITY_COLORS: Readonly<Record<AnnotationSeverity, string>> = {
  error: '#f87171',
  warn: '#f59e0b',
  info: '#38bdf8',
  pass: '#22c55e',
};

@Component({
  selector: 'app-region-overlay',
  templateUrl: './region-overlay.html',
  styleUrl: './region-overlay.css',
})
export class RegionOverlay {
  readonly regions = input.required<readonly OverlayRegionItem[]>();
  readonly imageWidth = input.required<number>();
  readonly imageHeight = input.required<number>();

  protected readonly activeKey = signal<string | null>(null);

  protected readonly strokeUnit = computed(() => {
    const dim = Math.min(this.imageWidth(), this.imageHeight());
    return Math.max(1.5, dim / 180);
  });

  protected readonly shapes = computed<readonly ResolvedOverlayShape[]>(() => {
    const w = this.imageWidth();
    const h = this.imageHeight();
    if (w <= 0 || h <= 0) return [];

    const minDim = Math.min(w, h);
    return this.regions().map((item): ResolvedOverlayShape => {
      const reg = item.region;
      const isRatio = reg.units === 'ratio';
      const color = reg.color || SEVERITY_COLORS[item.severity];

      if (reg.shape === 'rect') {
        const x = isRatio ? reg.x * w : reg.x;
        const y = isRatio ? reg.y * h : reg.y;
        const width = isRatio ? reg.width * w : reg.width;
        const height = isRatio ? reg.height * h : reg.height;
        return {
          kind: 'rect',
          key: item.key,
          label: item.label,
          color,
          x,
          y,
          width,
          height,
          labelX: x,
          labelY: Math.max(14, y - 6),
        };
      }

      if (reg.shape === 'circle') {
        const cx = isRatio ? reg.cx * w : reg.cx;
        const cy = isRatio ? reg.cy * h : reg.cy;
        const r = isRatio ? reg.r * minDim : reg.r;
        return {
          kind: 'circle',
          key: item.key,
          label: item.label,
          color,
          cx,
          cy,
          r,
          labelX: cx,
          labelY: Math.max(14, cy - r - 6),
        };
      }

      const x = isRatio ? reg.x * w : reg.x;
      const y = isRatio ? reg.y * h : reg.y;
      return {
        kind: 'point',
        key: item.key,
        label: item.label,
        color,
        x,
        y,
        labelX: x + 10,
        labelY: Math.max(14, y - 10),
      };
    });
  });

  protected readonly activeShape = computed(() => {
    const key = this.activeKey();
    if (!key) return null;
    return this.shapes().find((s) => s.key === key) ?? null;
  });

  protected readonly tooltipStyle = computed(() => {
    const shape = this.activeShape();
    const w = this.imageWidth();
    const h = this.imageHeight();
    if (!shape || w <= 0 || h <= 0) return null;

    const leftPct = Math.min(92, Math.max(8, (shape.labelX / w) * 100));
    const topPct = Math.min(92, Math.max(8, (shape.labelY / h) * 100));
    return { left: `${leftPct}%`, top: `${topPct}%`, borderColor: shape.color };
  });

  protected setActive(key: string | null): void {
    this.activeKey.set(key);
  }
}
