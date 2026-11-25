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
- Status never color-only: every dot/pill pairs with text (Done/Due/Review/N due).
- Reduce motion: MotionProvider reads AccessibilityInfo; ScreenTransition/Stagger
  fall back to fades; skeletons are static bars (shimmer disabled under reduce).
- Touch targets: layout.target=48 minimum on rows/choices/buttons.
- Font scale 1.0/1.15/1.3 and TalkBack traversal: DEVICE-PENDING (no emulator).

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

## Known issues / Suggestions (owner decision)
1. No adb/emulator in this session: `docs/after/` screenshots and the
   before/after table could not be produced; run the checklist above on the
   isolated emulator AVD (never clear the owner's Redmi data).
2. `gh` CLI is not installed, so the Phase 9 PR could not be opened from here;
   push `polish/ui-fixes` and open the PR from GitHub with the phase commit list.
3. Dark theme tokens exist but runtime is light-only by design (theme.ts note).
4. Long uncertain-save warnings kept intentionally (see STRINGS_FINAL.md).