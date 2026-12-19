import { Component, input } from '@angular/core';

@Component({
  selector: 'app-error-box',
  template: `
    <div class="error-box" role="alert">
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
}
