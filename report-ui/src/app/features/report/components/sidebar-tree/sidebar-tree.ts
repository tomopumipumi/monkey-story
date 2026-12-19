import { Component, inject, input, output, signal } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import type { CapturedStoryItem } from '../../../../shared/models/report.model';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import type { TreeRow } from '../../data/folder-tree.data';

interface StoryTooltipState {
  readonly label: string;
  readonly folderPath: string;
  readonly top: number;
  readonly left: number;
}

@Component({
  selector: 'app-sidebar-tree',
  imports: [EmptyState],
  templateUrl: './sidebar-tree.html',
  styleUrl: './sidebar-tree.css',
})
export class SidebarTree {
  readonly projectName = input.required<string>();
  readonly deviceCount = input.required<number>();
  readonly storyCount = input.required<number>();
  readonly search = input.required<string>();
  readonly rows = input.required<readonly TreeRow[]>();
  readonly selectedStoryId = input<string | null>(null);

  readonly searchChange = output<string>();
  readonly toggleFolder = output<string>();
  readonly selectStory = output<string>();
  readonly expandAll = output<void>();
  readonly collapseAll = output<void>();

  protected readonly i18n = inject(I18nStore);
  protected readonly tooltip = signal<StoryTooltipState | null>(null);

  protected onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchChange.emit(target.value);
  }

  protected showStoryTooltip(story: CapturedStoryItem, event: Event): void {
    const el = event.currentTarget as HTMLElement | null;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const centerY = rect.top + rect.height / 2;
    const clampedTop = Math.min(window.innerHeight - 28, Math.max(28, centerY));

    this.tooltip.set({
      label: story.label,
      folderPath: story.folderPath,
      top: clampedTop,
      left: rect.right + 10,
    });
  }

  protected hideStoryTooltip(): void {
    this.tooltip.set(null);
  }
}
