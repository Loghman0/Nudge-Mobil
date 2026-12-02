# Handoff — public email signup (SMTP sender + delivery verification)

Status: **DEFERRED by owner (19 November 2026).** The owner has no domain and no Nudge mailbox yet, so custom SMTP configuration and public signup delivery verification are postponed. The client-side email/password auth is already built and device-rendered in 0.9.8; only the *server sender + real inbox delivery* remain. Do not advertise public email signup as available until the steps below are completed and a real receipt is observed.

Related: [PLAY-STORE-READINESS.md](PLAY-STORE-READINESS.md) (email gate), [VERIFICATION-0.9.8-2026-11-19.md](VERIFICATION-0.9.8-2026-11-19.md), [PARITY.md](PARITY.md) (email row).

## What already exists (do not rebuild)

- `Mobil/src/auth-form.ts` — pure validation + friendly provider-error mapping (unit-tested).
- `Mobil/src/components/TextField.tsx` — reusable accessible input with secure Show/Hide toggle.
- `Mobil/src/components/EmailPasswordForm.tsx` — Sign in / Create account tabs, inline validation, first-invalid-field focus, busy states, confirmation-required notice.
- `Mobil/src/use-native-auth.ts` — `signInWithPassword` / `signUpWithPassword` on the single real Supabase PKCE/SecureStore client. `signUp` returns `{needsConfirmation:!data.session}`.
- `Mobil/App.tsx` — Google button + EmailPasswordForm on the completion surface; guards require all six preview answers before any account action.
- 0.9.8 APK `dist/nudge-preview-0.9.8-universal.apk`, SHA-256 `2de7a308f1f8f3c0803a90ed36f993f315af9849f7036e2fedf2d61081c4e2d7`, installed hash-matched on emulator and Redmi.

## Key architecture fact

The **phone app calls Supabase directly** (`client.auth.signUp`). Therefore public signup on the phone is controlled by **Supabase Auth email-provider settings + a custom SMTP sender**, NOT by the web flag. The web flag `NEXT_PUBLIC_EMAIL_SIGNUP_ENABLED=false` (in `Web/src/app/auth/actions.ts`, set via Vercel env) gates only the **website** signup form. Flipping the web flag requires a Vercel env change + redeploy and is a separate decision.

Supabase's built-in email service is rate-limited (~3/hour) and test-only; reliable public delivery needs custom SMTP (which raises the limit to ~30/hour, adjustable).

## Owner prerequisites (why deferred)

- A domain you own (for a branded sender like `nudge@yourdomain.com`), OR a Gmail account for the quick preset.
- An SMTP provider account (Resend / Postmark / SendGrid / Mailgun / SES, or Gmail SMTP).
- Credentials are entered by the owner in the Supabase dashboard. **Never ask for or accept SMTP passwords/API keys in chat, screenshots, handoffs or ZIPs.**

## Step-by-step to resume

1. Owner picks a provider and creates an account.
2. Supabase dashboard → project `awlaxvfnibugdqqqvkac` → **Authentication → Emails → SMTP Settings** → enable **Custom SMTP**.
3. Fill sender fields (see presets). Save.
4. **Authentication → Providers → Email**: Email enabled, **"Confirm email" ON** (matches the app's confirmation-required flow).
5. **Authentication → URL Configuration**: Site URL `https://projectnudge.vercel.app`; add Redirect URLs `https://projectnudge.vercel.app/auth/callback` and `com.projectnudge.app://auth/callback`.
6. Run the controlled disposable test (below).
7. Only then mark public signup delivery verified and update PARITY/VERIFICATION/latest-preview.

### Preset A — Gmail (free, no domain; quickest)

- Sender email address: owner's full Gmail address
- Sender name: `Nudge`
- Host: `smtp.gmail.com`
- Port: `465`
- Username: owner's full Gmail address
- Password: a **Gmail App Password** (Google Account → Security → 2-Step Verification ON → App passwords → generate for Mail). NOT the normal Gmail password.
- Caveat: "From" is the personal Gmail; fine for verification, swap to a branded sender before public launch.

### Preset B — Resend (branded sender; requires an owned, verified domain)

- Sender email address: `nudge@yourdomain.com` (domain verified in Resend)
- Sender name: `Nudge`
- Host: `smtp.resend.com`
- Port: `465`
- Username: the literal word `resend`
- Password: the Resend **API key** (starts `re_`).
- Without a domain, `onboarding@resend.dev` only delivers to the owner's own Resend inbox (self-test only).

## Controlled disposable delivery test (after SMTP is live)

1. Owner creates a **marked disposable email account they control** (fresh inbox). Never the owner's real account.
2. In the app: Create account with that email + a password the owner chooses (never shared).
3. Owner receives the confirmation email and taps the link **personally**. Agent never reads the inbox or the password.
4. Owner signs in; agent observes on-device that a session is established (adb observation only, no credential reading).
5. **Delete the disposable account** through the app/web deletion path and **confirm its absence** server-side.
6. Record bounded evidence: provider, sender, receipt confirmation (owner-confirmed), session established, account deleted. Do not claim full public-launch readiness from one test.

## Security rules (still in force)

- Owner enters all credentials/codes personally; never in chat or automation.
- Marked disposable accounts only for write tests; delete + confirm absence afterward.
- Never mutate/delete the owner's real account or decision history.
- No secrets in chat, screenshots, handoffs, ZIPs. Keep private server credentials out of the client.
- Never weaken TLS or change the API origin.

## Definition of done for this handoff

Custom SMTP configured; confirm-email ON; redirect URLs include the native scheme; one disposable signup→confirm→sign-in observed with a real inbox receipt; disposable account deleted and absence confirmed; PARITY email row + VERIFICATION + latest-preview updated to reflect verified delivery. Until then, public email signup remains **gated/unverified**.