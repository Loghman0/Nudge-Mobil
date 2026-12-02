# Nudge Mobile UI/UX redesign

Date: 2026-11-17  
Baseline: 0.9.6, versionCode 16  
Candidate: 0.9.7, versionCode 17 (acceptance in progress)  
Target platform: Android; iOS remains unverified

## Scope and non-negotiable constraints

This is a native Expo/React Native redesign, not a WebView or framework migration. Keep the existing API clients, SecureStore persistence, Google PKCE authentication, decision rules, discovery rules, local reminders, navigation state and signed-out/signed-in boundaries. The upper-right menu remains the primary navigation pattern. `src/theme.ts` remains the only theme entry point. No production API response is replaced with synthetic data.

The signed-out preview remains six anonymous questions with tap-to-save/advance, Back and Skip. Completion continues to offer Google sign-in only. Production written answers remain disabled. Light-only presentation, 48dp minimum targets, reduced-motion support, evidence-first decision explanations and non-clinical language remain intact.

## Screen and journey inventory

| Journey | Screens and states | Redesign focus |
| --- | --- | --- |
| Launch and return | Opening mark, restore, signed-out preview, signed-in account, development gallery | Keep the single orchestrated opening moment; make restore and content transitions quiet |
| Anonymous preview | Six choice/scale/ranking questions, Back, Skip, saved-answer correction, offline/retry, completion | Strong question focus, legible answer choices, explicit progress, no early account action |
| Authentication | Google completion, browser return, session expiry, reauthentication | Clear status and recovery without exposing credentials |
| Today | Loading, question, answered, daily complete, paused, empty, offline, error, reminder deep link | One dominant prompt; separate answers from secondary actions; visible saved state |
| Question settings | Mood, pace, topic tabs; draft/apply/close | Calm grouped controls and consistent selected states |
| Decide | Create options, details, quick/full priorities, review, validation, pending-create retry | Optional Options/Priorities/Review navigation while preserving the existing quick-compare path |
| Journal | Empty/list, filters, pagination, refresh, decision detail, insufficient evidence, reasoning, abandon | Content-first grouped entries; less repeated chrome; useful pull-to-refresh |
| Reflection | Confirmation, priority, reflection, check-ins, history, reminder settings | Clear chronological sections and non-destructive secondary actions |
| About you | Empty reflections, insight/evidence, feedback, source correction, answer review, preferences | Reading-first insight presentation; quieter answer lists; clear correction consequences |
| Recent answers | Last five, edit, exclude/delete confirmation | Compact grouped rows and visually separated destructive actions |
| Tools | Home, monthly recap, notes, circles, circle detail, earlier answers, beliefs, memories, outcomes, activity, timeline | Scannable navigation rows and consistent loading/error/empty states |
| Notifications | Permission rationale, denied/granted, random/fixed/off, system settings | Explain the current state before actions; preserve signed-in scheduling rules |
| Account | Basics, privacy, terms, check-ins, sign-out, reset/delete confirmations | Settings-style groups and unmistakable destructive hierarchy |
| Shared overlays | Navigation drawer, bottom sheets, validation, milestones, loading cards | Native modal behavior, backdrop dismissal, hardware Back, reduced motion and focus-safe labels |
| Development gallery | Primitive states, synthetic note/recap review, tabs | Expand as rendered design-system evidence only; never use its transport in production |

## Audit findings

No critical absence of a product capability was found. The critical product risks remain owner-gated verification items: authenticated behavior, physical-device acceptance and TalkBack cannot be certified from source inspection alone.

### High

1. **Equal action weight obscures intent.** `Action` currently represents answers, primary actions, navigation, tabs and destructive confirmations with nearly the same shape. Solution: add explicit primary, secondary, quiet and destructive variants plus dedicated choice and navigation-row components; keep existing props compatible during migration.
2. **Navigation iconography is ambiguous.** The drawer uses unrelated Unicode symbols and the header draws three bars manually. Implemented: text-led navigation with supporting descriptions and a persistent drawn checkmark. The labelled header menu and right drawer architecture remain; no icon-font dependency was added.
3. **Decision creation lacks a clear spatial sequence.** Four stages exist in state but the interface reads as a long stack of similarly weighted controls. Implemented: stage-specific headings, visible input labels and optional Options/Priorities/Review tabs. Internal stages 0/1 remain grouped under Options. Compare remains available without requiring a new mandatory wizard; draft and confirmation rules are unchanged.
4. **Danger actions do not have a separate visual language.** Reset/delete actions can look like ordinary actions. Solution: use semantic danger tokens, isolation from routine settings and explicit confirmation components; retain exact-keyword safeguards.
5. **Repeated headings weaken the primary task.** Decide and Journal repeat navigation and hero titles; dense detail screens repeat section/card titles. Solution: one screen heading, one task-led title and structural section spacing instead of nested title stacks.

