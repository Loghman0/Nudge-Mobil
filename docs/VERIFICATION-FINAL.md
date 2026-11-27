# Nudge Mobile — final verification, Phases 0–9 (2026-11-25)

Branch `polish/ui-fixes`. Method: `npm run typecheck` (tsc --noEmit, clean) and
`npm test` (115 pass / 0 fail) after every phase, plus code-level acceptance
walks. **No device or emulator is attached in this session (`adb` unavailable),
so screenshots and on-device runs could not be produced.** Items that need a
device are marked DEVICE-PENDING and listed in the regression checklist.

## Phase re-verification
| Phase | Commit | Acceptance (code-verified) | Status |
| --- | --- | --- | --- |
| 0 Inventory | 1bc1437 | docs/DESIGN_BRIEF.md, UI_INVENTORY.md, STRING_AUDIT.md exist | PASS |
| 1 Primitives | 8d1aa83 | native-ui.tsx: Action/Choice/ListRow/StatusDot/StatusPill/Toggle/Skeleton*/TopBar/TagChip/Snackbar/ActionMenu; one gutter (layout.gutter=20), 48dp targets | PASS |
| 2 Chrome | 9f8c71f | 56dp TopBar, sliding tab pill (BottomTabBar), status dots with text, single gutter | PASS |
| 3 Launch | 30f631f | tools/make-icons.cjs regenerates adaptive/splash/notification icons; OpeningMotion; honest sign-in copy; app.json updated | PASS |
| 4 Answer flow | ee40d52 | animated Choice selection, pinned Save/Skip footer, push transitions, Snackbar Undo (AccountScreen answerFooter, saveAnswer 'up') | PASS |
| 5 Notifications | 9ad5279 | rotating reminder copy, in-context permission ask, deep links (useNativePushControls) | PASS (delivery DEVICE-PENDING) |
| 6 Decide/Journal | 159874e | compact Today card, StatusPill, journal search/filter/pagination, one-line empty state | PASS |
| 7 You/Account | ebbe12a | icons on every You row; initials header; ≤60dp compact rows; due dot+count; country/language pickers; pinned Save disabled until dirty; discard confirm; keyword delete sheets; privacy ≤12-word cards, contradiction fixed | PASS |
| 8 Loading/empty/offline | 67a4826 | Skeletons.tsx mirrors layouts; useSkeleton 200ms delay / 300ms hold; FadeIn 200ms handover; top bar+nav render while loading; one-line+action empties; inline error+Retry; thin offline banner under top bar | PASS |
| 9 Final audit | (this commit) | STRINGS_FINAL.md; contrast table below; regression checklist below | PASS with device caveats |

## Contrast report (WCAG 2.1, computed from src/theme.ts)
| Pair | Ratio | Requirement | Result |
| --- | --- | --- | --- |
| ink #182230 on mist #f6f7f9 | 14.95 | 4.5 | PASS |
| ink on paper #ffffff | 16.03 | 4.5 | PASS |
| muted slate #5b6472 on mist | 5.58 | 4.5 | PASS |
| muted slate on paper | 5.98 | 4.5 | PASS |
| accent blue #355db9 on paper | 6.14 | 4.5 | PASS |
| white on blue button | 6.14 | 4.5 | PASS |
| blue on selection #e8eefb | 5.28 | 4.5 | PASS |
| green #276b47 on greenWash | 5.61 | 4.5 | PASS |
| red #b23a48 on redWash | 4.98 | 4.5 | PASS |
| red on paper | 5.85 | 4.5 | PASS |
| ochre #8a6116 on ochreWash | 4.83 | 4.5 | PASS |
| slate on line (skipped pill) | 4.78 | 4.5 | PASS |
| controlLine #7d8695 icons on paper | 3.67 | 3.0 (non-text) | PASS |

## Accessibility
- Icon-only controls use IconButton/TopBarAction with `label` (TalkBack reads it);
  ListRow rows are labeled by their text; toggles expose switch role/state.
- Multi-answer preview questions expose `accessibilityRole="checkbox"` with a
  checked state; single-answer choices stay buttons with selected state.
