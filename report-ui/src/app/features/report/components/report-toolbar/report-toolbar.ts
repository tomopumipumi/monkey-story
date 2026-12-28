import { Component, computed, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import type {
  CaptureDeviceResult,
  CapturedStoryItem,
} from '../../../../shared/models/report.model';
import {
  SegmentedControl,
  type SegmentedOption,
} from '../../../../shared/ui/segmented-control/segmented-control';
import type { StageBgMode, ViewMode } from '../../report.store';
import { GridSizeSlider } from './grid-size-slider/grid-size-slider';
import { SingleDeviceControls } from './single-device-controls/single-device-controls';
import { StoryBreadcrumb } from './story-breadcrumb/story-breadcrumb';
import { ToolbarPreferences } from './toolbar-preferences/toolbar-preferences';

@Component({
  selector: 'app-report-toolbar',
  imports: [
    SegmentedControl,
    StoryBreadcrumb,
    SingleDeviceControls,
    GridSizeSlider,
    ToolbarPreferences,
  ],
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
  readonly hasSources = input<boolean>(false);
  readonly showSource = input<boolean>(false);
  readonly hasAnnotations = input<boolean>(false);
  readonly sidebarOpen = input<boolean>(true);

  readonly viewModeChange = output<ViewMode>();
  readonly deviceSelect = output<string>();
  readonly prevDevice = output<void>();
  readonly nextDevice = output<void>();
  readonly toggleActualSize = output<void>();
  readonly cardMinWidthChange = output<number>();
  readonly bgModeChange = output<StageBgMode>();
  readonly toggleSource = output<void>();
  readonly toggleSidebar = output<void>();
  readonly loadAnnotationsFile = output<string>();
  readonly clearAnnotations = output<void>();

  protected readonly i18n = inject(I18nStore);

  protected readonly viewModeOptions = computed<readonly SegmentedOption<ViewMode>[]>(() => [
    { value: 'all', label: this.i18n.t('toolbar.modeAll') },
    { value: 'single', label: this.i18n.t('toolbar.modeSingle') },
  ]);

  protected async onAnnotationsFileSelected(event: Event): Promise<void> {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (!file) return;

    try {
      const text = await file.text();
      this.loadAnnotationsFile.emit(text);
    } finally {
      inputEl.value = '';
    }
  }
}
