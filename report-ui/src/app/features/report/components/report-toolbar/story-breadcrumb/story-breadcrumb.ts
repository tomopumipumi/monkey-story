import { Component, computed, inject, input } from '@angular/core';
import { I18nStore } from '../../../../../shared/i18n/i18n.store';
import type { CapturedStoryItem } from '../../../../../shared/models/report.model';

@Component({
  selector: 'app-story-breadcrumb',
  template: `
    <nav class="breadcrumb" aria-label="Story path">
      @if (story(); as current) {
        @for (part of folderSegments(); track $index) {
          <span class="crumb-folder">{{ part }}</span>
          <span class="crumb-sep" aria-hidden="true">/</span>
        }
        <span class="crumb-story">{{ current.label }}</span>
      } @else {
        <span class="crumb-folder">{{ i18n.t('toolbar.noStory') }}</span>
      }
    </nav>
  `,
  styleUrl: './story-breadcrumb.css',
})
export class StoryBreadcrumb {
  readonly story = input<CapturedStoryItem | undefined>(undefined);

  protected readonly i18n = inject(I18nStore);

  protected readonly folderSegments = computed(() => {
    const folderPath = this.story()?.folderPath ?? '';
    return folderPath ? folderPath.split('/').filter(Boolean) : [];
  });
}
