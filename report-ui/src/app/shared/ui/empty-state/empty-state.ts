import { Component, input } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  template: `
    <div class="empty-state">
      <p class="message">{{ message() }}</p>
      @if (hint(); as hintText) {
        <p class="hint">{{ hintText }}</p>
      }
    </div>
  `,
  styleUrl: './empty-state.css',
})
export class EmptyState {
  readonly message = input.required<string>();
  readonly hint = input<string>();
}
