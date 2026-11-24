/**
 * Notification copy. Titles are short, curious and guilt-free; the question itself is
 * always the body so the shade can be useful before the app opens.
 *
 * Titles rotate deterministically by calendar day, so a title cannot repeat inside a
 * 14-day window (each day-part list has 15 entries and the step is coprime with 15).
 * Only English ships today; the shape leaves room for more locales without a migration.
 */
export type DayPart = 'morning' | 'afternoon' | 'evening';
export type NotificationLocale = 'en';

const titles: Record<NotificationLocale, Record<DayPart, readonly string[]>> = {
 en: {
  morning: [
   'A tiny question walked in',
   'Plot twist: you have opinions',
   'Two minutes, zero homework',
   'Your future self left a question',
   'Hot take required',
   'No wrong answers (mostly)',
   'Snack-sized self-discovery',
   'Your gut wants a word',
   'Pop quiz: you’re the only expert',
   'Ask yourself, politely',
   'One question, no audience',
   'Curiosity, served warm',
   'A small thought for you',
   'Your brain called',
   'Slightly nosy, very friendly',
  ],
  afternoon: [
   'A question with your name',
   'Coffee break, but make it deep',
   'Your opinions are showing',
   'Quick: what do you actually think?',
   'A gentle interrogation',
   'This beats scrolling',
   'Your instincts have notes',
   'One tap, one tiny revelation',
   'The question is in',
   'Self-knowledge, express delivery',
   'You, but slightly more decoded',
   'A question, no strings',
   'Your preferences are calling',
   'Two truths and a question',
   'Ask the expert (it’s you)',
  ],
  evening: [
   'One last thought before bed',
   'Your day, decoded',
   'A question for the quiet hours',
   'Pajamas on, curiosity up',
   'Your evening self has thoughts',
   'Wind down with a question',
   'The day’s small mystery',
   'One question, zero pressure',
   'Before you scroll away',
   'A softer kind of quiz',
   'Your night owl question',
   'Reflect first, sleep later',
   'A tiny question tucks you in',
   'Evening edition: you',
   'One more thing to wonder about',
  ],
 },
};

export const checkInTitles: readonly string[] = [
 'Remember that choice?',
 'How did it go?',
 'A quick look back',
 'Your future self is curious',
 'Outcome check',
];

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
 let title = list[start];
 for (let step = 1; step < list.length && recent.includes(title); step += 1) {
  title = list[(start + step) % list.length];
 }
 return { title, body: question.prompt };
}

/** Check-ins get their own short copy; the decision title stays the body. */
export function checkInCopy(title: string, at: Date): NotificationCopy {
 const list = checkInTitles;
 const index = localDayNumber(at) % list.length;
 return { title: list[index], body: title };
}
