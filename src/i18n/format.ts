import {getLocale} from './index';

type DateInput = Date | number | string;

function toDate(value: DateInput): Date {
  return value instanceof Date ? value : new Date(value);
}

/** Dates, numbers and plurals go through the active app language, never the phone language. */
export function formatDate(value: DateInput, options: Intl.DateTimeFormatOptions = {year: 'numeric', month: 'short', day: 'numeric'}): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(getLocale(), options).format(date);
}

export function formatTime(value: DateInput, options: Intl.DateTimeFormatOptions = {hour: '2-digit', minute: '2-digit'}): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(getLocale(), options).format(date);
}

export function formatDateTime(value: DateInput): string {
  return `${formatDate(value)}, ${formatTime(value)}`;
}

export function formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(getLocale(), options).format(value);
}

/** English has one/other today; the same call supports every plural rule later. */
export function plural(count: number, forms: Partial<Record<Intl.LDMLPluralRule, string>> & {other: string}): string {
  const rule = new Intl.PluralRules(getLocale()).select(count);
  return forms[rule] ?? forms.other;
}
