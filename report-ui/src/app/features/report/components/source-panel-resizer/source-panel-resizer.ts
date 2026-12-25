import { Component, inject, input, output, signal } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';

@Component({
  selector: 'app-source-panel-resizer',
  template: '',
  styleUrl: './source-panel-resizer.css',
  host: {
    role: 'separator',
    tabindex: '0',
    'aria-orientation': 'horizontal',
    '[class.resizing]': 'isResizing()',
    '[attr.aria-label]': "i18n.t('source.resizeLabel')",
    '[attr.aria-valuemin]': 'minHeight()',
    '[attr.aria-valuemax]': 'maxHeight()',
    '[attr.aria-valuenow]': 'height()',
    '[attr.title]': "i18n.t('source.resizeHint')",
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerUp($event)',
    '(dblclick)': 'resetHeight.emit()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class SourcePanelResizer {
  readonly height = input.required<number>();
  readonly minHeight = input.required<number>();
  readonly maxHeight = input.required<number>();

  readonly heightChange = output<number>();
  readonly resetHeight = output<void>();
  readonly resizingChange = output<boolean>();

  protected readonly i18n = inject(I18nStore);
  protected readonly isResizing = signal(false);

  private dragStartY = 0;
  private dragStartHeight = 0;

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    this.dragStartY = event.clientY;
    this.dragStartHeight = this.height();
    this.isResizing.set(true);
    this.resizingChange.emit(true);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.isResizing()) return;
    const deltaY = this.dragStartY - event.clientY;
    this.heightChange.emit(this.dragStartHeight + deltaY);
  }

  protected onPointerUp(event: PointerEvent): void {
    if (!this.isResizing()) return;
    const target = event.currentTarget as HTMLElement;
    if (target.hasPointerCapture(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }
    this.isResizing.set(false);
    this.resizingChange.emit(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const step = event.shiftKey ? 48 : 16;
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      event.stopPropagation();
      this.heightChange.emit(this.height() + step);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      event.stopPropagation();
      this.heightChange.emit(this.height() - step);
    } else if (event.key === 'Home') {
      event.preventDefault();
      event.stopPropagation();
      this.heightChange.emit(this.minHeight());
    } else if (event.key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      this.heightChange.emit(this.maxHeight());
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      this.resetHeight.emit();
    }
  }
}
