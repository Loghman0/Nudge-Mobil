# Nudge Mobile — String Audit (Phase 0)

Generated 2026-11-23, branch `polish/ui-fixes`, baseline `6632420`.
Every user-facing string below was read from the current source. For each screen
the audit marks **Keep**, **Shorten**, or **Delete** and proposes the Phase 9
text. Questions and legal text that come from data files or the web policy are
listed as out of scope.

The governing rule is from `docs/DESIGN_BRIEF.md` line 59:

> **Copy rule.** Delete subtitles that restate the title, apologies, reassurance
> and "plain language" disclaimers. Titles ≤ 4 words, buttons ≤ 3 words. No emoji
> in UI chrome. Don't write privacy/data claims that the code doesn't back up.

---

## 1. What the app actually collects (verified from code)

| Data | Where the code confirms it | Notes |
|---|---|---|
| Email or Google identity | `src/use-native-auth.ts`, `src/auth-form.ts:32-35` | Required to sign in |
| Display name (`full_name`) | `AccountTools.tsx:108` → `AccountApi.basics` (`account-api.ts:1,25`); shown via `App.tsx:197`, `AccountScreen.tsx:342` | **Optional free text, but asked for** |
| Country, Language, Occupation | Same field list; same persistence | **Asked for** as free text |
| Time zone | Push registration (`push-registration.ts:37-41`) and profile (`account-api.ts:13`) | Sent with push settings |
| Answers (preview + saved) | `App.tsx` draft; `DiscoveryApi` answers; `ProfilePanel` | Preview stays in device secure storage until claimed |
| Insights + feedback ("Fits me / At times / Not me") | `ProfilePanel.tsx:66-78` | Stored server-side |
| Decisions: options, priorities, expected outcome, reflections, check-ins | `DecisionForm.tsx`, `DecisionScreen.tsx`, `MoreTools` outcomes | `reflection_due_at` schedules check-ins |
| Memories / notes | `NoteReview.tsx` → `extractNotes`/`confirmNotes`; `MoreTools` memory library | Only after the user confirms |
| Earlier beliefs / preferences | `MoreTools` beliefs/earlier pages | Inferred + explicit, correctable |
| Decision circles: circle name, invite code, poll questions/options, vote totals | `MoreTools.tsx:99-129` | "Your selection is private" claim — see §3 |
| Optional activity counts | `ProfilePanel.tsx:114-115` | Event names and times only, opt-in |
| Daily reminder settings | `src/daily-reminder.ts` (on-device) | Random/fixed/off, per device |
| Exit reasons | `DeleteAccount.tsx:24`, `AccountApi.recordExitReasons` (`account-api.ts:41`) | Posted while authenticated — see §3 |
| **Not** collected | No contacts, no location (no permission requested; `app.json` blocked permissions), no advertising ID, no clinical data | Confirmed |

---

## 2. Privacy claims that must change (blocking for Phase 7/9)

### 2.1 Name / country contradiction — **confirmed**

- `PrivacyPolicy.tsx:7`: *"We do not ask for your name, contacts or location to use Nudge."*
- `AccountTools.tsx:108`: Edit profile asks **Name**, **Country**, **Language**, **Occupation**; `App.tsx:197` even uses `full_name` as the greeting name.

Phase 7/9 must rewrite the "What we collect" card. Proposed replacement:

> **What we collect** — Your email or Google sign-in; the name, country,
> language and occupation you choose to add; the answers, decisions, memories
> and reminders you save; and, if you turn it on, anonymous activity counts.
> We never ask for contacts or location.

### 2.2 Exit reasons claim — **unverified, assume false**

`DeleteAccount.tsx:36` says *"Reasons are stored without your name and only used
as totals."* The client POSTs them through the signed-in session
(`recordExitReasons`); whether the backend strips the account id cannot be seen
from this repo. Until the server code proves it, the safe rewrite is:

> **Leave Nudge** — Tell us why, if you like. It helps us fix what went wrong.

If the backend does anonymize, the claim can return as one short sentence.

### 2.3 "Voting totals are shared; your selection is private"

`MoreTools.tsx:108`. Totals are shared by design (`totalVotes`), and the UI only
ever submits the current user's choice. This claim matches the client; keep it,
pending a backend check in Phase 9.

### 2.4 "On this device your in-progress preview is kept in encrypted storage"

`PrivacyPolicy.tsx:11`. Confirmed: `secureStorage` wraps `expo-secure-store`
(`src/secure-storage.ts`). Keep.

---

## 3. Filler set named in the brief — current location and decision

