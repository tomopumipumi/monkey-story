import { Component, inject, input, output } from '@angular/core';
import { I18nStore } from '../../../../../shared/i18n/i18n.store';

@Component({
  selector: 'app-grid-size-slider',
  template: `
    <label class="slider-wrap">
      <span>{{ i18n.t('toolbar.size') }}</span>
      <input type="range" [min]="min()" [max]="max()" [value]="value()" (input)="onInput($event)" />
    </label>
  `,
  styleUrl: './grid-size-slider.css',
})
export class GridSizeSlider {
  readonly value = input.required<number>();
  readonly min = input<number>(180);
  readonly max = input<number>(440);

  readonly valueChange = output<number>();

  protected readonly i18n = inject(I18nStore);

  protected onInput(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.valueChange.emit(Number(target.value));
  }
}
