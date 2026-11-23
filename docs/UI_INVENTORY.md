# Nudge Mobile — UI Inventory (Phase 0)

Generated 2026-11-23 on branch `polish/ui-fixes`, after baseline commit `6632420`
(`chore: checkpoint 0.9.9 worktree before UI polish`). This document records the
**current** app as built, not the redesign target. Source paths are relative to
`Mobil/`.

---

## 1. Stack and build

| Item | Value |
|---|---|
| Framework | React Native 0.88.1 + Expo SDK 58 (`expo ~58.0.23`) |
| Language | TypeScript 6.0.3, React 19.3 |
| Entry | `index.ts` → `App.tsx` |
| Native project | `android/` (Expo prebuild; **gitignored**, see §7.4) |
| Auth / data | Supabase JS 2.110.7 (`src/use-native-auth.ts`, `src/*-api.ts`) |
| Icons | `@expo/vector-icons` Ionicons (outline + filled pairs) |
| Typeface | System font. No custom font is loaded anywhere. |
| Theming | Light-only at runtime (`userInterfaceStyle: "light"`); dark tokens exist but unused |
| Localization | None. All strings are English literals inline in TSX. |
| Tests | `npm test` → `node --test tests/*.test.ts` (logic only, no render tests) |
| Screen driver | Not React Navigation. Custom state machines in `App.tsx` and `AccountScreen.tsx`. |

Commands: `npm run typecheck`, `npm test`, `npm run android`,
`npm run export:android`.

---

## 2. Existing design tokens

Source: `src/theme.ts` (single source of truth, imported by every screen).

### 2.1 Palette

| Token | Hex | Use |
|---|---|---|
| `surface` | `#f6f7f9` | App background (mist) |
| `card` | `#ffffff` | Cards, sheets, input fill |
| `pressed` / `selection` | `#e8eefb` | Selected/pressed wash (pale blue) |
| `text` | `#182230` | Primary ink |
| `muted` | `#5b6472` | Secondary text, captions, inactive tabs |
| `line` | `#e3e6ea` | Hairlines, borders, progress track |
| `controlLine` | `#7d8695` | Input/choice/switch outlines |
| `accent` | `#355db9` | Brand blue: primary buttons, selected states, links |
| `onAccent` | `#ffffff` | Text/icon on accent |
| `success` / `successSurface` | `#276b47` / `#e6f3ec` | Positive status |
| `danger` / `dangerSurface` | `#b23a48` / `#f9e9eb` | Destructive status |
| `warning` / `warningSurface` | `#8a6116` / `#f7efdd` | Warning text/banner |
| `highlight` / `highlightSurface` | `#355db9` / `#e8eefb` | Icon badges (Account/Privacy circles) |
| `scrim` | `rgba(24,34,48,0.45)` | Sheet/overlay backdrop |
| `amber` | `#e08a3c` (`#fbeede` wash) | Defined but not used by any screen yet |

Missing vs. brief: no dedicated **status** tokens (pending amber / due blue /
done green / skipped gray / error red) and no single `gutter` constant.

### 2.2 Typography (`typography`)

| Token | Size / line / weight | Used for |
|---|---|---|
| `body` | 16 / 25 / 400 | Paragraphs, inputs |
| `button` | 16 / 24 / 600 | All button labels, row titles |
| `caption` | 14 / 22 / 400 | Captions, tab labels, hints |
| `tab` | 13 / 20 / 400 | Defined, not used (tab bar uses `caption`) |
| `title` | 22 / 32 / 600 | Card/section titles, sub-screen titles |
| `question` | 28 / 38 / 600 / -0.4 | Today/onboarding question prompt |
| `hero` | 30 / 40 / 700 / -0.5 | Page titles ("Today", "You", "Decide", "Your journal") |
| `intro` | 18 / 28 / 400 | Intro copy, splash tagline |
| `cardTitle` | 18 / 27 / 600 | Drawer/gallery titles |
| `brand` | 22 / 30 / 700 / -0.8 | "Nudge" wordmark |
| `check` | 20 / 24 | Defined, unused |

Brief says page titles differ in size: confirmed — `hero` (30) on Today/You/
Journal/Settings vs `title` (22) on Decide create/detail.

### 2.3 Layout / motion

