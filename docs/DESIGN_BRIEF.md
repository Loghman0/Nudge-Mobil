# PART A — MASTER BRIEF

## Role
You are a senior mobile engineer with a good eye for UI. You are polishing **Nudge**, an Android app (APK) for self-knowledge and decision help: answer light daily questions, then use the answers to compare options. Tabs: **Today** (daily question / "discover yourself"), **Decide**, **Journal**, **You**.

Detect the stack first (Flutter, Jetpack Compose, React Native, or web view) and use its idioms. Work on branch `polish/ui-fixes` and commit after each phase.

## The golden rule: preserve the existing design
**Keep as-is:** color palette (background, white cards, brand blue), the typeface, corner-radius style, card-based layout, the Nudge logo, the 4 tabs and their names, the outline icon style already used on the Account page, the question-card concept (category label, question, option cards with a radio circle), the Decide stepper chips (Options / Priorities / Review), screen order and navigation structure.
**Allowed:** fix bugs, adjust spacing and type sizes to fit, add icons in the existing style, add animations and status dots, shorten or delete copy, change a layout *within* the existing style when the current one is clearly worse (examples are listed per phase).
**Not allowed:** new fonts, new color palette, new icon family, new illustrations, dark theme, re-architecting navigation beyond what a phase states, renaming features.
If a change would make a screen look like a different app, **don't do it. List it under "Suggestions" in the report instead.** Only add new tokens where something is missing (e.g. status colors); otherwise read values from the existing theme.

## Problems found in the current build (from real screenshots)
**Fit / layout**
- Most screens need scrolling to reach basic things: Today's options are cut off by the Skip bar; You (Privacy policy row), Account (Privacy & data row), Edit profile (Occupation, Save), Decide (Setting field), Privacy and Leave Nudge (buttons) are all below the fold.
- A logo-only header uses about 72dp (~10%) of a ~555dp content area on every screen and holds no actions.
- Side margins differ: about 16dp on Today/You/Account, about 24dp on Decide/Journal. Page titles differ in size. A thick default scrollbar shows on Decide and Journal.

**Loading**
- The Today skeleton fills only the top third of the screen and says "Loading your answers…".
- While loading, the active tab pill is empty (icon missing), then the icon pops in. Confetti pieces sit over the bottom nav during load.
- A blank white frame shows before the splash, and the splash sits under a gray overlay.
- Spinners on the Sign in and Google buttons render as tiny clipped marks.

**Components**
- All actions look alike (blue text in an outlined pill). "Back to account" is a full-width button used as a back arrow.
- The "Options" step chip shows a check while both option fields are empty; the option fields have no placeholder.
- Language is a text field showing the raw code `en`; Country is free text.
- The Gentle sounds switch looks wrong (unclear on/off).
- Journal's empty state shows disabled "Previous decisions" / "More decisions" and "0 saved decisions".
- Leave Nudge: "I'm not comfortable with my data being stored" runs to the card edge; checkboxes are tiny next to the row height.
- You page rows have no icons (Account has them), very tall rows, name shown as loose gray text.

**Copy**
- Filler that reads as generated: "Small choices, clearer you.", "Sign in to pick up where you left off.", "Use the email and password you signed up with.", "The short version, in plain language…", "We're sorry to see you go. Before you choose…", "Reasons are stored without your name and only used as totals.", "Loading your answers…", and a description sentence under almost every row.
- **Contradiction:** Privacy says "We do not ask for your name, contacts or location", while Edit profile asks for name and country.

**Notifications** are generic ("your daily question is ready") and don't show the question.
**App icon:** the logo tile sits inside the adaptive icon instead of filling it.

## Original requests (all must be delivered)
1. Icons on the You page.
2. Every screen visible without scrolling; all questions/answers fit the screen.
3. Better questions page: all answers clearly visible, animated selection, interactions, motion.
4. Remove filler text and sentences everywhere (loading screen, Leave Nudge page, etc.); replace or delete.
5. Skeletons for every page that fit the screen and mirror the real layout, not a text description.
6. Status dots on check-ins and wherever else they make sense.
7. Notifications: a funny/interesting line plus the question itself; tapping opens that same question in the discover-yourself (Today) screen, answerable instantly.
8. Improve the toolbar; decide bottom bar vs. top-right menu / side menu.
9. The logo must fully fill the APK icon.

## Decisions already made
- **Navigation:** keep the **bottom bar** (4 equal, frequently used destinations; a side menu would hide them). Refine it, don't replace it. Replace the logo-only header with a **compact top bar**: small Nudge logo mark at left (keep the brand), page-specific icon actions at right. Secondary items (Account, Privacy, Terms, Check-ins, Sign out) stay inside **You**.
- **"Show all questions":** all answer options of the current question visible, and when several are queued, a small progress indicator for them. (If you wanted a browsable list of every question, that's a later feature.)

## Global rules
1. **No-scroll rule.** At default font scale, each primary screen fits with zero scrolling at **360×640, 393×852 and 412×915 dp**. Budget: top bar 56dp, bottom nav 64dp + inset, gutters 20dp, list rows 56–60dp. Exceptions: inherently long lists (Journal entries), forms with the keyboard open, and system font scale above 1.15 (scroll gracefully, never clip). Reduce spacing first, then type size within about 2sp, then cut content. Touch targets stay ≥ 48dp.
2. **Copy rule.** Delete subtitles that restate the title, apologies, reassurance and "plain language" disclaimers. Titles ≤ 4 words, buttons ≤ 3 words. No emoji in UI chrome. Don't write privacy/data claims that the code doesn't back up.
3. **Motion rule.** Animate transform and opacity only. Micro 120–180ms, selection 220ms, enter 240–300ms, screen/tab 280–320ms, exits about 70% of enter. Easing `cubic-bezier(0.2, 0, 0, 1)` for enter; spring for selection. Respect "reduce motion" (use fades). Never block input during an animation.
4. **Tokens.** Read colors, radii and type from the existing theme; don't hard-code new values in screens. Add only: status colors (pending amber, due blue, done green, skipped gray, error red), motion constants, and a single gutter value.
5. **Accessibility.** Text contrast ≥ 4.5:1 (gray category and section labels currently fail; darken them slightly, within the same hue); TalkBack labels on icon-only controls; status never color-only (dot + text or shape).
6. **Don't break behavior.** Auth, saving answers, the decision flow, check-ins and data logic stay unchanged. Real bugs outside UI go in the report.
7. **Proof.** Build and run on an emulator if possible and capture before/after screenshots at the 3 sizes. If you can't run the app, add preview/widget tests and say so.
8. **Report format.** What changed (≤ 8 bullets), files touched, acceptance checklist pass/fail, Suggestions (things you chose not to change), commit hash.