| Filler (brief) | Where | Decision |
|---|---|---|
| "Small choices, clearer you." | `OpeningMotion.tsx:71` | **Delete** the tagline. Keep mark + "Nudge". |
| "Sign in to pick up where you left off." | `App.tsx:221` | **Delete**. Hero "Welcome back" is enough. |
| "Save your answers and start exploring." | `App.tsx:221` | **Delete**. Buttons already say what happens. |
| "Use the email and password you signed up with." | `EmailPasswordForm.tsx:76` | **Delete**. |
| "The short version, in plain language …" | `PrivacyPolicy.tsx:17` | **Delete** the first two sentences; keep "Nudge is a self-knowledge tool, not a clinical or diagnostic service." |
| "We're sorry to see you go. Before you choose …" | `DeleteAccount.tsx:36` | **Delete**; replace per §2.2. |
| "Reasons are stored without your name …" | `DeleteAccount.tsx:36` | **Delete** (unverified claim). |
| "Loading your answers…" | `AccountScreen.tsx:310` | **Delete**; the skeleton replaces it (Phase 8). |
| One description sentence under almost every row | You (`AccountScreen.tsx:352-357`), Account menu (`AccountTools.tsx:87-98`), Tools home (`MoreTools.tsx:89-90`) | **Delete** captions below; icon + title carry the meaning. See §4. |

Other generated-sounding copy found by this audit:

