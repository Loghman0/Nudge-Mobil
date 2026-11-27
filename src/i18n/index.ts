import {useSyncExternalStore} from 'react';
import type {DiscoveryQuestion} from '../core/types';
import {en} from './en';
import {es} from './es';
import {fr} from './fr';
import {de} from './de';
import {pt} from './pt';
import {ru} from './ru';
import {tr} from './tr';
import {ja} from './ja';
import {zh} from './zh';
import {ar} from './ar';
import {hi} from './hi';
import {id} from './id';

export const LOCALE_KEY = 'nudge.locale.v1';
export const APPEARANCE_KEY = 'nudge.appearance.v1';
export type Appearance = 'system' | 'light' | 'dark';

export const LOCALES = [
  {id: 'en', native: 'English'},
  {id: 'es', native: 'Español'},
  {id: 'fr', native: 'Français'},
  {id: 'de', native: 'Deutsch'},
  {id: 'pt', native: 'Português'},
  {id: 'ru', native: 'Русский'},
  {id: 'tr', native: 'Türkçe'},
  {id: 'ja', native: '日本語'},
  {id: 'zh', native: '中文'},
  {id: 'ar', native: 'العربية'},
  {id: 'hi', native: 'हिन्दी'},
  {id: 'id', native: 'Bahasa Indonesia'},
] as const;
export type Locale = typeof LOCALES[number]['id'];

export const dictionaries: Record<Locale, Record<string, string>> = {en, es, fr, de, pt, ru, tr, ja, zh, ar, hi, id};

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && LOCALES.some(locale => locale.id === value);
}

export function parseLocale(value: string | null | undefined): Locale | null {
  return isLocale(value) ? value : null;
}

/** Maps a device language tag such as es-MX or zh-Hans-CN onto a supported locale. */
export function matchDeviceLocale(tag: string | null | undefined): Locale | null {
  if (!tag) return null;
  const base = tag.toLowerCase().split(/[-_]/)[0];
  return LOCALES.find(locale => locale.id === base)?.id ?? null;
}

/** The device's preferred language tag, when the runtime can report one. */
export function deviceLocale(): string | null {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().locale || null;
  } catch {
    return null;
  }
}

let current: Locale = 'en';
const listeners = new Set<() => void>();

export function getLocale(): Locale {
  return current;
}

export function setLocale(locale: Locale) {
  if (locale === current) return;
  current = locale;
  listeners.forEach(listener => listener());
}

export function useLocale(): Locale {
  return useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    getLocale,
    getLocale,
  );
}

function lookup(locale: Locale, key: string): string | undefined {
  return dictionaries[locale][key] ?? en[key];
}

export function translate(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  const raw = lookup(locale, key) ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? ''));
}

/** Locale-aware string lookup for the active language. */
export function t(key: string, vars?: Record<string, string | number>): string {
  return translate(current, key, vars);
}

/** The same question with prompt and option labels in the chosen language. */
export function localizeQuestion(question: DiscoveryQuestion, locale: Locale = current): DiscoveryQuestion {
  if (locale === 'en') return question;
  const base = `q.${question.id}@${question.version}`;
  const prompt = dictionaries[locale][`${base}.prompt`];
  if (!prompt) return question;
  const choices = question.choices?.map(choice => ({
    ...choice,
    label: dictionaries[locale][`${base}.c.${choice.id}`] ?? choice.label,
  }));
  return {...question, prompt, ...(choices ? {choices} : {})};
}

export function isRtl(locale: Locale = current): boolean {
  return locale === 'ar';
}
