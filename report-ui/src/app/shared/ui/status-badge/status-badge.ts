import { Component, input } from '@angular/core';

export type BadgeTone = 'ok' | 'warn' | 'info' | 'danger' | 'neutral';

@Component({
  selector: 'app-status-badge',
  template: `
    <span class="badge" [class]="tone()">
      {{ label() }}
    </span>
  `,
  styleUrl: './status-badge.css',
})
export class StatusBadge {
  readonly label = input.required<string>();
  readonly tone = input<BadgeTone>('neutral');
}
