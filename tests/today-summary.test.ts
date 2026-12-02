import test from 'node:test';
import assert from 'node:assert/strict';
import {completedDays,extraAfterAsk,goalForToday,streakLength,todayQuestionVisible,visibleStreak,weekPulse,DAILY_GOAL,WEEKLY_GOAL} from '../src/today-summary';
import type {NextQuestionResult,SavedDiscoveryAnswer} from '../src/discovery-api';

const at = (date: Date, kind: 'choice' | 'skip' = 'choice', label = ''): SavedDiscoveryAnswer => ({
  id: date.toISOString() + label,
  questionId: 'q' + label,
  questionVersion: 1,
  revision: 1,
  answeredAt: date.toISOString(),
  active: true,
  useInProfile: true,
  response: kind === 'skip' ? {kind: 'skip'} : {kind: 'choice', optionId: 'a'},
} as SavedDiscoveryAnswer);

function day(now: Date, offset: number, count: number, kind: 'choice' | 'skip' = 'choice'): SavedDiscoveryAnswer[] {
  const date = new Date(now);
  date.setDate(date.getDate() - offset);
  return Array.from({length: count}, (_, index) => at(date, kind, String(index)));
}

test('three real answers complete a day; skips do not', () => {
  const now = new Date(2026, 10, 27, 12);
  const answers = [
    ...day(now, 0, DAILY_GOAL),
    ...day(now, 1, 2),
    ...day(now, 2, 3, 'skip'),
    ...day(now, 3, DAILY_GOAL),
  ];
  const completed = completedDays(answers);
  assert.equal(completed.size, 2);
});

test('streak counts consecutive completed days ending today', () => {
  const now = new Date(2026, 10, 27, 12);
  const answers = [...day(now, 0, 3), ...day(now, 1, 3), ...day(now, 2, 3), ...day(now, 4, 3)];
  assert.equal(streakLength(completedDays(answers), now), 3);
});

test('day seven asks for five answers', () => {
  const now = new Date(2026, 10, 27, 12);
  const answers = [1, 2, 3, 4, 5, 6].flatMap(offset => day(now, offset, 3));
  const completed = completedDays(answers);
  assert.equal(goalForToday(completed, now), WEEKLY_GOAL);
  const tomorrow = new Date(2026, 10, 28, 12);
  assert.equal(goalForToday(completedDays([...answers, ...day(tomorrow, 0, WEEKLY_GOAL)]), tomorrow), DAILY_GOAL);
});

test('a normal day asks for three answers', () => {
  const now = new Date(2026, 10, 27, 12);
  assert.equal(goalForToday(completedDays([]), now), DAILY_GOAL);
  assert.equal(goalForToday(completedDays([...day(now, 1, 3), ...day(now, 2, 3)]), now), DAILY_GOAL);
});

test('today joins the visible streak only when its goal is met', () => {
  const now = new Date(2026, 10, 27, 12);
  const completed = completedDays([...day(now, 0, 3), ...day(now, 1, 3), ...day(now, 2, 3)]);
  assert.equal(visibleStreak(completed, 2, 3, now), 2);
  assert.equal(visibleStreak(completed, 3, 3, now), 3);
});

test('week pulse is seven days oldest first and lights today only at goal', () => {
  const now = new Date(2026, 10, 27, 12);
  const completed = completedDays([...day(now, 0, 1), ...day(now, 6, 3)]);
  assert.deepEqual(weekPulse(completed, 1, 3, now), [true, false, false, false, false, false, false]);
  assert.deepEqual(weekPulse(completed, 3, 3, now), [true, false, false, false, false, false, true]);
});

const live={question:{id:'q'},reason:'relevant',generation:1} as unknown as NextQuestionResult;
const paused={question:null,reason:'pause',generation:1} as NextQuestionResult;

test('one more question survives its own request instead of being dropped mid-flight', () => {
  // While the ask is in flight there is no new result yet; the card must stay requested.
  assert.equal(extraAfterAsk(true, null), true);
  assert.equal(extraAfterAsk(true, live), true);
  // Only a settled result with nothing to ask gives the request up.
  assert.equal(extraAfterAsk(true, paused), false);
  assert.equal(extraAfterAsk(false, live), false);
});

test('an extra question is shown after the daily goal only when it was requested', () => {
  assert.equal(todayQuestionVisible(live, false, true), false);
  assert.equal(todayQuestionVisible(live, true, true), true);
  assert.equal(todayQuestionVisible(live, false, false), true);
  assert.equal(todayQuestionVisible({...live, answered: true}, true, false), false);
  assert.equal(todayQuestionVisible(paused, true, true), false);
  assert.equal(todayQuestionVisible(null, true, true), false);
});
