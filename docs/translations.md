# Translations

The app ships in **English only**. Everything below explains how the text is stored so a
second language can be added later without rewriting screens.

## Where strings live

| Path | Contents |
| --- | --- |
| `Mobil/src/i18n/en.ts` | Base English keys (intro, onboarding, Today, You, account, appearance) merged with the two files below |
| `Mobil/src/i18n/en-decide.ts` | Decide / Journal / saved settings / exit page keys (`decide.*`, `form.*`, `evidence.*`, `reflection.*`, `checkin.*`, `settings.*`, `exit.*`) |
| `Mobil/src/i18n/en-tools.ts` | Tools, notifications, account tools, profile, push, notes, recap keys (`more.*`, `notif.*`, `screen.*`, `profile.*`, `push.*`, …) |
| `Mobil/src/i18n/<locale>.ts` | Other locales (kept on disk, not selectable in the UI right now) |
| `Mobil/src/i18n/format.ts` | `formatDate`, `formatTime`, `formatDateTime`, `formatNumber`, `plural` — locale-aware wrappers around `Intl` |
| `Mobil/src/core/questions.json` | Onboarding question catalog: every question and choice has a **stable id** |

Screens never contain copy. They call `t('some.key')` or `t('some.key', {name: value})`
and subscribe to locale changes with `useLocale()`.

## Question and answer ids

Questions are addressed as `q.<questionId>@<version>.prompt`; each choice as
`q.<questionId>@<version>.c.<choiceId>`. English reads the catalog text directly, so the
ids are only used by other locales. Saved answers reference the id, not the text, which
means translating a question cannot orphan existing answers, streaks or progress.

## English-only behaviour today

* `App.tsx` calls `setLocale('en')` at startup and disables RTL (`I18nManager.allowRTL(false)`,
  relaunching once if the device was RTL).
* No language selector is rendered. A previously stored locale in
  `nudge.locale.v1` is left untouched on disk but is overridden at runtime.
* Server AI prompts are instructed to always answer in English.

## Adding a language later

1. Create `Mobil/src/i18n/<locale>.ts` exporting `Record<string,string>`, copying the key
   list from `en.ts` (the merge of base + `enDecide` + `enTools`). Translate the values;
   keep every `{placeholder}` exactly as it appears in English.
2. Register the locale in `Mobil/src/i18n/index.ts` (dictionary map and `LOCALES`).
3. Add question/choice translations using the stable ids: `q.<id>@<version>.prompt` and
   `q.<id>@<version>.c.<choiceId>`. `localizeQuestion` falls back to the catalog text for
   anything missing.
4. Remove the forced `setLocale('en')` in `App.tsx` and re-enable RTL if the language needs it.
5. Re-add a language selector (Account → Language) and a first-run choice if wanted.
6. Run `npm test`. `tests/i18n.test.ts` fails on unknown keys, empty strings and
   placeholder mismatches; `tests/i18n-coverage.test.ts` fails when a screen uses a key
   that English does not define or contains new hardcoded copy.

No screen rewrites are required: dates, numbers and plurals already go through
`Mobil/src/i18n/format.ts`.

## Checks

```bash
cd Mobil
npm run typecheck
npm test          # includes the missing-key and hardcoded-copy scanners
```

The hardcoded-copy scanner (`tests/i18n-coverage.test.ts`) inspects every `.ts`/`.tsx`
file under `src` except the dictionaries (`src/i18n`, `src/core`) and the developer-only
`src/testing/ComponentGallery.tsx`. Literals that are data rather than copy (ids, API
enum values, sample placeholders) are listed in its `allow` set.
