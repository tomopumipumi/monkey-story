import { computed, effect } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withHooks,
  withMethods,
  withProps,
  withState,
} from '@ngrx/signals';
import { interpolate, type TranslationParams } from './interpolate';
import { en, type TranslationDict, type TranslationKey } from './locales/en';
import { ja } from './locales/ja';

export type Locale = 'en' | 'ja';

export interface LocaleOption {
  readonly code: Locale;
  readonly label: string;
}

export interface I18nState {
  readonly locale: Locale;
}

export const SUPPORTED_LOCALES: readonly LocaleOption[] = [
  { code: 'en', label: 'EN' },
  { code: 'ja', label: '日本語' },
];

const DICTIONARIES: Readonly<Record<Locale, TranslationDict>> = { en, ja };
const STORAGE_KEY = 'monkey-story.report.locale';

const isLocale = (value: string | null): value is Locale => value === 'en' || value === 'ja';

const readSavedLocale = (): Locale | null => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isLocale(saved) ? saved : null;
  } catch {
    return null;
  }
};

const saveLocale = (locale: Locale): void => {
  try {
    window.localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Ignore if storage is prohibited (e.g., due to the environment).
  }
};

const detectInitialLocale = (): Locale => {
  const saved = readSavedLocale();
  if (saved) return saved;
  return navigator.language.toLowerCase().startsWith('ja') ? 'ja' : 'en';
};

export const I18nStore = signalStore(
  { providedIn: 'root' },

  withState<I18nState>(() => ({
    locale: detectInitialLocale(),
  })),

  withProps(() => ({
    locales: SUPPORTED_LOCALES,
  })),

  withComputed((store) => ({
    dict: computed(() => DICTIONARIES[store.locale()]),
  })),

  withMethods((store) => ({
    setLocale(next: Locale): void {
      patchState(store, { locale: next });
    },

    t(key: TranslationKey, params?: TranslationParams): string {
      return interpolate(store.dict()[key], params);
    },
  })),

  withHooks({
    onInit(store) {
      effect(() => {
        const current = store.locale();
        document.documentElement.lang = current;
        saveLocale(current);
      });
    },
  }),
);