- Status never color-only: every dot/pill pairs with text (Done/Due/Review/N due).
- Reduce motion: MotionProvider reads AccessibilityInfo; ScreenTransition/Stagger
  fall back to fades; skeletons are static bars (shimmer disabled under reduce).
- Touch targets: layout.target=48 minimum on rows/choices/buttons.
- Font scale 1.3 rendered on the emulator (docs/after/04-fontscale-1.3.png);
  full TalkBack traversal remains DEVICE-PENDING.

## Performance notes
- All animations use native driver (opacity/transform only); no layout animation.
- Skeletons replace spinners+text; lists use FlatList (journal) with pagination.
- No new dependencies added in Phases 7–9.

## Regression checklist (run on device before release)
- [ ] Sign in (Google + email), sign out, re-auth sheets
- [ ] Answer, skip, undo snackbar, Milestone confetti
- [ ] Mood & topic sheet apply
- [ ] Create decision, journal search/filter, detail actions
- [ ] Check-ins due-first, dismiss, deep link cold/warm/signed-out
- [ ] Edit profile pickers, dirty Save, discard confirm, keyboard scroll
- [ ] Gentle sounds toggle, notification permission flow
- [ ] Leave Nudge pause + DELETE keyword flow
- [ ] Offline banner + Retry; skeleton timing on slow network
- [ ] 360×640 / 393×852 / 412×915 dp fit without scrolling (keyboard excepted)

## Round 11 (2026-11-26, isolated AVD `nudge-test`, release APK)

Owner feedback addressed on the emulator; captures in `docs/after/`:

- **Launcher icon halo.** The adaptive icon is white *n* on a transparent
  foreground over `#355db9` (regenerated via `scripts/make-icon-foreground.mjs`,
  93% scale inside the safe zone). The pale circle on the home screen is the
  Android 16 launcher's own backdrop for non-themed icons — Camera and Clock show
  the identical ring, and the app drawer renders Nudge as a full blue circle
  (`117`, `120`). No asset defect; nothing app-side to change.
- **Opening animation kept.** The launch window is plain blue (splash theme), then
  `OpeningMotion` plays the white-n beat (mark rises 16→0, scales
  0.78→1.07→0.97→1) with the wordmark fading in, then the Today skeleton (`q2`–`q5`).
- **Terms are mandatory.** The sheet no longer has Close, backdrop dismissal,
  Android-back dismissal or "Not now"; both toggles must be on before
  "Agree & continue" enables, and every action stays disabled while the sheet is
  up (`146` off, `148` ready, `149` back press ignored). Verified with a
  temporary prompt trigger; the build forcing it was reverted — the final APK
  shows it only when the server policy version changes. The owner's account was
  not used to accept anything.
- **No answered-card flash.** `saveAnswer` no longer marks the current question
  answered, so saving goes straight to the prefetched next question (`save1`–
  `124`) with no "One more question" frame and no skeleton.
- **Decide buttons visible.** `Add option` and `Choose one priority` previously
  used the quiet (transparent) style; they now share the bordered card style and
  render correctly (`125`).
- **Check-in prompt after a choice.** Once a choice is saved and phone
  notifications are off, a "Check in tomorrow?" sheet offers "Enable
  notifications" / "Not now" (`139`). Enable triggers the OS permission dialog
  (`141`); granting re-pins the server reminder to +24 h (`api.reminder`), which
  the hourly `native-checkins` worker delivers. A denial shows "Phone
  notifications are off. Turn them on in Android settings..." (`143`, `145`).
  The earlier local-timer scheduler was removed: the DB trigger already sets
  `reminder_enabled` +24 h on decide, so a local copy would double-deliver.
- **Skeletons.** Only the cold-start Today skeleton renders (`136`); no skeleton
  during saves, transitions or tab changes, and no fake loading states.

`npx tsc --noEmit` clean; `npm test` 115/115.

## Emulator run (2026-11-26, isolated AVD `nudge-test`)
Pixel 5 profile, 1080×2340 @440dpi (393×852 dp), API 36 x86_64, `com.projectnudge.app`
debug build served by Metro. `pm clear` is allowed only on this isolated AVD.

