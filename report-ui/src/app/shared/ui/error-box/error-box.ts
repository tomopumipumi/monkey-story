import { Component, input } from '@angular/core';

export type ErrorBoxTone = 'danger' | 'neutral';

@Component({
  selector: 'app-error-box',
  template: `
    <div class="error-box" [class]="tone()" [attr.role]="tone() === 'danger' ? 'alert' : 'status'">
      @if (title(); as heading) {
        <div class="title">{{ heading }}</div>
      }
      <pre class="detail">{{ message() }}</pre>
    </div>
  `,
  styleUrl: './error-box.css',
})
export class ErrorBox {
  readonly message = input.required<string>();
  readonly title = input<string>();
  readonly tone = input<ErrorBoxTone>('danger');
}
