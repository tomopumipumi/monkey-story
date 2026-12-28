import { Component, computed, DestroyRef, effect, inject, signal } from '@angular/core';
import { I18nStore } from '../../shared/i18n/i18n.store';
import { EmptyState } from '../../shared/ui/empty-state/empty-state';
import { AnnotationDetailList } from './components/annotation-detail-list/annotation-detail-list';
import { AnnotationsSummaryBanner } from './components/annotations-summary-banner/annotations-summary-banner';
import { DeviceGrid } from './components/device-grid/device-grid';
import { ReportToolbar } from './components/report-toolbar/report-toolbar';
import { SidebarResizer } from './components/sidebar-resizer/sidebar-resizer';
import { SidebarTree } from './components/sidebar-tree/sidebar-tree';
import { SingleDeviceView } from './components/single-device-view/single-device-view';
import { SourcePanelResizer } from './components/source-panel-resizer/source-panel-resizer';
import { StorySourcePanel } from './components/story-source-panel/story-source-panel';
import {
  COMPACT_VIEWPORT_QUERY,
  getMaxSourcePanelHeight,
  ReportStore,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  SOURCE_PANEL_MIN_HEIGHT,
} from './report.store';

@Component({
  selector: 'app-report-shell',
  imports: [
    SidebarTree,
    SidebarResizer,
    ReportToolbar,
    AnnotationsSummaryBanner,
    AnnotationDetailList,
    DeviceGrid,
    SingleDeviceView,
    SourcePanelResizer,
    StorySourcePanel,
    EmptyState,
  ],
  host: {
    '(window:keydown)': 'onKeydown($event)',
    '(window:resize)': 'onWindowResize()',
    '(window:dragenter)': 'onDragEnter($event)',
    '(window:dragover)': 'onDragOver($event)',
    '(window:dragleave)': 'onDragLeave($event)',
    '(window:drop)': 'onDrop($event)',
  },
  templateUrl: './report-shell.html',
  styleUrl: './report-shell.css',
})
export class ReportShell {
  protected readonly store = inject(ReportStore);
  protected readonly i18n = inject(I18nStore);
  protected readonly minSidebarWidth = SIDEBAR_MIN_WIDTH;
  protected readonly maxSidebarWidth = SIDEBAR_MAX_WIDTH;
  protected readonly minSourcePanelHeight = SOURCE_PANEL_MIN_HEIGHT;
  protected readonly maxSourcePanelHeight = signal(getMaxSourcePanelHeight());
  protected readonly isResizing = signal(false);
  protected readonly isResizingSource = signal(false);
  protected readonly isDraggingFile = signal(false);

  private readonly destroyRef = inject(DestroyRef);
  private dragDepth = 0;

  protected readonly isSourceOpen = computed(
    () => this.store.hasSources() && this.store.showSource(),
  );
  protected readonly isSourceMaximized = computed(
    () => this.isSourceOpen() && this.store.sourcePanelMaximized(),
  );
  protected readonly showDesktopResizer = computed(
    () => !this.store.isCompactViewport() && this.store.sidebarOpen(),
  );

  constructor() {
    effect(() => {
      document.title = this.i18n.t('report.pageTitle', {
        projectName: this.store.projectName(),
      });
    });

    this.observeViewport();
  }

  private observeViewport(): void {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia(COMPACT_VIEWPORT_QUERY);
    this.store.setCompactViewport(media.matches);

    const onChange = (event: MediaQueryListEvent): void => {
      this.store.setCompactViewport(event.matches);
    };
    media.addEventListener('change', onChange);
    this.destroyRef.onDestroy(() => media.removeEventListener('change', onChange));
  }

  private hasDraggedFiles(event: DragEvent): boolean {
    return Array.from(event.dataTransfer?.types ?? []).includes('Files');
  }

  protected onDragEnter(event: DragEvent): void {
    if (!this.hasDraggedFiles(event)) return;
    event.preventDefault();
    this.dragDepth += 1;
    this.isDraggingFile.set(true);
  }

  protected onDragOver(event: DragEvent): void {
    if (!this.hasDraggedFiles(event)) return;
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
  }

  protected onDragLeave(event: DragEvent): void {
    if (!this.isDraggingFile()) return;
    event.preventDefault();
    this.dragDepth = Math.max(0, this.dragDepth - 1);
    if (this.dragDepth === 0) {
      this.isDraggingFile.set(false);
    }
  }

  protected async onDrop(event: DragEvent): Promise<void> {
    if (!this.hasDraggedFiles(event)) return;
    event.preventDefault();
    this.dragDepth = 0;
    this.isDraggingFile.set(false);

    const files = Array.from(event.dataTransfer?.files ?? []);
    const target = files.find((f) => f.name.toLowerCase().endsWith('.json')) ?? files[0];
    if (!target) return;

    const text = await target.text();
    this.store.loadAnnotationsFromText(text);
  }

  protected onWindowResize(): void {
    this.maxSourcePanelHeight.set(getMaxSourcePanelHeight());
    this.store.setSidebarWidth(this.store.sidebarWidth());
    this.store.setSourcePanelHeight(this.store.sourcePanelHeight());
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (
      event.key === 'Escape' &&
      this.store.isCompactViewport() &&
      this.store.mobileSidebarOpen()
    ) {
      event.preventDefault();
      this.store.closeMobileSidebar();
      return;
    }

    const active = document.activeElement;
    const activeTag = active?.tagName;
    if (
      activeTag === 'INPUT' ||
      activeTag === 'TEXTAREA' ||
      activeTag === 'SELECT' ||
      active?.getAttribute('role') === 'separator'
    ) {
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.store.stepStory(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.store.stepStory(-1);
    } else if (this.store.viewMode() === 'single' && event.key === 'ArrowRight') {
      event.preventDefault();
      this.store.stepDevice(1);
    } else if (this.store.viewMode() === 'single' && event.key === 'ArrowLeft') {
      event.preventDefault();
      this.store.stepDevice(-1);
    } else if (
      (event.key === 'b' || event.key === 'B') &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault();
      this.store.toggleSidebar();
    } else if (
      (event.key === 'c' || event.key === 'C') &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      this.store.hasSources()
    ) {
      event.preventDefault();
      this.store.toggleSource();
    }
  }
}