### Medium

1. **“Everything is a card.”** Lists, notices, tools, settings and answers all use the same bordered 24dp container. Solution: reserve raised surfaces for the current task and grouped content; use divided lists for navigation/history and banners for status.
2. **Answer formats need distinct interaction affordances.** Choice, scale and ranking all reuse generic buttons. Solution: answer rows with selection indicators, a readable scale grid and explicit ranking order/removal feedback while preserving response objects.
3. **Feedback is inconsistent.** Loading skeletons are static, notices/errors share ordinary card styling and success depends on surrounding copy. Solution: shared loading, status-banner and empty-state patterns with text/icon redundancy and live-region behavior.
4. **Overlay motion is not unified.** The drawer and screen transitions animate, but bottom sheets appear abruptly and durations are scattered. Implemented: tokenized screen/drawer/action motion, native Modal slide for sheets, backdrop dismissal and keyboard-safe scrolling. Reduced motion disables the slide; native slide duration remains platform-managed.
5. **Dense rows need better large-text reflow.** Scale, neutral responses and tool rows can become cramped. Solution: flexible grids, wrapping rows, min-height rather than fixed-height controls and verification at enlarged font scales.

### Low

1. **Visual values are centralized but incomplete.** The theme lacks semantic feedback colors, elevation and shared motion values. Solution: extend rather than replace `src/theme.ts`.
2. **The gallery contains navigation not used by the live app.** Keep it clearly labelled as development evidence so it is not mistaken for product navigation.
3. **Third-party Google button colors are intentionally separate.** Preserve Google’s required identity rather than forcing it into Nudge’s palette.

## Reference research

Research used public screen references, recorded-flow descriptions and official guidance available on 2026-11-17. It does not establish conversion outcomes or prove that every interaction was exercised. The Day One UX Planet review returned HTTP 403, so it is not treated as inspected evidence.