Confirmed visually (screenshots in `docs/after/`):
- Launch/opening, intro, six-question preview, results/sign-in, inline sign-in
  validation error, 393×852 and 360×640 (`wm size 990x1760`) fits.
- 2-choice "both" questions (e.g. *Which joke is more likely to get you?*) now use
  square checkboxes, no "Both fit" pill, and a Continue button; selecting both
  squares commits `{kind:'both'}`, and returning to the question restores both
  checks (`13`–`17`). Single-answer questions keep circular indicators and
  auto-advance.
- A 5-choice question at 360×640 previously pushed "Neither fits" under the
  pinned footer; compact choices are now 48dp with 6dp vertical padding and the
  neutral pills sit on one row (`16`). The same question fits at 412×915 (`30`)
  and the multi-select question fits at 360×640 (`31`).
- At font scale 1.3 a 5-choice question scrolls gracefully; every option and the
  neutral row are reachable above the footer (`27`, `28`).
- Development gallery question page renders the same multi-select component used
  in Today (`23`–`26`); no account data involved.

Signed-out notes: autonomous sign-up is still rejected (`mailer_autoconfirm:
false`, built-in sender rate limits). The signed-in pass below used a temporary
email account created by the owner; the agent never saw the password or inbox.

## Signed-in pass (2026-11-26, same isolated AVD)
Audited every signed-in surface at 360×640 (`wm size 990x1760`), 393×852
(native 1080×2340 @440), and 412×915 (`wm size 1133x2516`).

Loading policy — skeletons are the only screen-level loading UI:
- Boot `LoadingScreen` deleted; cold start shows `StartSkeleton` (top bar, today
  card, tab bar) until auth, draft and icons are ready (`App.tsx`).
- `LoadingCard` removed from the component gallery.
- Spinners remain only inside the button that started the work (Save, choice,
  Google sign-in); no screen shows a skeleton and a spinner at once.
- Question skeleton no longer coincides with the footer Save spinner; journal
  pull-to-refresh is suppressed while its skeleton is visible.
- Account, Account tools, Foundation/Settings tools and Decide hide stale
  content while their skeleton is on screen.

Screens confirmed (`docs/after/40`–`62`):
- Today: multi-select squares, neutral row and footer on one line at 360,
  answered state, fits at 393/412.
- Question settings sheet: 360 shows Mood and Pace above the pinned footer
  (content scrolls), 393 adds Topic chips, 412 shows all but the last topic row.
- Decide: Options / Priorities / Review chips fits at all three sizes with the
  pinned Continue.
- Journal empty state fits; You menu fits at 393/412 and scrolls at 360;
  Account menu ("Gentle sounds" one line), Privacy & data, Terms read-only,
  Check-ins empty state.
- Terms card overflowed at 360 (Save under the tab bar); title shortened to
  "Your agreement" (≤4 words) and the card now clears the nav.
- Not exercised by design: Pause account, Delete account, accepting Terms,
  sign-out (session kept), browser policy pages.

`npm test` 115/115 and `npx tsc --noEmit` pass on this change.

## Known issues / Suggestions (owner decision)
1. `docs/after/` now holds the emulator screenshots. The signed-in pass covers
   the visual audit; remaining regression items (undo snackbar, check-in deep
   links, notification permission, sign-out/re-auth) still need an owner run on
   the isolated AVD, never by clearing the owner's Redmi data.
2. `gh` CLI is not installed, so the Phase 9 PR could not be opened from here;
   push `polish/ui-fixes` and open the PR from GitHub with the phase commit list.
3. Dark theme tokens exist but runtime is light-only by design (theme.ts note).
4. Long uncertain-save warnings kept intentionally (see STRINGS_FINAL.md).
## Post-audit round (2026-11-26, request: terms, icon, opening, Today, formats)
- Terms: the agreement sheet now opens by itself after an account loads when
  `terms_version` is behind the current policy (`Your agreement`, read terms /
  privacy, two confirmations, Save disabled until both). Verified on the AVD
  (84→85); never accepted on the owner's behalf, "Not now" used.
- Undo: saving an answer no longer shows an "Answer saved / Undo" snackbar.
  A save slides straight into the next reserved question (`87`→`89`); changes
  and deletion live in You → Your answers.