| Constant | Value |
|---|---|
| spacing | `xs 4, sm 8, md 16, lg 24, xl 32, xxl 48` |
| radius | `small 14, control 20, card 26, pill 999` |
| touch target | `48` |
| choice row height | `64` |
| icon | `24` |
| max content width | `560` |
| motion | `pressIn 65, pressOut 120, screen 230, enter 240, exit 160, pressScale 0.97, disabledOpacity 0.45` |
| elevation | `task: 0 6px 20px rgba(44,40,35,.10)`, `sheet: 0 -4px 24px rgba(44,40,35,.14)` (RN `boxShadow`) |

Motion easing is `Easing.out(Easing.cubic)` everywhere, not the brief's
`cubic-bezier(0.2, 0, 0, 1)`. Reduce-motion is respected in `src/components/motion.tsx`,
`Confetti`, `OpeningMotion`, `LoadingScreen`, `Action`, `NavigationDrawer`.

### 2.4 Icon style

- Bottom tabs: Ionicons outline when inactive, filled when active, inside a pill.
- Account rows / Privacy cards / Tools badges: Ionicons 18–20 inside a 36×36
  circle filled with `highlightSurface`, icon colored `accent`.
- Chevron: hand-drawn 8×8 border chevron (not Ionicons).
- Checkmark: hand-drawn 7×12 border check inside a 24 circle (`CheckMark`).
- You rows: **no icons at all** (text + chevron only) — matches brief complaint.

---

## 3. Navigation model

### 3.1 Before auth (`App.tsx`)

Custom stack, three states:

1. `intro` — logo mark + headline + Start / existing account.
2. `question` — one of the six preview questions (`src/core/onboarding.json`,
   exactly 6 entries), Back/Skip footer pinned above the safe-area bottom.
3. `results` — "You're ready to Nudge." + Google + email form (or sign-in-only).

A logo-only header (28 dp mark + "Nudge" wordmark) is rendered **only** in this
pre-auth shell (`App.tsx:192-194`). Hardware back is intercepted (`goBack`,
`App.tsx:145-158`).

### 3.2 After auth (`AccountScreen.tsx`)

`NativePage` state machine: `today | decide | journal | about | recent | tools |
account | privacy | exit`. There is **no top bar** on any signed-in screen: each
surface renders its own `Copy kind="hero"` title inside the scrolling content.
The bottom bar (`src/components/BottomTabBar.tsx`) shows four tabs:
**Today / Decide / Journal / You**, each an Ionicons outline/filled pair +
caption label inside a pill. `Decide` and `Journal` both mount `DecisionScreen`
with a different `initialMode`. Secondary pages are entered from **You** and
use full-width "Back to …" `Action` buttons, not a back arrow.

A slide-in `NavigationDrawer` exists (`src/components/NavigationDrawer.tsx`) but
is **unused** outside the debug ComponentGallery. This matches the brief's
decision to keep the bottom bar.

| Tab | Surface | Notes |
|---|---|---|
| Today | `AccountScreen` `tab==='today'` + `QuestionInput` + `TopicSheet` | Daily question, pinned Skip/Save row |
| Decide | `DecisionScreen` `surface==='create'` + `DecisionForm` | Stepper chips Options / Priorities / Review |
| Journal | `DecisionScreen` `surface==='journal'` (+ `detail`, `settings`) | Search + Filter as full-width buttons |
| You | `AccountScreen` `tab==='you'` | 6 text-only rows + name |

### 3.3 Hardware back

Handled in every surface (`App.tsx`, `AccountScreen`, `DecisionScreen`,
`AccountTools`, `SettingsTools`, `FoundationTools`, `ProfilePanel`,
`RecentAnswers`, `MoreTools`). Sub-screens return to You / previous surface;
Today's back returns true only in the pre-auth flow.

---

## 4. Screen inventory