| Reference | Source and observed principle | Application to Nudge |
| --- | --- | --- |
| Duolingo | [Recorded onboarding teardown](https://screensdesign.com/articles/duolingo-onboarding-design/) and [Mobbin flow](https://mobbin.com/explore/flows/0acc27c7-4e01-481c-83b2-99f8d741bef1): small ordered decisions, visible progress, rapid first practice and recoverable state | Preserve six focused questions; improve progress and answer affordances. Do not copy mascot, streak pressure or gamified identity |
| Finch | [Recorded iOS onboarding reference](https://pageflows.com/post/ios/onboarding/finch/) and [onboarding analysis](https://screensdesign.com/articles/finch-app-onboarding-design/): small achievable actions and supportive personalization | Keep check-ins gentle and completion visible. Do not copy the pet mechanic or infantilizing language |
| Headspace | [Public Mobbin Android flow](https://mobbin.com/explore/flows/c745d249-5d87-475f-94dc-1417a106c74e): a 24-screen welcome/account/personalization/exercise sequence with illustration, buttons and page control | Use focused sequencing and concise explanation; keep Nudge substantially shorter and avoid decorative illustration overhead |
| Stoic | [Official product site](https://www.getstoic.com/): guided prompts, daily reflection, privacy explanation and revisit/trend features | Make prompts and saved reflections content-first; keep privacy copy near relevant controls. Do not make clinical or efficacy claims |
| Day One | [Official product site](https://dayoneapp.com/) and [App Store listing](https://apps.apple.com/us/app/day-one-daily-journal-diary/id1044867788): capturing entries and revisiting a personal journal across devices | Treat Journal as a readable personal archive rather than a grid of identical action cards |
| Material Design 3 | [Structure and accessibility guidance](https://m3.material.io/foundations/designing/structure) and [design principles](https://m3.material.io/foundations/overview/principles): clear structure, understandable state and accessible Android interaction | 48dp targets, Material icons, predictable modal/back behavior, grouped navigation and reflow |

No dedicated Mobbin or mobile-reference MCP was configured. Browser tools, web search/fetch, image search and local Android screenshot tooling are available. Public pages with authentication or access restrictions are reported as limitations, not described as fully inspected.

## Design direction: a quiet choice workspace

Nudge should feel like a clean sheet placed on a calm blue-grey desk: the current question or decision is the raised sheet; history and settings recede into grouped lists. The memorable element is the contrast between the focused task surface and the quiet surrounding workspace, derived from Nudge’s existing two-card mark. It is not a generic dashboard of identical cards.

### Color

Retain the established brand values and add semantic roles:

| Role | Value | Use |
| --- | --- | --- |
| Mist | `#EDF2F7` | App canvas |
| Paper | `#F9FBFD` | Task and reading surfaces |
| Ink | `#253348` | Primary text |
| Slate | `#536479` | Secondary text and control outlines |
| Nudge blue | `#355DB9` | Primary action, focus and current selection |
| Pale blue | `#E1EAF4` | Selected/pressed surface |
| Success | `#2F6B59` on `#E5F1EC` | Saved and completed states |
| Danger | `#9C3F49` on `#F8E9EB` | Destructive/error states |
| Warning | `#805A1F` on `#F7F0DF` | Recoverable caution |

Measured WCAG contrast on Paper: Ink 12.30:1, Slate 5.84:1, Nudge blue 5.92:1, Paper on Nudge blue 5.92:1. Success, danger and warning pairs measure 5.38:1, 5.54:1 and 5.44:1 respectively. These are color-pair checks, not a complete accessibility certification.

### Typography

Use the native Android system family to avoid loading delay and preserve familiar rendering. Body remains 16/25; buttons 16/24 semibold; supporting text 14/22. Titles remain 22/32 semibold, while the active question uses a more distinctive 28/38 role. Screen heroes use 30/40 only when the task benefits from it. Alignment stays left-aligned for reading and tasks; centered alignment is reserved for the brief brand opening. Text wraps and scales by default.

### Layout

Use a 4/8/16/24/32/48 spacing rhythm, 16dp routine screen edges and 24dp breathing room around the current task. Keep a 560dp reading maximum on wide screens. Raised surfaces use 20–24dp radii; controls use 12–16dp; pills are reserved for compact status/filter chips. Do not add decorative shadows to every group.

```text
Anonymous question                 Today                         Tools
┌──────────────────────┐          ┌──────────────────────┐      ┌──────────────────────┐
│ Nudge          2 / 6 │          │ Nudge           Menu │      │ Nudge           Menu │
│ ━━━━━╸────────────── │          │ Today                │      │ Tools                │
│                      │          │ A prompt for now     │      │ Your reflection space│
│ A real question      │          │                      │      │                      │
│ large enough to read │          │ ┌──────────────────┐ │      │ Memory library     › │
│                      │          │ │ Domain           │ │      │ Outcome patterns   › │
│ ○ First answer       │          │ │ Today’s question │ │      │ Decision circles   › │
│ ○ Second answer      │          │ │                  │ │      │ Phone notifications› │
│ ○ Third answer       │          │ │ ○ Answer         │ │      │                      │
│                      │          │ │ ○ Answer         │ │      │ More tools           │
│ Back            Skip │          │ └──────────────────┘ │      │ Monthly recap      › │
└──────────────────────┘          │ Mood & topic         │      │ Notes              › │
                                  └──────────────────────┘      └──────────────────────┘
```

### Component contracts

- `Action`: primary flag plus secondary, quiet and danger variants; pressed, disabled, busy, focus and optional selected states; 48dp minimum. Existing callers keep their behavior.
- `Choice`: answer-specific circular selection indicator and pressed state; no change to response semantics.
- `NavigationRow`: title, composed supporting content, drawn chevron and grouped separators. Native accessibility derives its name from the visible content.
- Screen headings: compose `Copy` with title/hero/question roles; no separate unused heading abstraction.
- `StatusBanner`: info/success/warning/danger with explanatory text and live-region metadata. Actual TalkBack announcement behavior remains unverified.
- Empty states: compose an explanation and useful next action from existing primitives rather than introducing an unused configurable component.
- `ProgressIndicator`: text plus determinate segmented track for the six-question sequence.
- `Card`: group or elevated task variant; navigation/history rows do not receive individual card shadows.
- `ActionMenu`: native bottom modal with backdrop dismissal, hardware Back, keyboard-safe scrolling and native slide/none reduced-motion behavior. Focus restoration and TalkBack require manual acceptance.

### Motion and feedback

Motion responds to an action or state change. Press scaling uses 65/110ms timings; screen changes use a 150ms opacity fade; drawers use 140/200ms exit/enter timings. Sheets use the platform-managed native slide animation. Loading skeletons remain static. Reduced motion disables screen fades, drawer translation, button scaling and sheet sliding. Existing feedback remains; the Close menu button avoids firing it twice. Journal gains pull-to-refresh that retains existing rows while refreshing; no custom swipe navigation is added.

### Self-critique

The first risk is producing the same pale SaaS-card kit with a new palette. The redesign therefore changes component anatomy and information structure: choices are not generic buttons, navigation is a divided list, banners are not cards and the current task is the only consistently raised surface. The second risk is mistaking minimalism for removed functionality; all existing actions and states stay reachable. The third risk is adding motion everywhere; only direct manipulation, navigation and loading receive motion. The blue-grey identity is retained deliberately rather than replaced with a fashionable cream/terracotta or purple-gradient theme.

## Implementation order

1. Extend `src/theme.ts` with semantic, elevation and motion tokens; add contrast checks.
2. Evolve `src/components/native-ui.tsx` and motion primitives without changing API/business logic.
3. Redesign shared navigation, onboarding and question controls.
4. Redesign Decide/Journal, About/Recent, Tools/Notifications and Account using the shared contracts.
5. Expand the synthetic development gallery to expose the new states for rendered verification.
6. Run typecheck/core/unit tests, build the APK, inspect signed-out and gallery screens on isolated emulators, and record before/after screenshots and limitations.
7. Package the redesigned source and artifact only after verification. Play publication remains unauthorized.

## Verification evidence, 2026-11-17

Source checks passed: TypeScript, 105 tests across 10 suites, all 10 shared-core provenance hashes, public notification configuration and generated Android push manifest. Contrast tests cover normal/secondary text, selected controls and success/danger/warning pairs in both token themes; production remains light-only.

Native debug inspection used the isolated Android 16 emulator `emulator-5560`, 1080×1920 pixels at 420dpi (approximately 411×731dp), with system font scales 1.0 and 2.0. The following were actually exercised through native inputs:

- Answer selection exposes selected state; hardware Back returns to the gallery.
- Two options and a setting can be entered, reviewed and validated by the real comparison form. The gallery confirmation explicitly says no account comparison was saved.
- Bottom sheet text entry, hardware Back (keyboard first, sheet next), backdrop dismissal and fixed footer were exercised.
- Drawer opening, hardware Back and scrolling to the last destination at 2.0 font scale were exercised.
- Large-font selection and drawer navigation were exercised with Android animator duration disabled. Font and animation settings were restored afterward.

The first keyboard screenshot revealed that the sheet could sit against the status bar. The shared overlay now reserves top-safe-area space and lets the body shrink/scroll above the footer. The final inspection checks this correction rather than treating a source edit as proof.

Evidence in `design/evidence/`: `redesign-gallery-controls.png`, `redesign-question-selected.png`, `redesign-comparison-empty.png`, `redesign-comparison-review.png`, `redesign-comparison-validated.png`, `redesign-sheet.png`, `redesign-sheet-keyboard-final.png`, `redesign-drawer.png`, `redesign-large-text-question.png` and `redesign-large-text-drawer.png`. Initial connection/error captures are diagnostic, not passing UI evidence.

This is manual source/screenshot review plus native interaction checks, not an automated WCAG certification. There is no approved same-state reference image for pixel-diff conformance; older 0.9.6 screenshots are historical before images, not immutable goldens. Browser UI/axe testing was not performed: this application is native React Native and has no web renderer configured.

### Acceptance still required

Authenticated Today/Journal/About/Tools/Account end-to-end flows, server writes and retries, notification scheduling/delivery and deep links, TalkBack focus/announcement/restoration, external-keyboard navigation, iOS and physical Redmi acceptance are not certified by the synthetic gallery. The actual server transports remain intact and are never replaced in production. Source-level migration across screen families is complete; full product acceptance is not.

## Standalone release acceptance, 2026-11-18

The universal release APK built successfully and was saved as `dist/nudge-preview-0.9.7-universal.apk` (42,636,842 bytes, SHA-256 `2cc313188df3c0266951c247c3da9e05266b233bb7a62ee017b2b1315028adf5`). It is version 0.9.7/code17, arm64-v8a + x86_64, v2 preview-signed, ZIP/16KB aligned, and the installed base APK on the fresh emulator matches the same hash. The development gallery deep link is inert in the release bundle.

Fresh-install checks passed on isolated API 36 emulator `emulator-5562`: six anonymous questions with tap-save/advance, hardware Back with selected correction, Skip, Google-only completion, relaunch restore, notification Allow with no repeat prompt, 2.0 font scale, landscape and narrow-width scrolling. Signed-out `dumpsys alarm` shows zero Nudge alarms. The full record is [VERIFICATION-0.9.7-2026-11-18.md](VERIFICATION-0.9.7-2026-11-18.md).

Authenticated business flows, actual reminder delivery, TalkBack/focus restoration, iOS and physical Redmi acceptance remain explicitly open. No store publication, credentials, migrations or owner-account writes are authorized by this redesign.
