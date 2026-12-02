import type {NextQuestionResult, SavedDiscoveryAnswer} from './discovery-api';

export const DAILY_GOAL = 3;
export const WEEKLY_DAY = 7;
export const WEEKLY_GOAL = 5;

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

export function localDayKey(date: Date = new Date()): string {
  return dayKey(date);
}

export function todayCount(answers: readonly SavedDiscoveryAnswer[], now: Date = new Date()): number {
  return answerCounts(answers).get(dayKey(now)) ?? 0;
}

/** Real (non-skip) answer count for every local day. */
export function answerCounts(answers: readonly SavedDiscoveryAnswer[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const answer of answers) {
    if (answer.response.kind === 'skip') continue;
    const date = new Date(answer.answeredAt);
    if (Number.isNaN(date.getTime())) continue;
    const key = dayKey(date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return counts;
}

/** Every local day that holds at least one real (non-skip) answer. */
export function answerDays(answers: readonly SavedDiscoveryAnswer[]): Set<string> {
  return new Set(answerCounts(answers).keys());
}

/** Server-assigned day keys from exposures; immune to device clock changes. */
export function completedDaysFromExposures(exposures: readonly { localDay?: string; state: string }[], minimum: number = DAILY_GOAL): Set<string> | null {
  const counts = new Map<string, number>();
  for (const exposure of exposures) {
    if (exposure.state !== 'answered' || !exposure.localDay) continue;
    counts.set(exposure.localDay, (counts.get(exposure.localDay) ?? 0) + 1);
  }
  if (counts.size === 0) return null;
  const days = new Set<string>();
  for (const [day, count] of counts) if (count >= minimum) days.add(day);
  return days;
}

/** Days that reached the daily minimum, which is what keeps a streak alive. */
export function completedDays(answers: readonly SavedDiscoveryAnswer[], minimum: number = DAILY_GOAL): Set<string> {
  const days = new Set<string>();
  for (const [day, count] of answerCounts(answers)) if (count >= minimum) days.add(day);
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

/** Day 7 of every weekly cycle asks for the two extra answers. */
export function goalForToday(completed: ReadonlySet<string>, now: Date = new Date()): number {
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const prior = streakLength(completed, yesterday);
  return prior > 0 && prior % WEEKLY_DAY === WEEKLY_DAY - 1 ? WEEKLY_GOAL : DAILY_GOAL;
}

/** The streak as shown today: today counts only once its goal is reached. */
export function visibleStreak(completed: ReadonlySet<string>, todayCount: number, goal: number, now: Date = new Date()): number {
  if (todayCount >= goal) return streakLength(completed, now);
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  return streakLength(completed, yesterday);
}

/** The last seven local days, oldest first; true when that day reached its goal. */
export function weekPulse(completed: ReadonlySet<string>, todayCount: number, goal: number, now: Date = new Date()): boolean[] {
  const pulse: boolean[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(now);
    date.setDate(date.getDate() - offset);
    const isToday = offset === 0;
    pulse.push(isToday ? todayCount >= goal : completed.has(dayKey(date)));
  }
  return pulse;
}

/** Streak values that deserve a bigger celebration. */
export function isSpecialStreak(streak: number): boolean {
  return streak > 0 && (streak % WEEKLY_DAY === 0 || streak % 30 === 0);
}

/**
 * Today shows a live question when one is in hand. After the goal is met the card is
 * hidden unless the person asked for one more, so the completion card is not skipped.
 */
export function todayQuestionVisible(next: NextQuestionResult | null | undefined, extra: boolean, goalMet: boolean): boolean {
  return !!next?.question && !next.answered && (extra || !goalMet);
}

/**
 * "One more question" must survive its own request. While the ask is in flight the
 * previous result may still be the completion state; only a settled result without a
 * question should drop the request.
 */
export function extraAfterAsk(current: boolean, result: NextQuestionResult | null | undefined): boolean {
  if (!current) return false;
  return result ? !!result.question : true;
}
