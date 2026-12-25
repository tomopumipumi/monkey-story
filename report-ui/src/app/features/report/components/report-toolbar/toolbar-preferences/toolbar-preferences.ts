import { Component, inject, input, output } from '@angular/core';
import { I18nStore, type Locale } from '../../../../../shared/i18n/i18n.store';
import type { StageBgMode } from '../../../report.store';

@Component({
  selector: 'app-toolbar-preferences',
  templateUrl: './toolbar-preferences.html',
  styleUrl: './toolbar-preferences.css',
})
export class ToolbarPreferences {
  readonly bgMode = input.required<StageBgMode>();
  readonly bgModeChange = output<StageBgMode>();

  protected readonly i18n = inject(I18nStore);

  protected onBgSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.bgModeChange.emit(target.value as StageBgMode);
  }

  protected onLocaleSelect(event: Event): void {
    const target = event.target as HTMLSelectElement;
    this.i18n.setLocale(target.value as Locale);
  }
}
