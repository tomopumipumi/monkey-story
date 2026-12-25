import { Component, inject, input, output, signal } from '@angular/core';
import { I18nStore } from '../../../../shared/i18n/i18n.store';

@Component({
  selector: 'app-sidebar-resizer',
  template: '',
  styleUrl: './sidebar-resizer.css',
  host: {
    role: 'separator',
    tabindex: '0',
    'aria-orientation': 'vertical',
    '[class.resizing]': 'isResizing()',
    '[attr.aria-label]': "i18n.t('sidebar.resizeLabel')",
    '[attr.aria-valuemin]': 'minWidth()',
    '[attr.aria-valuemax]': 'maxWidth()',
    '[attr.aria-valuenow]': 'width()',
    '[attr.title]': "i18n.t('sidebar.resizeHint')",
    '(pointerdown)': 'onPointerDown($event)',
    '(pointermove)': 'onPointerMove($event)',
    '(pointerup)': 'onPointerUp($event)',
    '(pointercancel)': 'onPointerUp($event)',
    '(dblclick)': 'resetWidth.emit()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class SidebarResizer {
  readonly width = input.required<number>();
  readonly minWidth = input.required<number>();
  readonly maxWidth = input.required<number>();

  readonly widthChange = output<number>();
  readonly resetWidth = output<void>();
  readonly resizingChange = output<boolean>();

  protected readonly i18n = inject(I18nStore);
  protected readonly isResizing = signal(false);

  private dragStartX = 0;
  private dragStartWidth = 0;

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    const target = event.currentTarget as HTMLElement;
    target.setPointerCapture(event.pointerId);
    this.dragStartX = event.clientX;
    this.dragStartWidth = this.width();
    this.isResizing.set(true);
    this.resizingChange.emit(true);
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.isResizing()) return;
    this.widthChange.emit(this.dragStartWidth + (event.clientX - this.dragStartX));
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
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      event.stopPropagation();
      this.widthChange.emit(this.width() - step);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      event.stopPropagation();
      this.widthChange.emit(this.width() + step);
    } else if (event.key === 'Home') {
      event.preventDefault();
      event.stopPropagation();
      this.widthChange.emit(this.minWidth());
    } else if (event.key === 'End') {
      event.preventDefault();
      event.stopPropagation();
      this.widthChange.emit(this.maxWidth());
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();
      this.resetWidth.emit();
    }
  }
}
