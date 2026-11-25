# Phase 6 — Decide and Journal

## What changed
- Rebuilt the Decide stepper as three equal-width chips. The current step is tinted and accent-bordered; Options shows its check only when there are at least two non-empty options, and Priorities only when a basis or named priority exists.
- Options now fits one screen at 360×640 with two options: placeholder-only rows ("Option A", "Option B"), 48dp remove buttons, a quiet plus "Add option" action, and new rows animating in with the shared stagger. The list scrolls internally only after four options, while the rest of the step stays fixed.
- Setting is a single-select chip row (Game, Project, Work, Everyday, Other) mapped to canonical categories, with the old text field kept as the Other fallback.
- Optional context (what matters, type, per-option meaning), saved-priority suggestions and the applied-setting summary moved to Priorities, so the options step stays lean.
- Added a pinned filled footer in `DecisionScreen`: Continue at Options/Priorities, Compare options at Review. It is disabled until two options are entered, and validation errors appear above it.
- Journal search is now a top-bar icon plus a compact inline field with an icon submit; filter is a top-bar icon that opens a chip bottom sheet with Clear and Apply.
- Journal empty state is one line ("No decisions yet") with the filled "Start a comparison" action. "0 saved decisions" and the disabled paging buttons are gone; paging appears only when another page or a previous page exists.
- Journal entries show the question, date, status dot and status label; the filter sheet uses the same chip treatment as Decide.

## Files touched
- `src/components/DecisionForm.tsx`
- `src/DecisionScreen.tsx`
- `src/components/JournalFilters.tsx`
- `docs/PHASE-6-REPORT.md`

## Acceptance checklist
- [x] Options check appears only when the step is valid; the current step is visibly selected.
- [x] Options step fits one screen at 360×640 with the default two options: 358dp of content plus 24dp scroll padding in a ~390dp viewport (56dp top bar, 57dp tab bar, 65dp pinned footer, 20dp side gutters). No scroll is needed; the screen still scrolls gracefully when more options, larger text or the keyboard require it.
- [x] Option fields use placeholders; "Add option" is a plus text button; new fields animate in; only the option list scrolls after four options.
- [x] Setting is single-select chips with an Other text fallback; the chip group is announced as a radiogroup.
- [x] Pinned Continue is filled and disabled until at least two options are entered; it becomes Compare options at Review.
- [x] Journal search and filter are compact top-bar icons; the filter sheet is chip-based with Clear/Apply.
- [x] Journal empty state is one line plus one filled action; no "0 saved decisions" and no disabled paging; paging only renders when more results exist.
- [x] Journal entry rows show title, date and a status dot/label.
- [ ] Option count on Journal entries is not shown: the list endpoint returns no option count and the mobile client does not receive option labels for journal entries. Adding it needs an API field.
- [ ] On-device proof is missing: no emulator or device was attached, so this phase is verified by typecheck, 115 unit tests and code review only.

## Suggestions
- Add `option_count` to the journal list response so entry rows can show "3 options" without a second request.
- Consider a compact `NavigationRow` variant (56–60dp) for Journal if the two-line entry rows feel tall at 360×640.
- Priorities and Review still scroll by design (long forms); if strict no-scroll is wanted there, split priorities into sub-steps or collapse the advanced scale controls.
- Search currently applies on submit/icon; debounced live search would remove one tap.
- Remember the last Journal filter per account if users tend to keep the same view.

Commit: `159874e`
