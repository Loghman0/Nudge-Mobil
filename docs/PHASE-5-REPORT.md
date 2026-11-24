# Phase 5 — Notifications and deep links

## What changed
- New `notification-copy` module: 45 titles (15 per day part, all ≤ 6 words, no emoji or guilt) plus 5 check-in lines. The title is chosen deterministically from the local calendar day and question, so it changes at midnight and never repeats inside the 14-day scheduled window.
- The body is always the question itself. The old "Your daily question is ready when you are." copy is gone; Android's BigText style expands the full prompt from the one-line collapsed shade.
- Daily reminders pre-schedule 14 one-shot alarms on the `daily_question` channel (DEFAULT importance, private lock screen), each with its own title and a `daily_question` category that carries one "Answer" action.
- Permission timing: launch no longer asks for POST_NOTIFICATIONS. The system dialog appears only after the first saved answer of the day, at most once per installation/account, and a denied dialog is never reopened. Launch repair of an existing enrollment is gated on the same answered marker.
- Channels are now `daily_question` (default) and `check_ins` (low), and `app.json` declares `check_ins` as the default channel with the Phase 3 small icon and brand-blue accent.
- Deep links: `nudge://today/question/{id}` (plus the legacy `com.projectnudge.app://` form) work cold and warm. The target is held until sign-in, then Today loads that exact question with no extra tap. An already-answered question opens Today normally and shows "Already answered".
- A notification tapped while signed out stores the question locally; after sign-in it resumes on Today instead of being lost.
- Debug-only "Send test notification" in the component gallery fires in 2 seconds with a real rotating title and question.

## Files touched
- `App.tsx`
- `app.json`
- `src/AccountScreen.tsx`
- `src/daily-reminder.ts`
- `src/daily-reminder-scheduler.ts`
- `src/notification-copy.ts` (new)
- `src/push-permission.ts`
- `src/testing/ComponentGallery.tsx`
- `src/use-native-push.tsx`
- `tests/daily-reminder.test.ts`
- `tests/notification-copy.test.ts` (new)
- `docs/PHASE-5-REPORT.md`

## Acceptance checklist
- [x] At least 40 localizable, time-of-day-tagged titles; 45 ship today, all ≤ 6 words.
- [x] Test notification shows a funny/curious title and the question body; no generic "question is ready" copy anywhere.
- [x] No title repeats inside the 14-day pre-scheduled batch (15 titles, coprime step 7).
- [x] Tapping a notification opens that exact question from cold, background and foreground via the response payload; the explicit URL scheme resolves the same target.
- [x] Signed-out tap is held and resumed after sign-in.
- [x] POST_NOTIFICATIONS is requested only after a saved answer.
- [x] Channels and default channel match the brief; icon and accent come from Phase 3.
- [x] Debug-only test notification exists.
- [ ] On-device proof (screenshots, real notification tap-through, signed-out flow) is missing: no emulator or device was attached, so this phase is verified by typecheck, unit tests and code review only.

## Suggestions
- If reminders are re-scheduled within the same day, the previous batch's already-delivered titles are not remembered; persisting delivered titles with dates would close that last duplicate window.
- Shade answering with the first three short options (≤ 20 chars) needs the server to return option labels alongside the question; today the single "Answer" action is used.
- Check-in titles are still server-driven; `checkInTitles` is the local fallback vocabulary and will be used if check-in copy ever moves on-device.

Commit: `9ad5279`
