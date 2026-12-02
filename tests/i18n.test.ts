import test from 'node:test';
import assert from 'node:assert/strict';
import {dictionaries, isRtl, LOCALES, localizeQuestion, matchDeviceLocale, translate, type Locale} from '../src/i18n';
import {onboardingPool} from '../src/preview';

const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]).sort();

test('every locale only uses known keys and has no empty strings', () => {
  const known = new Set(Object.keys(dictionaries.en));
  for (const {id} of LOCALES) {
    // `q.*` links a catalog question to its translation by stable ID; English keeps
    // the source text in the catalog, so these keys intentionally exist only elsewhere.
    assert.deepEqual(
      Object.keys(dictionaries[id]).filter(key => !known.has(key) && !key.startsWith('q.')),
      [],
      `${id} has unknown keys`,
    );
    assert.deepEqual(
      Object.entries(dictionaries[id]).filter(([, value]) => !value.trim()).map(([key]) => key),
      [],
      `${id} has empty strings`,
    );
  }
});

test('English is complete while other locales may lag until a language is enabled', () => {
  for (const [key, value] of Object.entries(dictionaries.en)) {
    assert.ok(value.trim(), `English ${key} is empty`);
  }
  for (const {id} of LOCALES) {
    if (id === 'en') continue;
    for (const [key, value] of Object.entries(dictionaries[id])) {
      assert.deepEqual(placeholders(value), placeholders(dictionaries.en[key] ?? value), `${id} ${key}`);
    }
  }
});

test('every onboarding question and choice still has a translated edition', () => {
  for (const {id} of LOCALES) {
    if (id === 'en') continue;
    for (const question of onboardingPool) {
      const localized = localizeQuestion(question, id as Locale);
      assert.notEqual(localized.prompt, question.prompt, `${id} prompt missing for ${question.id}@${question.version}`);
      for (const choice of localized.choices ?? []) {
        const original = question.choices?.find(candidate => candidate.id === choice.id);
        assert.ok(original, `${id} unknown choice ${question.id}@${question.version}.${choice.id}`);
        assert.notEqual(choice.label, original.label, `${id} choice missing for ${question.id}@${question.version}.${choice.id}`);
      }
    }
  }
});

test('translate interpolates and falls back to the key', () => {
  assert.equal(translate('en', 'today.streak', {count: 3}), '3-day streak');
  assert.equal(translate('es', 'today.streak', {count: 3}), 'Racha de 3 días');
  assert.equal(translate('de', 'missing.key'), 'missing.key');
});

test('device tags map onto supported locales', () => {
  assert.equal(matchDeviceLocale('pt-BR'), 'pt');
  assert.equal(matchDeviceLocale('zh-Hans-CN'), 'zh');
  assert.equal(matchDeviceLocale('ja-JP'), 'ja');
  assert.equal(matchDeviceLocale('ar-EG'), 'ar');
  assert.equal(matchDeviceLocale('sv-SE'), null);
  assert.equal(matchDeviceLocale(null), null);
});

test('Arabic is the right-to-left locale', () => {
  assert.equal(isRtl('ar'), true);
  for (const {id} of LOCALES) {
    if (id !== 'ar') assert.equal(isRtl(id), false, id);
  }
});
