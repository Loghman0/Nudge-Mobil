import type {SavedDiscoveryAnswer} from './discovery-api';

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** Every local day that holds at least one real (non-skip) answer. */
export function answerDays(answers: readonly SavedDiscoveryAnswer[]): Set<string> {
  const days = new Set<string>();
  for (const answer of answers) {
    if (answer.response.kind === 'skip') continue;
    const date = new Date(answer.answeredAt);
    if (Number.isNaN(date.getTime())) continue;
    days.add(dayKey(date));
  }
  return days;
}

/** Consecutive days ending today; an empty today means no streak yet. */
export function streakLength(days: ReadonlySet<string>, now: Date = new Date()): number {
  let count = 0;
  const cursor = new Date(now);
  while (days.has(dayKey(cursor))) {
    count += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

/** The last seven local days, oldest first; true when that day has an answer. */
export function weekPulse(days: ReadonlySet<string>, now: Date = new Date()): boolean[] {
  const pulse: boolean[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(now);
    date.setDate(date.getDate() - offset);
    pulse.push(days.has(dayKey(date)));
  }
  return pulse;
}
