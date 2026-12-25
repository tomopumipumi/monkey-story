import { Component, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../../shared/i18n/i18n.store';
import type { CapturedStoryItem } from '../../../../../shared/models/report.model';
import type { TreeRow } from '../../../data/folder-tree.data';

export interface StoryRowHoverEvent {
  readonly story: CapturedStoryItem;
  readonly errorCount: number;
  readonly anchorRect: DOMRect;
}

@Component({
  selector: 'app-sidebar-tree-row',
  templateUrl: './sidebar-tree-row.html',
  styleUrl: './sidebar-tree-row.css',
})
export class SidebarTreeRow {
  readonly row = input.required<TreeRow>();
  readonly isActive = input<boolean>(false);

  readonly toggleFolder = output<string>();
  readonly selectStory = output<string>();
  readonly storyHover = output<StoryRowHoverEvent>();
  readonly storyHoverEnd = output<void>();

  protected readonly i18n = inject(I18nStore);

  protected onStoryEnter(story: CapturedStoryItem, errorCount: number, event: Event): void {
    const el = event.currentTarget as HTMLElement | null;
    if (!el) return;
    this.storyHover.emit({
      story,
      errorCount,
      anchorRect: el.getBoundingClientRect(),
    });
  }
}
