import { Component, input, output } from '@angular/core';

export interface SegmentedOption<T extends string = string> {
  readonly value: T;
  readonly label: string;
}

@Component({
  selector: 'app-segmented-control',
  template: `
    <div class="segmented" role="tablist" [attr.aria-label]="ariaLabel()">
      @for (option of options(); track option.value) {
        <button
          type="button"
          role="tab"
          [attr.aria-selected]="option.value === value()"
          [class.active]="option.value === value()"
          (click)="select(option.value)"
        >
          {{ option.label }}
        </button>
      }
    </div>
  `,
  styleUrl: './segmented-control.css',
})
export class SegmentedControl<T extends string = string> {
  readonly options = input.required<readonly SegmentedOption<T>[]>();
  readonly value = input.required<T>();
  readonly ariaLabel = input<string>('Options');
  readonly valueChange = output<T>();

  protected select(next: T): void {
    if (next !== this.value()) this.valueChange.emit(next);
  }
}
