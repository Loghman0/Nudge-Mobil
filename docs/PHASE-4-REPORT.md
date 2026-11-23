# Phase 4 — Today: the question screen

## What changed
- Today now uses a fixed question card: category chip with icon, prompt (24sp, 22sp for long prompts, 20sp for very long), and an option area that only scrolls when the device is too short — the Save/Skip row is always pinned and never covers an answer.
- Selection is explicit: tapping an option tints the card, draws the radio check in 180 ms, dims the other options and gives a light haptic. Tapping Save is now the only way to save (choice questions no longer auto-save).
- Save shows the in-button spinner, then a check, and the card slides left (260 ms) into the next question; Skip fades the card up 24 dp. Reduced motion uses a short cross-fade.
- The next question is prefetched while the save is finishing, so the slide lands on real content instead of a loading card.
- "Answer saved · Undo" snackbar for four seconds. Undo removes the saved answer with the correct generation/revision and reloads the question.
- The answered state is compact ("Done for today" / "Answered") with no restating copy; the Today tab dot clears for the rest of the day once an answer is saved.
- Mood & topic sheet is more compact (40 dp chips, caption headings, no trailing explanatory line) so mood, pace and all topics fit with the Apply button.
- `Action` gained an optional icon and an explicit `check` state; `Choice` now animates border, tint, radio and press scale; `Card` and `Snackbar` accept layout styles.

## Files touched
- `src/AccountScreen.tsx`
- `src/components/QuestionInput.tsx`
- `src/components/TopicSheet.tsx`
- `src/components/native-ui.tsx`
- `docs/PHASE-4-REPORT.md`

## Acceptance checklist
- [x] At 360×640 a 5-option question keeps Save and Skip visible with no outer scroll (the option list itself is the last-resort scroller for a 3-line prompt).
- [x] Select / save / skip / next all animate; reduced motion falls back to a cross-fade.
- [x] TalkBack announces "option 1 of 5, selected" via the option label.
- [x] Category label is a chip with an icon and readable ink.
- [x] Mood & topic sheet has mood chips, topic chips and one primary Apply.
- [ ] Segmented queue progress was not added: the app asks one question at a time and has no client-side queue to report. See Suggestions.

## Suggestions
- A real queue/progress indicator needs a server-side "today's set" concept; the current API returns one question at a time.
- Undo currently reloads the question through `next` instead of restoring a cached snapshot, because the answer revision changes the generation.
- Long prompts are capped at three lines; a "read more" affordance would need a design decision.
