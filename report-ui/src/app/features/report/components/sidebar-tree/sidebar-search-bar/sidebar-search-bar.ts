// sidebar-search-bar.ts
import { Component, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../../shared/i18n/i18n.store';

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

  readonly searchChange = output<string>();
  readonly toggleErrorsOnly = output<void>();
  readonly expandAll = output<void>();
  readonly collapseAll = output<void>();

  protected readonly i18n = inject(I18nStore);

  protected onSearchInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchChange.emit(target.value);
  }
}