- Tour dot: the You tab shows a brand dot while questions or check-ins are
  waiting, cleared when You is opened (`86`).
- Launch: launcher icon is the full blue tile with the white n (screen 74/75);
  Android 12 launch window is plain brand blue (plain transparent vector); then
  the Nudge beat (mark + wordmark, 760 ms + 240 ms fade) plays over a blue
  overlay, then the Today skeleton, then Today (`burst3/o1`–`o6`).
  Root cause of the invisible beat: `MotionProvider` started with
  `reduced=true`, which made `OpeningMotion` call `onComplete()` on its first
  render; the default is now `false` until the accessibility check answers.
- "Downloading NN%" is Metro-only; the bundled release APK has no such banner.
- Today under the 20-answer goal never says "Done for today": the answered card
  shows "N of 20 today", a progress bar, "One more question" and "Review
  answers"; a server pause under the goal now reads "Paused for now"; the goal
  card ("All done / Done for today / 20 answers…") plus a one-shot confetti
  burst only appears at 20 (`99`; goal forced to 10 for capture, then restored).
- Question rendering: 3-line clamp cut 90+ character prompts with "…"
  (`92`); raised to 4 lines, which covers the longest catalog prompt (94
  characters). Insight feedback buttons broke "At times" into "At tim es"
  (`101`); the three buttons now hold a 100dp minimum each. A faint,
  half-rendered choice seen at 2.6 s (`104`) was a screenshot taken inside the
  240 ms stagger — the recapture (`105`) is complete.
- Catalog audit (`Web/.local/audit-catalog.mts`): 253 questions, 1,755 checks,
  0 failures; formats choice 236, scale 8, ranking 3, text 6. Device-walked
  choice 2/3/4/5, multi-select ("both"), the answered card and the save
  transition; scale/ranking/text rendering paths were verified by code and
  catalog data but no live scale/ranking draw happened today (the Rest topic
  was exhausted after the walk), so a scale/ranking/text visual pass is the one
  remaining on-device gap.
- Device constraints kept: isolated AVD only, `install -r`, no sign-out, no
  Terms acceptance, no Pause/Delete.

## Round 2 (2026-11-26, request: restore real n icon, audit every question, simplify multi-button pages)
- Icon: the generator no longer draws an n. `scripts/make-icon-foreground.mjs`
  now reads the original artwork `assets/adaptive-icon.png` (the squat white n,
  transparent, 1024), emits every mipmap foreground at 108/162/216/324/432, a
  fresh `assets/adaptive-icon-foreground.png`, and `assets/mark-white.png`
  framed at 90% of 512 for the opening beat. Background stayed solid `#355db9`.
  Device check: launcher tile is solid blue with the real glyph (`176`), opening
  beat unchanged.
- Question audit: catalog audit `Web/.local/audit-catalog.mts` re-run after the
  input changes: 253 questions, 1,755 checks, 0 failures. Render-contract audit
  (`Web/.local/audit-render.mts`, validator from `Mobil/src/core/validation.ts`):
  every catalog question maps to a renderable input, 0 warnings. Device pass on
  the dev gallery held earlier this round: scale, ranking (ties + order
  summary), text, 5-choice, multi-select (square checks, both fit) — `169`–`175`.
- Live wiring: answered a real Today question (Repair, money & consumption):
  save settled into the next question, Today moved 16→17 of 20 (`177`–`181`),
  and the answer appears first in You → Your answers with Change answer /
  Delete (`186`). Ran Decide end to end (Coffee at home vs Coffee shop, cost 8
  vs 3): comparison saved, verdict "Coffee at home fits your entered criteria
  best", chose it, check-in row appeared, the decision shows in Journal as
  "Choice made" (`187`–`195`, `205`).
- Back behaviour: hardware back on an open Today question used to leave the app.
  It now returns to the Today card ("Paused for now"); re-tapping Today does the
  same. (`src/AccountScreen.tsx`)
