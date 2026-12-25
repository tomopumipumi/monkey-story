import { Component, inject, input } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';
import { ErrorBox } from '../../../../shared/ui/error-box/error-box';
import type { StoryDeviceOutcome } from '../../data/story-outcome.data';

@Component({
  selector: 'app-story-outcome-fallback',
  imports: [ErrorBox],
  template: `
    @switch (outcome().kind) {
      @case ('skipped') {
        <app-error-box
          tone="neutral"
          [title]="i18n.t('stage.skippedTitle')"
          [message]="skippedReason()"
        />
      }
      @case ('story_error') {
        <app-error-box [title]="i18n.t('stage.storyErrorTitle')" [message]="storyErrorMessage()" />
      }
      @case ('device_error') {
        <app-error-box
          [title]="showDeviceStatusTitle() ? deviceStatusTitle() : undefined"
          [message]="deviceErrorMessage()"
        />
      }
      @case ('missing') {
        <app-error-box tone="neutral" [message]="i18n.t('stage.noImage')" />
      }
    }
  `,
})
export class StoryOutcomeFallback {
  readonly outcome = input.required<StoryDeviceOutcome>();
  readonly showDeviceStatusTitle = input<boolean>(false);

  protected readonly i18n = inject(I18nStore);

  protected skippedReason(): string {
    const current = this.outcome();
    return current.kind === 'skipped' ? current.reason : '';
  }

  protected storyErrorMessage(): string {
    const current = this.outcome();
    return current.kind === 'story_error' ? current.message : '';
  }

  protected deviceStatusTitle(): string | undefined {
    const current = this.outcome();
    return current.kind === 'device_error' ? current.status.toUpperCase() : undefined;
  }

  protected deviceErrorMessage(): string {
    const current = this.outcome();
    return current.kind === 'device_error'
      ? (current.message ?? this.i18n.t('stage.noImage'))
      : this.i18n.t('stage.noImage');
  }
}
