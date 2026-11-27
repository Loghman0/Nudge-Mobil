import test from 'node:test';
import assert from 'node:assert/strict';
import {answerDays,streakLength,weekPulse} from '../src/today-summary';
import type {SavedDiscoveryAnswer} from '../src/discovery-api';

const at = (iso: string, kind: 'choice' | 'skip' = 'choice'): SavedDiscoveryAnswer => ({
  id: iso,
  questionId: 'q',
  questionVersion: 1,
  revision: 1,
  answeredAt: iso,
  active: true,
  useInProfile: true,
  response: kind === 'skip' ? {kind: 'skip'} : {kind: 'choice', optionId: 'a'},
} as SavedDiscoveryAnswer);

test('skips and invalid dates do not create answer days', () => {
  const days = answerDays([at('2026-11-27T09:00:00', 'skip'), at('not-a-date'), at('2026-11-26T09:00:00')]);
  assert.equal(days.size, 1);
});

test('streak counts consecutive days ending today', () => {
  const now = new Date(2026, 10, 27, 12);
  const days = answerDays([
    at(new Date(2026, 10, 27, 8).toISOString()),
    at(new Date(2026, 10, 26, 20).toISOString()),
    at(new Date(2026, 10, 25, 7).toISOString()),
    at(new Date(2026, 10, 23, 7).toISOString()),
  ]);
  assert.equal(streakLength(days, now), 3);
});

test('a gap yesterday ends the streak', () => {
  const now = new Date(2026, 10, 27, 12);
  const days = answerDays([at(new Date(2026, 10, 27, 8).toISOString()), at(new Date(2026, 10, 24, 8).toISOString())]);
  assert.equal(streakLength(days, now), 1);
});

test('an empty today has no streak', () => {
  const now = new Date(2026, 10, 27, 12);
  const days = answerDays([at(new Date(2026, 10, 26, 8).toISOString())]);
  assert.equal(streakLength(days, now), 0);
});

test('week pulse is seven days oldest first', () => {
  const now = new Date(2026, 10, 27, 12);
  const days = answerDays([at(new Date(2026, 10, 27, 8).toISOString()), at(new Date(2026, 10, 21, 8).toISOString())]);
  assert.deepEqual(weekPulse(days, now), [true, false, false, false, false, false, true]);
});
