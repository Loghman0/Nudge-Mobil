/**
 * Notification copy. Titles are short, curious and guilt-free; the question itself is
 * always the body so the shade can be useful before the app opens.
 *
 * Titles rotate deterministically by calendar day, so a title cannot repeat inside a
 * 14-day window (each day-part list has 15 entries and the step is coprime with 15).
 * Only English ships today; the shape leaves room for more locales without a migration.
 */
import {t} from './i18n';

export type DayPart = 'morning' | 'afternoon' | 'evening';
export type NotificationLocale = 'en';

/** Translation keys, resolved through `t` when a notification is composed. */
const titles: Record<NotificationLocale, Record<DayPart, readonly string[]>> = {
 en: {
  morning: range('notif.morning', 15),
  afternoon: range('notif.afternoon', 15),
  evening: range('notif.evening', 15),
 },
};

export const checkInTitles: readonly string[] = range('notif.checkin', 5);

function range(prefix: string, count: number): string[] {
 return Array.from({ length: count }, (_, index) => `${prefix}.${index + 1}`);
}

export function dayPartAt(date: Date): DayPart {
 const hour = date.getHours();
 if (hour < 12) return 'morning';
 if (hour < 18) return 'afternoon';
 return 'evening';
}

function stableHash(value: string) {
 let hash = 2166136261;
 for (let index = 0; index < value.length; index += 1) {
  hash ^= value.charCodeAt(index);
  hash = Math.imul(hash, 16777619);
 }
 return Math.abs(hash);
}

/** Day number in local time, so a title changes at midnight and not at UTC midnight. */
function localDayNumber(date: Date) {
 return Math.floor((date.getTime() - date.getTimezoneOffset() * 60000) / 86400000);
}

export interface NotificationCopy { title: string; body: string }

/**
 * Deterministic title for a calendar day and question. `recent` is an optional safety
 * net (for example titles already shown by another channel); a match moves to the next
 * title in the same day-part list.
 */
export function notificationCopy(
 question: { id: string; prompt: string },
 at: Date,
 locale: NotificationLocale = 'en',
 recent: readonly string[] = [],
): NotificationCopy {
 const part = dayPartAt(at);
 const list = titles[locale][part];
 const start = (localDayNumber(at) * 7 + stableHash(question.id)) % list.length;
 let key = list[start];
 for (let step = 1; step < list.length && recent.includes(t(key)); step += 1) {
  key = list[(start + step) % list.length];
 }
 return { title: t(key), body: question.prompt };
}

/** Check-ins get their own short copy; the decision title stays the body. */
export function checkInCopy(title: string, at: Date): NotificationCopy {
 const list = checkInTitles;
 const index = localDayNumber(at) % list.length;
 return { title: t(list[index]), body: title };
}
