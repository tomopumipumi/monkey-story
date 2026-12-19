import { Component, computed, inject, input, output } from '@angular/core';
import { I18nStore, type Locale } from '../../../../shared/i18n/i18n.store';
import type {
  CaptureDeviceResult,
  CapturedStoryItem,
} from '../../../../shared/models/report.model';
import {
  SegmentedControl,
  type SegmentedOption,
} from '../../../../shared/ui/segmented-control/segmented-control';
import type { StageBgMode, ViewMode } from '../../report.store';

@Component({
  selector: 'app-report-toolbar',
  imports: [SegmentedControl],
  templateUrl: './report-toolbar.html',
  styleUrl: './report-toolbar.css',
})
export class ReportToolbar {
  readonly story = input<CapturedStoryItem | undefined>(undefined);
  readonly viewMode = input.required<ViewMode>();
  readonly devices = input.required<readonly CaptureDeviceResult[]>();
  readonly selectedDeviceId = input<string | null>(null);
  readonly actualSize = input.required<boolean>();
  readonly cardMinWidth = input.required<number>();
  readonly bgMode = input.required<StageBgMode>();

  readonly viewModeChange = output<ViewMode>();
  readonly deviceSelect = output<string>();
  readonly prevDevice = output<void>();
  readonly nextDevice = output<void>();
  readonly toggleActualSize = output<void>();
  readonly cardMinWidthChange = output<number>();
  readonly bgModeChange = output<StageBgMode>();

  readonly hasSources = input<boolean>(false);
  readonly showSource = input<boolean>(false);
  readonly toggleSource = output<void>();

  protected readonly i18n = inject(I18nStore);

  protected readonly viewModeOptions = computed<readonly SegmentedOption<ViewMode>[]>(() => [
    { value: 'all', label: this.i18n.t('toolbar.modeAll') },
    { value: 'single', label: this.i18n.t('toolbar.modeSingle') },
  ]);

  protected readonly folderSegments = computed(() => {
    const folderPath = this.story()?.folderPath ?? '';
    return folderPath ? folderPath.split('/').filter(Boolean) : [];
  });

  protected onDeviceSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.deviceSelect.emit(target.value);
  }

  protected onCardSizeInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.cardMinWidthChange.emit(Number(target.value));
  }

  protected onBgSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.bgModeChange.emit(target.value as StageBgMode);
  }

  protected onLocaleSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.i18n.setLocale(target.value as Locale);
  }
}