| # | Screen | File / state | Key strings | Fit at 360×640 |
|---|---|---|---|---|
| 1 | Launch window + splash | `android/.../values/styles.xml`, `plugins/with-opening-background.js`, `src/components/OpeningMotion.tsx` | "Nudge", "Small choices, clearer you." | Full screen, no scroll |
| 2 | Pre-auth intro | `App.tsx:200-206` | "Know yourself, one small choice at a time.", "Six quick questions…", "Get started", "I already have an account" | Scrolls (long intro) |
| 3 | Pre-auth question (×6) | `App.tsx:207-218`, `QuestionInput` | Question prompt, choice labels, "Back", "Skip", "I already have an account" | Scrolls for 4+ choices / ranking |
| 4 | Sign in / results | `App.tsx:219-225`, `GoogleButton`, `EmailPasswordForm` | "Welcome back" / "You're ready to Nudge.", "or use email", "Sign in", "Create account" | Scrolls with keyboard / signup |
| 5 | Full-screen loading | `src/components/LoadingScreen.tsx` | "Loading your space…" | Fits; bars only in middle |
| 6 | Today | `AccountScreen.tsx:321-336`, `QuestionInput` | "Today", "Mood & topic", category label, prompt, options, "Skip", "Save answer" | **Scrolls**; 5 options overflow pinned footer |
| 7 | Mood & topic sheet | `src/components/TopicSheet.tsx`, `MoodChoices` | "Question settings", "How are you feeling?", "How much do you feel like doing?", "Pick a topic", "Show a question" | Sheet scrolls; many topic chips |
| 8 | Decide — Options | `DecisionScreen` `surface='create'`, `DecisionForm` step 0/1 | "What are you choosing?", "Option 1/2", "Add another option", "Setting", "Continue"→"Edit priorities & ratings" | Tight; scrolls when saved priorities appear |
| 9 | Decide — Priorities | `DecisionForm` step 2 | "What matters most for this choice?", "Priority", ratings, "More comparison options", "Consider how I feel" | Scrolls |
| 10 | Decide — Review | `DecisionForm` step 3 | "Does this describe your choice?", "Compare these options" | Scrolls |
| 11 | Saved comparison settings | `src/SettingsTools.tsx` | "Saved comparison settings", "Create a saved setting", "Use in a comparison" | Scrolls |
| 12 | Journal | `DecisionScreen` `surface='journal'` | "Your journal", "Search decisions", "Search journal", "Filter journal", "Start a comparison", "N saved decisions", "Previous/More decisions" | **Scrolls**; empty state shows disabled paging |
| 13 | Journal filters | `src/components/JournalFilters.tsx` | "Filter journal", "Progress", "Category", "Clear/Apply filters" | Sheet fits |
| 14 | Decision detail | `DecisionScreen` `surface='detail'`, `DecisionEvidence` | Record title, "Refresh this comparison", option choices, "Save my choice", "Reflect on this choice", "Check in later" | Long; scrolls |
| 15 | You | `AccountScreen.tsx:349-358` | "You", user name, "Your reflections", "Your answers", "Tools & data", "Account & settings", "Privacy policy", "Pause or delete account" + captions | **Scrolls**; 64 dp text-only rows |
| 16 | Your reflections | `src/components/ProfilePanel.tsx` | "About you", "N answers · N areas explored", insight card, "Fits me/At times/Not me", "Review your answers", "Question preferences" | Scrolls |
| 17 | Your answers | `src/components/RecentAnswers.tsx` | "Recent answers", "Change answer", "Delete", "Your next saved answer will appear here." | 5 cards; scrolls |
| 18 | Tools & data (home) | `src/MoreTools.tsx` `page='home'` | "Tools", "Memory library", "Outcome patterns", "Decision circles", "Phone notifications", "More tools" | Scrolls |
| 19 | Tools sub-pages | `MoreTools` pages `circles`, `circle`, `earlier`, `beliefs`, `memories`, `outcomes`, `activity`, `timeline`, `notes`, `recap` | Many; see `STRING_AUDIT.md` §7 | Scrolls (long lists allowed) |
| 20 | Starter preferences | `src/FoundationTools.tsx` | "Earlier starter preferences", "Start earlier questions", "Milestones" | Scrolls |
| 21 | Account & settings menu | `src/AccountTools.tsx` section `menu` | "Your account", "Edit profile", "Gentle sounds", "Check-ins", "Privacy and data", "Privacy policy", "Pause or delete account", "Sign out" | **Scrolls**; rows 64+ |
| 22 | Edit profile | `AccountTools` section `basics` | "Edit profile", "Only you can see these details.", Name / Country / Language / Occupation, "Save profile" | **Scrolls**; save below fold |
| 23 | Check-ins | `AccountTools` section `checkins` | "Check-ins", "No check-ins yet…", "Reflect on this decision", "Dismiss check-in" | Scrolls |
| 24 | Privacy & data | `AccountTools` section `privacy` | "AI assistance", "Start fresh, or leave", "Make Nudge forget learned patterns", "Delete decision history", "Delete my account", type-to-confirm | **Scrolls**; destructive actions below fold |
| 25 | Terms | `AccountTools` section `terms` | "Your choice about the terms", two read links, eligibility + acceptance checkboxes, "Save my agreement" | Scrolls |
| 26 | Privacy policy | `src/components/PrivacyPolicy.tsx` | "How we use your data", 5 cards, "Read the full privacy notice · opens browser" | **Scrolls**; filler intro |
| 27 | Leave Nudge | `src/components/DeleteAccount.tsx` | "Leave Nudge", apology paragraph, 6 reason rows, "Pause my account", "Delete permanently" | **Scrolls**; reasons clip |
| 28 | Offline / error | `src/components/StatePages.tsx` | "You're offline.", "Something went wrong.", "Try again"/"Refresh" | Fits |
| 29 | Phone notifications sheet | `src/components/PhoneNotificationSettings.tsx` | "Phone notifications", "Daily question reminder", "Random daytime time", "Fixed time", "Off", "Check-in quiet hours" | Sheet scrolls |
| 30 | Debug component gallery | `src/testing/ComponentGallery.tsx`, `src/testing/device-session.ts` | Development-only harness (`EXPO_PUBLIC_NATIVE_TEST_HARNESS=1`, deep link `com.projectnudge.app://dev/gallery`) | Not shipped |

