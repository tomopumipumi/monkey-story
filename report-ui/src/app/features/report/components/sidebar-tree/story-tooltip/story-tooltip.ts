// story-tooltip.ts
import { Component, inject, input } from '@angular/core';
import { I18nStore } from '../../../../../shared/i18n/i18n.store';

export interface StoryTooltipState {
  readonly label: string;
  readonly folderPath: string;
  readonly errorCount: number;
  readonly top: number;
  readonly left: number;
}

@Component({
  selector: 'app-story-tooltip',
  template: `
    <div
      class="story-tooltip"
      role="tooltip"
      [style.top.px]="tooltip().top"
      [style.left.px]="tooltip().left"
    >
      <div class="story-tooltip-title">{{ tooltip().label }}</div>
      @if (tooltip().folderPath; as path) {
        <div class="story-tooltip-path">{{ path }}</div>
      }
      @if (tooltip().errorCount > 0) {
        <div class="story-tooltip-error">
          {{ i18n.t('sidebar.storyErrorCount', { count: tooltip().errorCount }) }}
        </div>
      }
    </div>
  `,
  styleUrl: './story-tooltip.css',
})
export class StoryTooltip {
  readonly tooltip = input.required<StoryTooltipState>();

  protected readonly i18n = inject(I18nStore);
}
