import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { I18nStore } from '../../../../../shared/i18n/i18n.store';
import type { ReportAnnotation } from '../../../../../shared/models/annotations.model';
import {
  SegmentedControl,
  type SegmentedOption,
} from '../../../../../shared/ui/segmented-control/segmented-control';
import { collectComparisonImages, collectOverlayRegions } from '../../../data/annotations.data';
import { RegionOverlay } from '../region-overlay/region-overlay';

export type CompareViewMode = 'after' | 'before' | 'diff' | 'overlay' | 'split' | `extra:${number}`;

@Component({
  selector: 'app-image-compare-stage',
  imports: [SegmentedControl, RegionOverlay],
  templateUrl: './image-compare-stage.html',
  styleUrl: './image-compare-stage.css',
})
export class ImageCompareStage {
  readonly afterSrc = input.required<string>();
  readonly alt = input.required<string>();
  readonly actualSize = input.required<boolean>();
  readonly annotations = input<readonly ReportAnnotation[]>([]);

  readonly toggleActualSize = output<void>();

  protected readonly i18n = inject(I18nStore);
  protected readonly mode = signal<CompareViewMode>('after');
  protected readonly showRegions = signal<boolean>(true);
  protected readonly splitPercent = signal<number>(50);
  protected readonly imageDimensions = signal<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  protected readonly images = computed(() => collectComparisonImages(this.annotations()));
  protected readonly regions = computed(() => collectOverlayRegions(this.annotations()));

  protected readonly modeOptions = computed<readonly SegmentedOption<CompareViewMode>[]>(() => {
    const imgs = this.images();
    const options: SegmentedOption<CompareViewMode>[] = [
      { value: 'after', label: this.i18n.t('compare.after') },
    ];
    if (imgs.before) {
      options.push({ value: 'before', label: this.i18n.t('compare.before') });
      options.push({ value: 'split', label: this.i18n.t('compare.split') });
    }
    if (imgs.diff) {
      options.push({ value: 'diff', label: this.i18n.t('compare.diff') });
    }
    if (imgs.overlay) {
      options.push({ value: 'overlay', label: this.i18n.t('compare.overlay') });
    }
    imgs.extra.forEach((asset, idx) => {
      options.push({ value: `extra:${idx}`, label: asset.label });
    });
    return options;
  });

  protected readonly hasCompareControls = computed(
    () => this.modeOptions().length > 1 || this.regions().length > 0,
  );

  protected readonly activeSingleSrc = computed(() => {
    const currentMode = this.mode();
    const imgs = this.images();
    if (currentMode === 'before' && imgs.before) return imgs.before;
    if (currentMode === 'diff' && imgs.diff) return imgs.diff;
    if (currentMode === 'overlay' && imgs.overlay) return imgs.overlay;
    if (currentMode.startsWith('extra:')) {
      const idx = Number(currentMode.slice(6));
      const asset = imgs.extra[idx];
      if (asset) return asset.src;
    }
    return this.afterSrc();
  });

  protected readonly shouldRenderRegions = computed(
    () =>
      this.showRegions() &&
      this.regions().length > 0 &&
      (this.mode() === 'after' || this.mode() === 'overlay'),
  );

  constructor() {
    // Reset to 'after' if the current mode is unavailable after story/device change.
    effect(() => {
      const available = this.modeOptions();
      const current = this.mode();
      if (!available.some((opt) => opt.value === current)) {
        this.mode.set('after');
      }
    });
  }

  protected setMode(next: CompareViewMode): void {
    this.mode.set(next);
  }

  protected toggleRegions(): void {
    this.showRegions.update((v) => !v);
  }

  protected onSplitInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.splitPercent.set(Number(target.value));
  }

  protected onImageLoad(event: Event): void {
    const img = event.target as HTMLImageElement;
    if (img.naturalWidth > 0 && img.naturalHeight > 0) {
      this.imageDimensions.set({
        width: img.naturalWidth,
        height: img.naturalHeight,
      });
    }
  }
}