---

## 5. Shared components (used across screens)

| Component | File | Notes |
|---|---|---|
| `Action` | `src/components/native-ui.tsx:12` | The only button. Props: `primary`, `variant: secondary/quiet/danger`, `selected`, `busy`, `disabled`, `role: button/tab`. Secondary is an outlined pill; quiet is borderless blue text; danger is red text on `dangerSurface`. `busy` appends an `ActivityIndicator` **after** the label with `gap:8` and does not reserve width → spinner appears as a small trailing mark / button grows. This is the Phase 1 button issue. |
| `Choice` | `native-ui.tsx:25` | Outline pill row 64 dp with a 24 dp radio circle; no press-scale animation, no check-draw; selected state changes border+fill immediately. |
| `CheckMark` | `native-ui.tsx:9` | Border-drawn check; used by Action when `selected` → step chips show a check. |
| `NavigationRow` | `native-ui.tsx:33` | 64 dp row, title + optional caption + chevron, no icon. Used by You, Account rows (wrapped by local `SettingsRow`), MoreTools, Journal entries. |
| `Copy` | `native-ui.tsx:39` | Text with `kind: body/muted/title/hero/question/caption`. |
| `Card` | `native-ui.tsx:43` | `group` (padding 16, radius 20) or `task` (padding 24, radius 26, shadow). |
| `StatusBanner` | `native-ui.tsx:46` | Inline banner, tones info/success/warning/danger. |
| `LoadingCard` | `native-ui.tsx:55` | Text label + 3 static bars. Not a layout-mirroring skeleton. |
| `ActionMenu` | `native-ui.tsx:60` | Bottom sheet modal (scrim + slide), used by TopicSheet, filters, reminder, notifications, confirmations. |
| `TextField` | `src/components/TextField.tsx` | Label + 48 dp input + show/hide toggle; caption color label (fails contrast at 14 sp `muted`?). |
| `GoogleButton` | `GoogleButton.tsx` | Fixed white Google branding; busy spinner sits in a 20 px trailing slot. |
| `EmailPasswordForm` | `EmailPasswordForm.tsx` | Mode tabs, 3 fields, submit; footer caption states. |
| `MoodChoices` | `MoodChoices.tsx` | "No preference" + 8 moods, 2-column `Action` buttons. |
| `Stagger`, `ScreenTransition` | `motion.tsx` | Entrance fades/rises; screen identity cross-fade. |
| `AnswerMilestone` | `AnswerMilestone.tsx` | Toast on answer-count milestones; **uses a 🌱 emoji in UI chrome** (violates the brief's copy rule). |

No shared list-row with icon exists outside AccountTools' local `SettingsRow`
(`AccountTools.tsx:16`) — Phase 1 should promote that into `native-ui`.

---

## 6. Loading, empty and error states today

- **App boot:** `LoadingScreen` replaces the whole app until auth + draft are
  ready; bottom nav does not exist yet, so the "empty tab pill" symptom of the
  brief cannot come from this code path (see §8).
- **Signed-in Today:** `LoadingCard "Loading your answers…"` at the top of the
  scroll area; rest of screen empty. Does not mirror layout.
- **Decide:** `LoadingCard "Loading your decision…"` / "Loading saved settings…".
- **Account:** `LoadingCard "Loading account settings…"` + "Loading your check-ins…".
- **Journal:** pull-to-refresh plus header; empty state card with
  "Your journal is empty." + filled "Start a comparison", followed by
  "0 saved decisions" and disabled Previous/More buttons (bug per brief).
- **Check-ins:** empty card "No check-ins yet…"; no status dots.
- **Your answers:** "Your next saved answer will appear here." (plain text, no action).
- **Errors:** inline `StatusBanner` / `Copy` inside cards; offline replaces the
  whole signed-in surface with `OfflinePage`.

---

## 7. Platform surfaces

### 7.1 Splash / launch

- Native launch window: flat `#f6f7f9` (`splashscreen_background`), **no bitmap**
  and no logo (`plugins/with-opening-background.js`; Android 12+ splash icon is
  a transparent inset). The template's splash logo PNGs are deleted at prebuild.
- First React frame: `OpeningMotion` overlay over the app surface —
  mark (104 dp) + "Nudge" (36 sp) + tagline "Small choices, clearer you.",
  breathing/ring animation 760 ms, fades out over 200 ms.
- `ready` gating: overlay dismisses only after auth + draft are ready.
- The brief's "white frame before splash" and "gray overlay" are **not present**
  in the current implementation; the remaining brief-relevant issues are the
  tagline and the 760 ms minimum.

### 7.2 Notifications

- Engine: `expo-notifications` with two paths.
  - **Local daily reminders (default today):** `src/daily-reminder-scheduler.ts`
    pre-schedules 14 one-shot DATE notifications at random (09:00–20:00) or fixed
    times on channel `daily_questions` (HIGH). Each picks a random question from
    `src/core/questions.json` (6 preview questions) and embeds
    `kind:'daily_reminder'`, `questionId`, `questionVersion`.
  - **Server push:** `use-native-push.tsx` supports decision notifications and
    `daily_question` payloads; channels `checkins` (DEFAULT) and the app default
    `checkins`. A one-time “retire server daily enrollment” epoch runs for
    devices upgraded from 0.9.0–0.9.5.
- Copy: title is always **"Nudge"**; body is the question prompt (truncated at
  140 chars) or "Your daily question is ready when you are."
  → the brief's funny title + BigText body is not implemented.
- Tap handling: `open()` maps the payload to `dailyTarget` / `reminderTarget` /
  decision `pushTarget`; deep link scheme is `com.projectnudge.app://` (not
  `nudge://today/question/...`). Cold start is handled via
  `getLastNotificationResponse()`; signed-out state cannot open a question until
  sign-in.
- Permission: requested automatically **once per installation and once per
  account** (`shouldAskPushOnce`), not after the first saved answer. Channel
  importance for daily questions is HIGH.
- Small icon: `assets/notification-icon.png` (96 px, white mark on transparent)
  generated by `scripts/render-notification-icon.mjs` from the web SVG.
- Debug "send test notification": not present.

### 7.3 App icon

- `app.json`: `icon: assets/icon.png` (1024²), `adaptiveIcon.foregroundImage:
  assets/adaptive-icon.png` (1024²), background `#f6f7f9`, legacy mipmaps
  generated by prebuild, no monochrome layer, no 512 store icon.
- The adaptive background is **surface mist**, not brand blue; the foreground is
  the full artwork with its rounded tile and internal padding, so the mark sits
  small inside the mask (the brief's complaint).
- Native adaptive XML: `mipmap-anydpi-v26/ic_launcher.xml` background
  `@color/iconBackground` (`#f6f7f9`) + foreground mipmap.

### 7.4 Android folder is gitignored

`android/` is ignored (`.gitignore`), so native splash/icon changes cannot be
committed directly. Phase 3 must change `assets/`, `app.json`, and/or Expo
config plugins, then regenerate with `npx expo prebuild` and verify the built APK.

### 7.5 Confetti

`src/components/Confetti.tsx` (28 pieces, 1500 ms, full-screen `absoluteFill`).
It is mounted **after** the bottom nav (`App.tsx:234`) and fires when an account
is **created less than 60 s ago** (`App.tsx:159-166`), i.e. on sign-up, not on
first saved answer. It can overlap the load of `AccountScreen` and the nav.
Reduced motion skips it. Not clipped to content, longer than the 1.2 s target.

### 7.6 Progress and status indicators

- Onboarding: `ProgressIndicator` ("N of 6" + 6 segments) only in the pre-auth
  question flow.
- Today: **no** progress indicator for queued questions; the app fetches one
  question at a time and offers "One more question" after answering.
- Bottom nav: no status dots/badges; active tab pill has no animation.
- Account Check-ins: read/unread is text only, no dot. Due dates exist only on
  decision records (`reflection_due_at`), not in the You/Check-ins list.

---

## 8. Current build vs. the brief (important deltas)

The brief was written from screenshots that do not fully match this 0.9.9 tree.
Confirmed mismatches to carry into later phases:

| Brief statement | Current code |
|---|---|
| "A logo-only header uses ~72 dp on every screen" | Only the **pre-auth** shell has a logo header. Signed-in screens have **no top bar**; titles live in the scroll content. Phase 2's compact top bar is therefore an addition, not a replacement, on signed-in screens. |
| "Active tab pill empty while loading; confetti over nav during load" | Bottom nav is not mounted during boot loading. Confetti over nav can happen on sign-up while AccountScreen loads. |
| "Blank white frame before splash; splash under gray overlay" | Native launch window is already flat mist with no bitmap; `OpeningMotion` has no gray overlay. Only the tagline and timing need work. |
| "Sign in / Google spinners are tiny clipped marks" | `Action` spinner is a trailing 20-ish px `ActivityIndicator` in a flex row (can look clipped when the row is tight); `GoogleButton` reserves a 20 px slot and centers the spinner. Both still need Phase 1 normalization. |
| "Journal search + filter are two full-width buttons" | They are `Action` buttons in a column (full-width). Confirmed. |
| "Gentle sounds switch looks wrong" | Native `Switch` with `trackColor false=controlLine (#7d8695)`, `true=accent`, `thumbColor=card (#fff)` — on Android the track is nearly the same gray as the thumb edge; no on/off text. Confirmed weak. |
| "Country free text / language shows `en`" | Confirmed: four plain `TextField`s in `AccountTools` (`full_name`, `country`, `language`, `occupation`). |
| "Privacy says no name, Edit profile asks name" | Confirmed: `PrivacyPolicy.tsx:7` vs `AccountTools.tsx:108`. Also Google `full_name` is displayed in `App.tsx:197`. |
| "Leave Nudge reasons clip at card edge" | Reason rows are `Pressable` in a `Card` with `padding:16`, no `flexShrink` on text; long labels can wrap but the card has no explicit width constraint issue — verify visually in Phase 7. |
| "You rows have no icons, very tall rows, loose gray name" | Confirmed: `NavigationRow` 64 dp, no icon, name in `Copy kind='muted'`. |
| "Notifications generic" | Partly confirmed: question is already in the body for local reminders, but the title is always "Nudge" and there is no BigText/expand style. |
| "App icon tile inside adaptive icon" | Confirmed. |

---

## 9. Baseline evidence

- Existing captures in `design/evidence/` cover the pre-auth flow and several
  signed-in surfaces from 0.9.4–0.9.9 (e.g. `native-0.9.9-launch.png`,
  `native-0.9.9-onboarding.png`, `native-0.9.9-preview-result.png`,
  `redesign-comparison-*.png`, `redesign-drawer.png`, `account-menu-final.png`,
  `about-you-final.png`, `journal-04-food-filter.png`).
- **Blocker (2026-11-23):** no Android device is attached and no AVD/system
  image is installed in `%LOCALAPPDATA%\Android\Sdk` (`adb devices` empty,
  `emulator -list-avds` empty, no `system-images/` dir). Live 3-size
  screenshots (360×640, 393×852, 412×915) could not be captured this session.
  Signed-in screens also require the owner's personal sign-in (device rule:
  owner signs in personally). Phase 3/4 proof must either wait for an emulator
  image/device or use the existing evidence set; this is called out in the
  Phase 0 report.
