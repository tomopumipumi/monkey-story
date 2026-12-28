import { Component, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../../shared/i18n/i18n.store';
import type { AnnotationSeverity } from '../../../../../shared/models/annotations.model';

@Component({
  selector: 'app-sidebar-search-bar',
  templateUrl: './sidebar-search-bar.html',
  styleUrl: './sidebar-search-bar.css',
})
export class SidebarSearchBar {
  readonly search = input.required<string>();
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

  readonly searchChange = output<string>();
  readonly toggleErrorsOnly = output<void>();
  readonly expandAll = output<void>();
  readonly collapseAll = output<void>();
  readonly toggleAnnotatedOnly = output<void>();
  readonly severityFilterChange = output<AnnotationSeverity | 'all'>();
  readonly sourceFilterChange = output<string | 'all'>();
  readonly tagFilterChange = output<string | 'all'>();
  readonly resetAnnotationFilters = output<void>();

  protected readonly i18n = inject(I18nStore);

  protected onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchChange.emit(target.value);
  }

  protected onSeverityChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.severityFilterChange.emit(target.value as AnnotationSeverity | 'all');
  }

  protected onSourceChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.sourceFilterChange.emit(target.value);
  }

  protected onTagChange(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.tagFilterChange.emit(target.value);
  }
}
