import { Component, inject, input, output, signal } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import type { AnnotationSeverity } from '../../../../shared/models/annotations.model';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import type { TreeRow } from '../../data/folder-tree.data';
import { SidebarSearchBar } from './sidebar-search-bar/sidebar-search-bar';
import { SidebarTreeRow, type StoryRowHoverEvent } from './sidebar-tree-row/sidebar-tree-row';
import { StoryTooltip, type StoryTooltipState } from './story-tooltip/story-tooltip';

@Component({
  selector: 'app-sidebar-tree',
  imports: [EmptyState, SidebarSearchBar, SidebarTreeRow, StoryTooltip],
  templateUrl: './sidebar-tree.html',
  styleUrl: './sidebar-tree.css',
})
export class SidebarTree {
  readonly projectName = input.required<string>();
  readonly deviceCount = input.required<number>();
  readonly storyCount = input.required<number>();
  readonly errorStoryCount = input<number>(0);
  readonly errorsOnly = input<boolean>(false);
  readonly hasAnnotations = input<boolean>(false);
  readonly annotatedStoryCount = input<number>(0);
  readonly annotatedOnly = input<boolean>(false);
  readonly severityFilter = input<AnnotationSeverity | 'all'>('all');
  readonly sourceFilter = input<string | 'all'>('all');
  readonly tagFilter = input<string | 'all'>('all');
  readonly availableSources = input<readonly string[]>([]);
  readonly availableTags = input<readonly string[]>([]);
  readonly isAnnotationFilterActive = input<boolean>(false);
  readonly search = input.required<string>();
  readonly rows = input.required<readonly TreeRow[]>();
  readonly selectedStoryId = input<string | null>(null);
  readonly showCloseButton = input<boolean>(false);

  readonly searchChange = output<string>();
  readonly toggleErrorsOnly = output<void>();
  readonly toggleAnnotatedOnly = output<void>();
  readonly severityFilterChange = output<AnnotationSeverity | 'all'>();
  readonly sourceFilterChange = output<string | 'all'>();
  readonly tagFilterChange = output<string | 'all'>();
  readonly resetAnnotationFilters = output<void>();
  readonly toggleFolder = output<string>();
  readonly selectStory = output<string>();
  readonly expandAll = output<void>();
  readonly collapseAll = output<void>();
  readonly closeSidebar = output<void>();

  protected readonly i18n = inject(I18nStore);
  protected readonly tooltip = signal<StoryTooltipState | null>(null);

  protected showStoryTooltip({ story, errorCount, anchorRect }: StoryRowHoverEvent): void {
    const centerY = anchorRect.top + anchorRect.height / 2;
    const clampedTop = Math.min(window.innerHeight - 28, Math.max(28, centerY));

    this.tooltip.set({
      label: story.label,
      folderPath: story.folderPath,
      errorCount,
      top: clampedTop,
      left: anchorRect.right + 10,
    });
  }

  protected hideStoryTooltip(): void {
    this.tooltip.set(null);
  }
}
