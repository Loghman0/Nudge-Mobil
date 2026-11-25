# Nudge Mobile — final string audit (Phase 9, 2026-11-25)

Scope: every user-visible string in `src/` chrome (titles, buttons, rows, banners,
empty states, sheets). Rules from the Fix & Refine master prompt.

## Rules applied
- Titles ≤ 4 words; buttons ≤ 3 words (verb-first).
- No restating subtitles, apologies, or "plain language" disclaimers.
- No emoji in chrome. No privacy claim without a backing behavior.
- Empty state = one line + one action. Error = one line + Retry.
- Status is never color-only: dot/pill always carries text (Done / Due / Review).

## Audit results
| Check | Result |
| --- | --- |
| "plain language" / apology strings | 0 matches in `src/` (grep verified) |
| Emoji in chrome | none (Ionicons only) |
| Loading text ("Loading…") | removed from all screens in Phase 8; skeletons carry no text |
| Privacy claim vs collection | fixed: "Name and country are optional." matches Edit profile (`PrivacyPolicy.tsx`) |
| Language row shows `en` | fixed: picker shows "English" via `LANGUAGE_NAMES` (`AccountTools.tsx`) |

## Key final strings
- Tabs: Today · Decide · Journal · You
- You rows: Your reflections / Your answers / Tools & data / Account & settings / Privacy policy / Pause or delete
- Account rows: Edit profile / Gentle sounds / Check-ins / Privacy and data / Privacy policy / Terms / Sign out / Leave Nudge
- Today: "Today's question", "One more question", "All caught up", "Done for today", Save / Skip
- Empty states: "No saved answers yet." + Answer a question · "No reflections yet." + Try a question · "No decisions yet." + Start a comparison · "No check-ins yet." + Refresh · "No saved settings yet."
- Offline banner: "Offline. Changes wait for a connection." + Retry
- Destructive confirms: type DELETE / DELETE HISTORY / FORGET keyword sheets

## Trims made in Phase 9
- `FoundationTools.tsx`: intro → "Optional starter questions, separate from Today."
- `SettingsTools.tsx`: intro → "Saved vocabulary for recurring comparisons."; empty card → "No saved settings yet."

## Known long copy kept on purpose
Uncertain-save warnings (DecisionScreen pending card, AccountTools reauth,
FoundationTools blocked notice) stay longer than one line because they describe
real data-loss risk; shortening them would hide consequences.