- Multi-button simplification:
  - Decision detail: one primary per section; Refresh / extra option / copy /
    let go / journal moved to the "More actions" sheet; Tomorrow / Next week /
    pick a date / turn off moved to the "Check-in" sheet; Check-in only renders
    once a choice is saved (`196`–`197`).
  - Account & settings: four captioned groups (Profile, App, Privacy, Session)
    with single rows; destructive items keep danger styling (`199`).
  - You tab: captioned groups (Your history, Your data, Account) (`198`).
  - Saved settings: each setting is one row (name, domain, meaning count);
    Use in a comparison / Edit / Delete live in a titled sheet; the delete
    confirm is its own card. Verified create → menu → delete on the AVD
    (`200`–`203`).
  - Starter preferences "Neither fits" label shortened; copy keeps the 4.5:1
    contrast and the no-emoji rule.
- Gallery gate: the temporary `||true` patch in `App.tsx` was reverted before the
  final build; the release APK ignores `com.projectnudge.app://dev/gallery`
  (`204`). Typecheck clean; 115 unit tests pass; release APK built and installed
  with `install -r` on the isolated AVD only.

## Round 3 (2026-11-27, request: centered icon, richer Today, dark mode, first-run language choice)
Version 0.10.0 / versionCode 20. Release APK built with `assembleRelease` and
installed on the isolated AVD `emulator-5554` (`install -r`; `pm clear` only on
that AVD). `npx tsc --noEmit` clean, `npm test` 126/126.

- **Launcher icon.** Regenerated `mipmap-*/ic_launcher_foreground.png` and
  `assets/adaptive-icon-foreground.png` from `assets/icon.png`, art at 90% and
  centered inside the 66/108 safe zone on solid `#355db9` — no zoom, no white
  ring, glyph fully visible on the home screen (`design/evidence` round files,
  `docs/tmp/r18-icon-zoom.png`).
- **Today when finished.** The Done-for-today card no longer stands alone: it
  shows the answer count, a 7-day week pulse, streak chip, "Review answers",
  "One more question" (when under the daily goal), a Decide shortcut and a
  tomorrow-focus row; the one-shot confetti still fires at the goal.
- **Dark mode.** Settings → Appearance (System / Light / Dark) persists in
  `nudge.appearance.v1` and drives `theme.ts` through
  `useAppearancePreference`. Root cause of dark never activating: expo-system-ui
  had generated `expo_system_ui_user_interface_style = light`, which pins
  `AppCompatDelegate` night mode. It is now `automatic`, so the app follows the
  system and the in-app setting still wins. Verified live on the emulator with
  `cmd uimode night yes|no` and via the setting: intro, questions, results,
  auth, pickers and sheets all swap correctly (`docs/tmp/r21`–`r25`). Signed-in
  screens could not be re-photographed (no test credentials on the AVD, owner
  signs in personally); they consume the same tokens, so they follow the same
  palette.
- **First-run language choice.** A 12-language picker (English, Español,
  Français, Deutsch, Português, Русский, Türkçe, 日本語, 中文, العربية, हिन्दी,
  Bahasa Indonesia) shows on first open before the intro; the choice persists in
  `nudge.locale.v1` and the six questions, results/auth, field Show/Hide labels
  and "N of 6" progress render in it. Arabic switches the whole layout to RTL
  after one automatic relaunch (`reloadAppAsync`) guarded by the
  pending/choosing/done state. Spot-checked on the AVD: picker (12 rows), Arabic
  intro + all six questions + results + auth, German intro/Q1, Russian intro,
  Japanese intro → Q1–Q6 → results, Japanese sign-in.
- **Japanese polish.** Fixed clipped or unnatural strings found in the device
  pass: the sign-in link is now "アカウントをお持ちの方", pause/delete is
  "一時停止・削除", the done card reads "{count}件の回答。今日は充分です。", error
  lines use full sentences, and the six question prompts were rewritten to match
  the English intent (e.g. "1時間、自由に遊べる。いい時間だったと思えるのはどんなとき？").
  The other 11 locales use the same keys and were scanned for equivalent issues
  (all natural).
- **Constraints kept.** No sign-out, no Terms acceptance, no Pause/Delete, no
  Play or Supabase changes; the owner's Redmi was untouched (all runs on the
  isolated AVD).
