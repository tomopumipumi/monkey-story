import { Component, effect, inject, signal } from '@angular/core';
import { I18nStore } from '../../shared/i18n/i18n.store';
import { EmptyState } from '../../shared/ui/empty-state/empty-state';
import { DeviceGrid } from './components/device-grid/device-grid';
import { ReportToolbar } from './components/report-toolbar/report-toolbar';
import { SidebarTree } from './components/sidebar-tree/sidebar-tree';
import { SingleDeviceView } from './components/single-device-view/single-device-view';
import { ReportStore, SIDEBAR_MAX_WIDTH, SIDEBAR_MIN_WIDTH } from './report.store';
import { StorySourcePanel } from './components/story-source-panel/story-source-panel';

@Component({
  selector: 'app-report-shell',
  imports: [SidebarTree, ReportToolbar, DeviceGrid, SingleDeviceView, StorySourcePanel, EmptyState],
  host: {
    '(window:keydown)': 'onKeydown($event)',
    '(window:resize)': 'onWindowResize()',
  },
  templateUrl: './report-shell.html',
  styleUrl: './report-shell.css',
})
export class ReportShell {
  protected readonly store = inject(ReportStore);
  protected readonly i18n = inject(I18nStore);
  protected readonly minSidebarWidth = SIDEBAR_MIN_WIDTH;
  protected readonly maxSidebarWidth = SIDEBAR_MAX_WIDTH;
  protected readonly isResizing = signal(false);

  private dragStartX = 0;
  private dragStartWidth = 0;

  constructor() {
    effect(() => {
      document.title = this.i18n.t('report.pageTitle', {
        projectName: this.store.projectName(),
      });
    });
  }

  protected onWindowResize(): void {
    this.store.setSidebarWidth(this.store.sidebarWidth());
  }

  protected onResizePointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    this.dragStartX = event.clientX;
    this.dragStartWidth = this.store.sidebarWidth();
    this.isResizing.set(true);
  }

  protected onResizePointerMove(event: PointerEvent): void {
    if (!this.isResizing()) return;
    const deltaX = event.clientX - this.dragStartX;
    this.store.setSidebarWidth(this.dragStartWidth + deltaX);
  }

  protected onResizePointerUp(event: PointerEvent): void {
    if (!this.isResizing()) return;
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }
    this.isResizing.set(false);
  }

  protected onResizeKeydown(event: KeyboardEvent): void {
    const step = event.shiftKey ? 48 : 16;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      this.store.setSidebarWidth(this.store.sidebarWidth() - step);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      this.store.setSidebarWidth(this.store.sidebarWidth() + step);
    } else if (event.key === 'Home') {
      event.preventDefault();
      event.stopPropagation();
      this.store.setSidebarWidth(SIDEBAR_MIN_WIDTH);
    } else if (event.key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      this.store.setSidebarWidth(SIDEBAR_MAX_WIDTH);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      this.store.resetSidebarWidth();
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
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