| String | Where | Decision |
|---|---|---|
| "Six quick questions, no right answers — just what sounds like you. Nudge uses them to make everyday choices easier." | `App.tsx:203` | **Shorten**: "Six quick questions. No right answers." |
| "Know yourself, one small choice at a time." | `App.tsx:202` | **Keep** (it is the product's one line of voice), optional trim to "One small choice at a time." |
| "Your question history is temporarily unavailable. Try refreshing in a moment." | `AccountScreen.tsx:311` | **Shorten**: "Your answers couldn't load." |
| "No reflection to make yet. A few answers can be a place to start." | `ProfilePanel.tsx:64` | **Shorten**: "Answer a few questions to see reflections." |
| "Your answers point in different directions. Nudge will ask for context instead of using this as a fixed preference." | `ProfilePanel.tsx:68` | **Shorten**: "Mixed signals — Nudge will ask for context." |
| "Exclude an answer to keep it in your history without using it in reflections. Delete removes it and its revisions." | `ProfilePanel.tsx:83` | **Shorten**: "Excluded answers stay in history but aren't used in reflections." |
| "Optional activity counts contain event names and times, never answer text. Turning this off deletes those counts." | `ProfilePanel.tsx:115` | **Shorten**: "Event names and times only, never answer text. Turning this off deletes them." |
| "Keep shared votes separate from your personal answers and memory." | `MoreTools.tsx:100` | **Delete** (reassurance). |
| "Review preferences learned from earlier decisions. You can change your mind." | `MoreTools.tsx:133` | **Shorten**: "Preferences learned from earlier decisions. You can change them." |
| "Correct or forget older beliefs. Changes clear saved comparison settings and explanations; your journal stays." | `MoreTools.tsx:139` | **Shorten**: "Editing a belief clears saved comparisons. Your journal stays." |
| "Facts, goals, habits and constraints you previously reviewed. Editing or deleting clears saved comparison settings and explanations; your journal stays." | `MoreTools.tsx:148` | **Shorten**: "Saved facts, goals, habits and constraints. Edits clear saved comparisons; your journal stays." |
| "These are descriptions of recorded outcomes, not predictions." | `MoreTools.tsx:157` | **Keep** (functional disclaimer, one sentence). |
| "Change the search or filters." | `DecisionScreen.tsx:155` | **Keep** (actionable empty state). |
| "This may have saved. Check the same request to confirm it without duplicates." | `NoteReview.tsx:55` | **Shorten**: "This may have saved. Check before retrying." |
| "Your next saved answer will appear here." | `RecentAnswers.tsx:15` | **Shorten**: "No saved answers yet." |
| "It helps us fix what went wrong." (if kept) | `DeleteAccount.tsx:36` | **Keep** once, no apology. |

---

## 4. Row captions to delete (the "sentence under every row" problem)

You — `AccountScreen.tsx:352-357` (6 rows)
- "What Nudge has noticed, plus your question preferences."
- "Review, correct or remove anything you saved."
- "Memories, patterns, circles and your data."
- "Profile, privacy, terms and sign out."
- "What we collect, why, and the controls you have."
- "Take a break, or leave for good. Tell us why first."

→ **Delete all six captions.** Phase 1 adds icons in the existing 36 dp badge
style, which replaces the need for descriptions. Labels stay:
Your reflections · Your answers · Tools & data · Account & settings · Privacy policy · Pause or delete account.

Account menu — `AccountTools.tsx:87-98` (6 rows)
- "Name, country, language and occupation" · "Soft feedback when you save" ·
  "Return to choices you made" · "AI assistance and data controls" ·
  "How we use your data, in plain language" · "Take a break, or leave for good"

→ **Delete all six.** Keep the section captions "Profile / Preferences /
Privacy & data" (they are 1–2 words).

Tools home — `MoreTools.tsx:89-90`
- "Review what you have saved" · "Look back at how choices turned out" ·
  "Consider a choice with other people" · "Daily questions and check-ins on this phone"

→ **Delete the first, second and fourth.** Keep one short line for Decision
circles because the feature is new to users: "Choose together." (2 words).
The "Phone notifications" row keeps no caption; the screen inside explains it.

Orphan row actions (keep, but note for layout):
- "Starter preferences and milestones" (`MoreTools.tsx:94`) is an Action under
  the More tools expander; fine, but 4 words. Option: "Starter preferences".

---

## 5. Screen-by-screen audit

Legend: **K** keep · **S** shorten (proposed text shown) · **D** delete.

### 5.1 Launch / splash / opening motion

| String | Where | Act |
|---|---|---|
| "Nudge" | `OpeningMotion.tsx:70` | K |
| "Small choices, clearer you." | `OpeningMotion.tsx:71` | D |
| "Opening Nudge" (a11y) | `OpeningMotion.tsx:60` | K |
| "Loading your space…" | `LoadingScreen.tsx:7` | K (only shown during boot; Phase 8 replaces with skeleton where a layout exists) |

### 5.2 Pre-auth intro

| String | Where | Act |
|---|---|---|
| "Know yourself, one small choice at a time." | `App.tsx:202` | K |
| "Six quick questions, no right answers — just what sounds like you. Nudge uses them to make everyday choices easier." | `App.tsx:203` | S → "Six quick questions. No right answers." |
| "Get started" (hint "Begin the six questions.") | `App.tsx:204` | K |
| "I already have an account" | `App.tsx:205,217` | S → "Sign in" |
| a11y "Welcome to Nudge. Get started to answer six quick questions." | `App.tsx:170` | K |

### 5.3 Pre-auth questions (6, from `src/core/onboarding.json`)

| String | Where | Act |
|---|---|---|
| Question prompts and choice labels | `onboarding.json` | K (content, not chrome; verify rows fit in Phase 4) |
| "N of 6" progress | `ProgressIndicator` | K |
| a11y hint "Saves this answer and opens the next question." | `App.tsx:211-215` | K |

### 5.4 Sign in / results

| String | Where | Act |
|---|---|---|
| "Welcome back" / "You're ready to Nudge." | `App.tsx:220` | K |
| "Sign in to pick up where you left off." / "Save your answers and start exploring." | `App.tsx:221` | D |
| "Continue with Google" | `GoogleButton.tsx:6` | K |
| "or use email" | `EmailPasswordForm.tsx:51` | K |
| "Sign in" / "Create account" tabs | `EmailPasswordForm.tsx:53-54` | K |
| "Email", "Password", "Confirm password" | `EmailPasswordForm.tsx:58-67` | K |
| "Use the email and password you signed up with." | `EmailPasswordForm.tsx:76` | D |
| "New to Nudge? Create an account above." | `EmailPasswordForm.tsx:76` | D |
| "We'll email you a confirmation link before you can sign in." | `EmailPasswordForm.tsx:76` | K |
| Validation errors ("Enter your email address." … "Passwords do not match.") | `auth-form.ts:8-27` | K (functional, already short) |

### 5.5 Today (`AccountScreen.tsx:321-336`)

| String | Where | Act |
|---|---|---|
| "Today" hero | `:322` | K |
| "Mood & topic" / "Mood: X" | `:322` | K |
| "Finding your question…" | `:323` | D in Phase 8 (skeleton) |
| "You've answered this question. You can review it in You, or explore another." | `:326` | S → "You've answered this. Review it in You, or ask another." |
| "One more question" | `:326` | K |
| "I'd like one more question" | `:332` | S → "One more question" (same label as above; context differs) |
| "Choose another topic" | `:333` | K |
| "Open today's question" | `:335` | K |
| "Save answer" / "Skip" | `:363-364` | K (pinned footer) |

### 5.6 Mood & topic sheet (`TopicSheet.tsx`)

| String | Where | Act |
|---|---|---|
| "Question settings" (sheet title) | `:23` | K |
| "How are you feeling?" | `:24` | K |
| "How much do you feel like doing?" | `:26` | S → "How much energy?" |
| "Light / Curious / Deeper" | `:27` | K |
| "Pick a topic" | `:28` | K |
| "Any topic" + 13 topic names | `:30-31` | K (names are content) |
| "Muted topics stay hidden. Change them in You → Your reflections → question preferences." | `:33` | S → "Muted topics stay hidden. Change them in Your reflections." |
| "Show a question" | `:23` | K |

### 5.7 Decide — Options / Priorities / Review (`DecisionForm.tsx`, `DecisionScreen.tsx`)

| String | Where | Act |
|---|---|---|
| "Decide" hero | `DecisionScreen.tsx:143` | K |
| "Saved settings" | `:143` | K |
| Step chips "Options / Priorities / Review" | `DecisionForm.tsx` (stepper) | K |
| "Using {setting name}" | `DecisionForm.tsx:44` | K |
| "Review the setting and meanings for this choice." | `:44` | D |
| "Setting" / placeholder "A game, a project, work, everyday life…" | `:45` | K |
| "What matters in this choice?" | `:47` | K |
| "Priority" / "For example, easier to get to" | `:57` | K |
| "Rate how well each option fits from 0 to 10. Leave an unknown rating blank." | `:59` | S → "Rate each option 0–10. Leave unknowns blank." |
| "Unknown" (placeholder) | `:60` | K |
| "More comparison options" | `:63` | K |
| "My recorded preferences and experiences" | `:67` | S → "My saved preferences" |
| "Criteria I choose" | `:68` | K |
| "Current mood: X" / "Keep this mood" / "Change mood" | `:71` | K |
| "Add a priority if it matters here, then rate the options yourself." | `:73` | K |
| "Nudge can reflect on relevant experiences you have saved. If there is not enough evidence, it will leave the choice open." | `:76` | S → "Nudge uses experiences you've saved. If they're thin, it leaves the choice open." |
| "Use your own ratings or known measurements. Leave anything you do not know blank." | `:77` | S → "Use your own ratings. Leave unknowns blank." |
| "Suggest criteria from my answers" | `:78` | S → "Suggest criteria" |
| "No relevant suggestion for this setting yet. Add what matters to you." | `:79` | S → "Nothing to suggest yet. Add what matters to you." |
| "Higher values suit me" / "Lower values suit me" | `:89` | K |
| "Remove criterion" / "Add a criterion" | `:93-95` | K |
| "Title (optional)" | `:101` | K |
| "What do you expect to happen? (optional)" | `:105` | S → "Expected outcome (optional)" |
| "Compare these options" | `:108` | K |
| "Back to options" | `:110` | K |
| "Back to priorities" (if present) | `:110` | K |
| "Does this describe your choice?" | Review heading | K |
| "Review this decision first." | validation | K |
| "Pick one thing that matters here, such as time or effort, and compare the options on that." | `DecisionScreen.tsx:198` | S → "Pick one thing that matters, like time or effort." |
| "Compare with one priority" | `:198` | S → "Compare with a priority" |
| "Copy and review this comparison" | `:181` | S → "Copy this comparison" |
| "Save {option} as your choice?" | `:167` | K |
| "Save my choice" / "Keep deciding" | `:167` | K |
| "What mattered in this choice?" (placeholder "A short commute on weekdays") | `:170` | K |
| "Remember what mattered" / "Save priority" / "Cancel" | `:172-174` | K |
| "Set this decision aside?" / "Keep it in your journal without choosing an option." / "Let it go" | `:188` | K |
| "Set aside in your journal." | `:164` | K |
| "Refresh saved details" / "Reload saved details" / "Retry the same change" / "Retry keeping this device draft" | `:146-148` | S last → "Retry saving draft"; others K |
| "Loading your decision…" / "Loading saved settings…" | `:149` | D in Phase 8 |

### 5.8 Journal (`DecisionScreen.tsx`, `JournalFilters.tsx`)

| String | Where | Act |
|---|---|---|
| "Your journal" hero | `:143` | K |
| "Search decisions" (field) · "Search journal" · "Filter journal" | `:154-160` | K (layout changes in Phase 6, strings stay) |
| "Your journal is empty." | `:155` | K |
| "No matches. Change the search or filters." | `:155` | K |
| "Start a comparison" | `:155` | K |
| "{n} saved decisions" · "Previous decisions" · "More decisions" | footer | K |
| Filters: "Any progress / Still deciding / Choice made / Reflected on / Set aside" | `JournalFilters.tsx:8` | K |
| Filters: "Any category" + 13 category names | `JournalFilters.tsx:17` | K (names are content) |
| "Filter journal" sheet title · "Clear" / "Apply" | `JournalFilters.tsx` | K |

### 5.9 You (`AccountScreen.tsx:349-358`)

| String | Where | Act |
|---|---|---|
| "You" hero | `:350` | K |
| Name / "Your Nudge account" | `:197,351` | K (name is fine; styling changes in Phase 7) |
| Row labels (6) | `:352-357` | K |
| Row captions (6) | `:352-357` | D (§4) |

### 5.10 Your reflections / About you (`ProfilePanel.tsx`)

| String | Where | Act |
|---|---|---|
| "About you" / "Your answers" | `:61` | K |
| "{n} answers · {n} areas explored" | `:63` | K (data summary, not filler) |
| "No reflection to make yet. A few answers can be a place to start." | `:64` | S → "Answer a few questions to see reflections." |
| "Try a question" | `:64` | K |
| "{domain} · {state}" / "Excluded from suggestions" / "Context needed" | `:66` | K |
| "For '{answer}'… You chose '{choice}'." | `:67` | K (evidence) |
| "Your answers point in different directions. Nudge will ask for context instead of using this as a fixed preference." | `:68` | S → "Mixed signals — Nudge will ask for context." |
| "See source answers" / "Hide source answers" | `:69` | K |
| "Correct this answer" | `:74` | K |
| "Fits me / At times / Not me" | `:76-78` | K |
| "Save correction" / "Cancel correction" | `:57-58` | K |
| "Exclude an answer to keep it in your history without using it in reflections. Delete removes it and its revisions." | `:83` | S → "Excluded answers stay in history but aren't used in reflections." |
| "… · Forgotten — not used in your profile" / "… · Excluded" | `:87` | K |
| "Edit answer" / "Delete answer" / "Keep it" / "Delete this answer permanently" | `:89-95` | K |
| "Answers 1–10 of N" | `:100` | K |
| "Previous answers" / "Next answers" | `:101-102` | K |
| "Back to About you" | `:107` | K (becomes a back affordance in Phase 1/7) |
| "Include childhood and uncertainty" | `:112` | K |
| "Include short written answers" | `:113` | K |
| "Share activity counts to improve Nudge" | `:114` | S → "Share activity counts" |
| "Optional activity counts contain event names and times, never answer text. Turning this off deletes those counts." | `:115` | S → "Event names and times only, never answer text. Turning this off deletes them." |
| "Save question preferences" | `:118` | K |

### 5.11 Recent answers (`RecentAnswers.tsx`)

| String | Where | Act |
|---|---|---|
| "Recent answers" hero | `:15` | K |
| "Your next saved answer will appear here." | `:15` | S → "No saved answers yet." |
| "Change answer" / "Delete" | `:19` | K |

### 5.12 Tools & data (`MoreTools.tsx`) — inline strings

The Tools section is the only area allowed to be long (lists, receipts,
disclaimers). Audit only flags generated-sounding or rule-breaking strings:

| String | Where | Act |
|---|---|---|
| "Tools" hero | `:83` | K |
| Home rows + captions | `:89-90` | S (§4) |
| "More tools" / "Fewer tools" | `:91` | K |
| "Add a note" / "Check an earlier preference" / "Inspect earlier memory" | `:93` | S middle → "Earlier preference" |
| "Starter preferences and milestones" | `:94` | S → "Starter preferences" |
| "Memory library" / "Outcome patterns" / "Decision circles" | `:89` | K |
| "Review what you have saved" etc. | `:89` | D (§4) |
| Circle: "Keep shared votes separate from your personal answers and memory." | `:100` | D |
| "Create circle" / "Join circle" / "Open circle" / "Leave circle" / "Delete circle" | `:102-117` | K |
| "Invitation code" + "Share invitation code" / "Refresh invitation code" | `:103-114` | K |
| "Refreshing the invitation disables the old code." | `:114` | K |
| "Leave this circle? Your personal answer history stays in your account." | `:117` | K |
| "{n} members · vote totals are shared; your selection is private." | `:108` | K |
| "Vote question" / "Add option" / "Remove last option" / "Open vote" / "Close vote and show result" | `:119-128` | S last → "Close vote" |
| "Voting open / Vote closed · {n} votes" | `:125` | K |
| "No votes were cast; there is no winner." / "The result is tied; there is no single winner." / "One option received the most votes." | `:127` | S last → "Most votes went to one option." |
| "Showing the latest {n} votes at most." | `:129` | K |
| Beliefs: "Find an earlier belief" / "Search" / "Inspect evidence" / "Correct belief" / "Forget belief" | `:138-146` | K |
| Beliefs copy lines | `:139,144` | S per §3 |
| Memories: "Find a memory" / "Edit memory" / "Delete memory" / "Delete this memory" / "Keep memory" | `:138-153` | K |
| Memories copy lines | `:148,151` | S per §3 |
| "Decision activity" / "30-day AI recap" / "Recent reflections" / "Review this decision" | `:155-160` | K |
| "From your latest {n} decisions…" | `:157` | K |
| "Not rated" / "regret recorded" | `:160` | K |
| Earlier: "Preference timeline" / "Inspect or correct earlier memory" | `:131,173` | S last → "Inspect earlier memory" |
| Timeline receipts ("You stated this preference" …) | `:166-171` | K |
| "Refresh" | `:175` | K |
| Notes: see §5.13. Recap: see §5.14. | | |

### 5.13 Add a note (`NoteReview.tsx`)

| String | Where | Act |
|---|---|---|
| "What would you like Nudge to remember?" | `:36` | K |
| placeholder "A goal, habit or practical limit" | `:37` | K |
| "Sends this note to AI. Nothing is saved until you confirm." | `:38` | K |
| "Find suggestions" | `:39` | K |
| "Edit or leave out anything that does not fit." | `:41` | S → "Edit or skip anything that doesn't fit." |
| "{i} of {n} · {kind}" | `:43` | K |
| "Change type" / "Close types" · Fact / Goal / Habit / Constraint | `:45-46` | K |
| "Include this memory" / "Selected to save" | `:47` | K |
| "Previous" / "Next" | `:48` | K |
| "Review selected ({n})" | `:50` | K |
| "Discard suggestions" | `:51,58` | K |
| "Save {n} memories?" | `:53` | K |
| "This may have saved. Check the same request to confirm it without duplicates." | `:55` | S → "This may have saved. Check before retrying." |
| "Check same save request" / "Confirm and save" | `:56` | K |
| "Back to suggestions" | `:57` | K |
| "Close this review" | `:58` | K |
| "Suggestions discarded. Nothing was saved." / "Review closed. Check Memory library for any saved entries." | `:51,58` | K |
| "{n} memories saved. You can edit or delete them in Memory library." | `:26` | K |

### 5.14 30-day recap (`MonthlyRecap.tsx`)

| String | Where | Act |
|---|---|---|
| "AI uses decision totals and up to six question/choice examples from the last 30 days. It does not receive your reflection notes." | `:26` | K (verified privacy statement; keep) |
| "Based on {n} completed decisions in the 30 days ending {date}." | `:26` | K |
| "Sample of the latest {n}…" / "Older decisions in this period are outside this sample." | `:26` | K |
| "Write my recap" / "Write a new recap" / "Dismiss recap" | `:29-30` | K |
| Reason lines (7) | `:6-14` | K (each already one short sentence) |

### 5.15 Answer milestone toast (`AnswerMilestone.tsx`)

| String | Where | Act |
|---|---|---|
| "🌱" + "{n} answers saved" | `:15` | **Emoji must go** (chrome rule). Replace with Ionicons leaf/seedling in `theme.accent`, or keep text only. |

### 5.16 Check-ins (`AccountTools.tsx:133-141`)

| String | Where | Act |
|---|---|---|
| "Check-ins" title | `:133` | K |
| "No check-ins yet. Schedule one after choosing a decision." | `:135` | K |
| "Read / Unread · date" | `:137` | K (Phase 1 adds the status dot + text) |
| "Reflect on this decision" / "Dismiss check-in" / "Dismiss all unread check-ins" | `:136-139` | S last → "Dismiss unread" |
| "Previous check-ins" / "More check-ins" / "Refresh check-ins" | `:140-141` | K |
| "Loading your check-ins…" | `:134` | D in Phase 8 |

### 5.17 Account menu (`AccountTools.tsx:85-101`)

| String | Where | Act |
|---|---|---|
| Section labels "Profile" / "Preferences" / "Privacy & data" | `:86-93` | K (1–2 words) |
| Row labels (6) + captions | `:87-97` | K labels, D captions (§4) |
| "Review the current terms" | `:100` | K |
| "Reload account" / "Reload account before continuing" | `:83-84` | S last → "Reload account" |
| "Confirm your password to continue with this account." | `:79` | K |
| "Confirm and continue" / "Sign in with Google again" | `:81-82` | K |
| "Loading account settings…" | `:75` | D in Phase 8 |
| Toasts "Profile saved." / "Your agreement is saved." / "Account deleted." | `:40,109,116` | K |

### 5.18 Edit profile (`AccountTools.tsx:102-111`)

| String | Where | Act |
|---|---|---|
| "Edit profile" | `:105` | K |
| "Only you can see these details." | `:105` | K (it is true, one sentence; keep) |
| "Name" / "Country" / "Language" / "Occupation" | `:108` | K |
| Placeholders "How should Nudge address you?" / "Where you live" / "Your preferred language" / "What you spend your days on" | `:108` | K (short, useful) |
| "Save profile" | `:109` | K |
| Language showing raw `en` | `:108` | **Bug, not copy**: replace the free-text field with a picker or make the label "Language code". Listed under Suggestions for Phase 7. |

### 5.19 Terms (`AccountTools.tsx:112-117`)

| String | Where | Act |
|---|---|---|
| "Your choice about the terms" | `:112` | S → "Terms" |
| "Read Nudge's current Terms and Privacy policy before continuing. They describe eligibility, how your answers are used and your controls." | `:112` | S → "Read these before you continue." |
| "Read Terms · opens browser" / "Read Privacy policy · opens browser" | `:113` | S → "Read Terms" / "Read Privacy policy" (the link affordance says it opens the browser) |
| "I meet the Terms' eligibility requirements ({age}+)." | `:114` | S → "I am {age} or older." |
| "I accept the current Terms and acknowledge the Privacy policy." | `:115` | S → "I accept the Terms and Privacy policy." |
| "Save my agreement" | `:116` | K |

### 5.20 Privacy & data (`AccountTools.tsx:118-132`)

| String | Where | Act |
|---|---|---|
| "AI assistance" | `:119` | K |
| "AI can process questions and notes you submit, along with limited decision summaries." | `:119` | K (verified in backend AI accounting; keep) |
| "Review terms before enabling AI" | `:120` | S → "Review terms" |
| "Turn on/off AI assistance" | `:121` | S → "AI assistance" as a toggle label with state text (Phase 7 switch), or "Turn AI on/off" |
| "Start fresh, or leave" | `:124` | K (4 words) |
| "Make Nudge forget learned patterns" | `:124` | S → "Forget learned patterns" (3) |
| "Delete decision history" / "Delete my account" | `:124` | K |
| Warning bodies (`:126`) | `:126` | K (destructive confirmation; keep full clarity) |
| "Type {KEYWORD} to confirm" | `:127` | K |
| Danger buttons ("Permanently delete my account" / "Delete my decision history" / "Forget learned patterns") | `:128` | S first → "Delete account" |
| "Keep my data" | `:129` | K |

### 5.21 Privacy policy (`PrivacyPolicy.tsx`)

| String | Where | Act |
|---|---|---|
| "How we use your data" hero | `:16` | K |
| "The short version, in plain language. Nudge is a self-knowledge tool, not a clinical or diagnostic service." | `:17` | S → "Nudge is a self-knowledge tool, not a clinical or diagnostic service." |
| Card 1 title/body | `:7` | **Rewrite** per §2.1 |
| Card 2 title/body | `:8` | K ("structured preferences, not a score of your personality" is accurate) |
| Card 3 title/body | `:9` | K (no ads/selling; verify provider wording in Phase 9) |
| Card 4 title/body | `:10` | K (controls listed exist) |
| Card 5 title/body | `:11` | S → fix typo "a access-controlled" → "an access-controlled"; keep the rest |
| "Read the full privacy notice · opens browser" | `:25` | S → "Full privacy notice" |

### 5.22 Leave Nudge (`DeleteAccount.tsx`)

| String | Where | Act |
|---|---|---|
| "Leave Nudge" hero | `:35` | K |
| Apology + reasons explanation | `:36` | D → replace per §2.2 ("Tell us why, if you like. It helps us fix what went wrong.") |
| Reason labels (6) | `:8-13` | K (content; one is long — layout fix in Phase 7) |
| "Tell us more (optional)" | `:45` | K |
| "Pause my account" + hint | `:49` | K |
| "Delete permanently" + hint | `:50` | K |
| "Deleting erases your account, answers and decision history. This cannot be undone." | `:52` | K (confirmation clarity) |
| "Type DELETE to confirm" | `:53` | K |
| "Permanently delete my account" | `:54` | S → "Delete account" |
| "Keep my account" | `:55` | K |

### 5.23 State pages (`StatePages.tsx`)

| String | Where | Act |
|---|---|---|
| "You're offline." | `:15` | K |
| "Nudge can't reach the internet right now. Your saved answers stay on this device. Turn Wi-Fi or mobile data back on and we'll reconnect automatically." | `:16` | S → "Nudge can't reach the internet. Turn Wi-Fi or mobile data back on." (drop the reassurance claim about device storage — answers are server-side except the preview) |
| "Try again" / "Refresh" | `:17,26` | K |
| "Something went wrong." | `:24` | K |
| Message under it | `:25` | K |

### 5.24 Phone notifications sheet (`PhoneNotificationSettings.tsx`)

| String | Where | Act |
|---|---|---|
| "Phone notifications" | `:13` | K |
| Status lines (pending/error/enabled/off/checking) | `:14` | K |
| "Daily question reminders are scheduled on this phone. Check-ins are delivered by Nudge. Your answers stay inside Nudge." | `:15` | S → "Daily reminders are scheduled on this phone. Check-ins come from Nudge." (drop restating privacy) |
| "Daily question reminder" | `:16` | K |
| "Random daytime time" + hint | `:17` | K |
| "Fixed time" + hint | `:18` | K |
| "Time (HH:MM)" / "Save reminder time" | `:19` | K |
| "Off" + hint | `:20` | K |
| Permission caption (`:21`) | `:21` | K |
| "Checking this device…" / "Phone notifications are not configured yet. In-app check-ins still work." | `:22-23` | K |
| "Check-in quiet hours" | `:24` | K |
| "Quiet hours" / "From (HH:MM)" / "Until (HH:MM)" | `:25-26` | K |
| "Use current device time zone" | `:28` | S → "Use device time zone" |
| Error "Use a 24-hour time such as 22:00." etc. | `:11-12` | K |
| "Save phone settings" / "Enable phone notifications" / "Turn off phone notifications" / "Check same device change" | `:30-32` | K |
| "Android settings" / "Refresh status" | `:33` | K |

### 5.25 Reminder sheet (`ReminderSheet.tsx`)

| String | Where | Act |
|---|---|---|
| "Schedule a check-in" | `:23` | K |
| "Date: …" / "Time: …" | `:24-25` | K |
| "Device time" / zone name | `:22,26` | K |
| "Save check-in" / "Cancel" | `:23` | K |
| Picker errors | `:18,21` | K |

### 5.26 Notification copy (`src/daily-reminder.ts`, `push-registration.ts`, scheduler)

| String | Where | Act |
|---|---|---|
| Title "Nudge" | `daily-reminder.ts:35` | **Replace** in Phase 5 with one of ≥ 40 funny/question titles |
| Body = question prompt, else "Your daily question is ready when you are." | `:34` | K body = question; replace fallback with the chosen title/body pair in Phase 5 |
| Truncation at 140 chars | `:35` | Replace with BigText style (title + full question body) in Phase 5 |
| Channels `daily_questions`, `checkins` | scheduler / push | K (Phase 5 may rename display names only) |
| "Retire server daily enrollment" epoch | `use-native-push.tsx` | Internal; no copy |

---

## 6. Copy counts (rule compliance today)

Verified sample, not exhaustive:

| Rule | Offenders found |
|---|---|
| Titles ≤ 4 words | "Your choice about the terms", "How much do you feel like doing?", "Question settings" (2 → fine), "Start fresh, or leave" (4 → fine) |
| Buttons ≤ 3 words | "I already have an account" (5), "Suggest criteria from my answers" (5), "Copy and review this comparison" (5), "Retry keeping this device draft" (5), "Permanently delete my account" (4), "Make Nudge forget learned patterns" (5), "Dismiss all unread check-ins" (4), "Read the full privacy notice · opens browser" (7), "Share activity counts to improve Nudge" (6), "Use current device time zone" (5), "Compare with one priority" (4), "Reload account before continuing" (4), "Turn off phone notifications" (4), "Refresh invitation code" (3 → fine) |
| No emoji in chrome | 🌱 in `AnswerMilestone.tsx:15` |
| No exclamation marks | None found |
| No unbacked privacy claims | §2.1, §2.2 (and `StatePages.tsx:16` reassurance about on-device answers) |
| One supporting sentence per row | You (6), Account menu (6), Tools home (4) |

---

## 7. Strings to leave alone

- All six onboarding prompts and their choice labels (`src/core/onboarding.json`).
- All `src/core/questions.json` prompts and labels (local reminders draw from
  this file; changing them changes notification copy too).
- All legal wording in the web policy/terms; the app only links out.
- Every validation and recovery error in `auth-form.ts`, `AccountTools`,
  `DecisionScreen`, `NoteReview`, `MonthlyRecap`, `ReminderSheet`. They are
  functional, specific and already short.
- Dynamic server content: insight statements, memory contents, check-in titles
  and bodies, circle names, poll questions.
- Status labels "Read / Unread", "Still deciding / Choice made / Reflected on /
  Set aside" — these become the status tokens (text + dot) in Phase 1.

---

## 8. Owner decisions needed before Phase 9 (list, no answer required now)

1. **Name field vs. privacy policy** — either keep the name field and fix the
   policy (§2.1), or drop Name/Country from Edit profile. Recommendation: keep
   the fields (they personalize the greeting) and fix the policy.
2. **Exit reasons** — confirm with the backend whether reasons are truly
   anonymized. If not, use the neutral copy in §2.2.
3. **Opening tagline** — the brief deletes "Small choices, clearer you."; the
   opening motion then shows mark + wordmark only. Confirm that is acceptable
   (splash has no other copy).
4. **Language control** — free text today. Options: a short picker in Phase 7
   (adds a control, allowed as a layout fix) or relabel to "Language code".
   Recommendation: picker.
5. **Notification tone** — Phase 5 needs a tone for the ≥ 40 titles (playful vs.
   dry). Recommendation: playful but never about the user's answers.

---

## 9. Where this lands in later phases

- Phase 1: shared button/row components; removes the emoji toast icon; adds
  status dot tokens (text + shape).
- Phase 4: Today/topic sheet copy from §5.5–5.6.
- Phase 5: notification title/body system from §5.26.
- Phase 6: journal/decide copy from §5.7–5.8.
- Phase 7: You/Account/Edit profile/Terms/Privacy/Leave Nudge copy from
  §5.9, §5.12–5.22, including the §2 privacy rewrite.
- Phase 8: skeleton strings deleted.
- Phase 9: final sweep against the counts in §6.
