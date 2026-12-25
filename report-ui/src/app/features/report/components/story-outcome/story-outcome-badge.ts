import { Component, computed, inject, input } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import { type BadgeTone, StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import type { StoryDeviceOutcome } from '../../data/story-outcome.data';

@Component({
  selector: 'app-story-outcome-badge',
  imports: [StatusBadge],
  template: `<app-status-badge [label]="label()" [tone]="tone()" />`,
})
export class StoryOutcomeBadge {
  readonly outcome = input.required<StoryDeviceOutcome>();

  private readonly i18n = inject(I18nStore);

  protected readonly label = computed(() => {
    const current = this.outcome();
    switch (current.kind) {
      case 'captured':
        return this.i18n.t('stage.captured');
      case 'skipped':
        return this.i18n.t('stage.skipped');
      case 'story_error':
        return this.i18n.t('stage.storyError');
      case 'device_error':
        return current.status.toUpperCase();
      case 'missing':
        return this.i18n.t('stage.missing');
    }
  });

  protected readonly tone = computed<BadgeTone>(() => {
    switch (this.outcome().kind) {
      case 'captured':
        return 'ok';
      case 'skipped':
      case 'missing':
        return 'neutral';
      case 'story_error':
      case 'device_error':
        return 'danger';
    }
  });
}
