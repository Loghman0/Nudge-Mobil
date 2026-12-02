# Nudge Mobile — 0.9.8 email/password authentication verification

Updated 19 November 2026. This records the email/password authentication upgrade on top of the 0.9.7 redesign. The 0.9.7 artifact and hash remain historical and unchanged.

## What this build changes

1. **Email/password alongside Google.** The completion/auth surface now offers a reusable email/password form beneath the existing **Continue with Google** button. Sign-in calls the real Supabase `signInWithPassword`; sign-up calls the real `signUp` on the same PKCE/SecureStore client and returns a *confirmation required* state rather than pretending to be signed in. Google login, the anonymous six-question preview, SecureStore drafts, notification integrations and all API contracts are preserved.
2. **Reusable, tested form primitives.** `src/auth-form.ts` holds pure validation and provider-error mapping (unit-tested). `src/components/TextField.tsx` is an accessible input with a secure Show/Hide toggle, focus/error border states and autofill hints. `src/components/EmailPasswordForm.tsx` composes Sign in / Create account tabs, inline validation, first-invalid-field focus, busy/disabled states and reduced-motion-aware transitions.
3. **No server configuration change.** Web production still disables public email signup pending custom SMTP (`NEXT_PUBLIC_EMAIL_SIGNUP_ENABLED=false`). The native client does not bypass that gate: unrestricted public signup and inbox delivery are **not** claimed verified. Existing email login/recovery semantics are unchanged. No migration, account or server setting was altered.
4. **Version candidate.** `package.json` and `app.json` are 0.9.8; Android versionCode is 18. No dependency versions changed.

## Source checks

| Check | Command | Result |
| --- | --- | --- |
| Shared core sync | `npm run check:core` | 10 source hashes verified |
| TypeScript | `npm run typecheck` | passes |
| Native tests | `npm test` | 108 pass, 10 suites, 0 fail |
| Notification client config | `node scripts/check-notification-config.mjs` | passes |
| Generated manifest and launch window | `node scripts/check-push-manifest.mjs` | passes |
| Contrast pairs | included in native tests | normal/secondary/control/success/danger/warning pairs pass in both token themes; runtime remains light-only |

The repository PowerShell build script could not be executed because this machine disables script execution. The execution policy was not changed and no bypass flag was used. The first two Gradle attempts failed on a Windows 260-character native header path inside the long `Web/.local/gradle-home`. Without any destructive move, the build was rerun against the existing short default Gradle home `C:/Users/User/.gradle` (wrapper distribution copied in, generated `.cxx` cache cleared):

`./android/gradlew.bat -p android :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64 --no-daemon --max-workers=1`

Gradle reported `BUILD SUCCESSFUL in 13m 55s`.

## Verified universal APK

`Mobil/dist/nudge-preview-0.9.8-universal.apk` is 42,652,490 bytes with SHA-256
`2de7a308f1f8f3c0803a90ed36f993f315af9849f7036e2fedf2d61081c4e2d7`.

- Package `com.projectnudge.app`, versionName 0.9.8, versionCode 18, minSdk 24, targetSdk 36.
- Native code: `arm64-v8a` and `x86_64`.
- APK Signature Scheme v2 verifies. Preview signer certificate SHA-256 is `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`, unchanged from 0.9.4–0.9.7. This is not a Play upload identity.
- `zipalign -c -P 16 4` passes.
- Embedded Hermes JS bundle is present (2,556,568 bytes). The bundle does not contain the harness environment string or the development gallery deep-link string; email-auth copy (`or use email`, `Create account`, `Passwords do not match`, `Email or password is incorrect`) is present. Development module strings remain in the bundle but are unreachable in release; sending `com.projectnudge.app://dev/gallery` to the installed release left the completion screen visible.
- The base APK pulled from the emulator has the exact same SHA-256.

Static artifact details are in `docs/evidence/0.9.8-artifact.json`.

## Fresh-install emulator checks — 19 November 2026

Device: isolated AVD `Nudge_097_Redesign`, `emulator-5562`, API 36 x86_64, 1080×1920 at 420dpi. No owner device or account was touched. No Metro or adb reverse forwarding was used (`adb reverse --list` empty).

- First install succeeded with `adb install` on an empty installation (`pm clear` was used only on this disposable emulator).
- Cold launch displayed the genuine Android dialog **Allow Nudge to send you notifications?**. Tapping **Allow** set `POST_NOTIFICATIONS: granted=true` and opened question 1/6 with no early account action.
- Six answers reached completion whose actions are **Continue with Google** and the email/password form (Sign in / Create account tabs, Email and Password fields, secure Show toggle).
- Empty-field submit showed inline errors **Enter your email address.** and **Enter your password.**; an invalid email showed **Enter a valid email address.**
- Create account mode rendered the Confirm password field, the **At least 8 characters.** hint and the confirmation-link explanation.
- The password Show/Hide toggle changed state and accessible label correctly (verified with the keyboard closed; earlier apparent failures were automation coordinate drift while the IME resized the window, not an app defect).
- A real invalid sign-in with `nudge-ui-check@example.com` and a wrong password returned **Email or password is incorrect. Try again.** from the live Supabase client. No account was created and no owner credential was used.
- Force-stop and relaunch restored the completion screen and did not repeat the permission prompt. Back from completion opened the last question for correction.
- `dumpsys alarm` listed zero `com.projectnudge.app` alarm lines while signed out.

### Emulator instability noted

The software-rendered emulator produced intermittent System UI ANR dialogs; choosing **Wait** recovered the app. One system restart dropped the in-progress draft back to question 1 (the per-install question plan was retained); re-answering reached completion again. This is disposable-emulator instability, not an app defect, and no owner data was involved. Confirm-password mismatch was not reliably reproducible through IME-shifted automation taps; that rule is covered by the unit tests and the development gallery, not claimed as device-verified here.

## Version-bound screenshots

All captures are from the final APK above, under `Mobil/design/evidence/`. Only synthetic signed-out data and a fake `example.com` address are shown; no password plaintext is captured.

| File | SHA-256 |
| --- | --- |
| `native-0.9.8-launch.png` | `5207c0297c0dc1af3748854138746beb4939e22cd65c6a958020915c12a41cee` |
| `native-0.9.8-onboarding.png` | `f42247fc18f2ad9ec16723fb38acd56f2859e21608920103436daf772c796160` |
| `native-0.9.8-preview-result.png` | `334f0bb20c649d622f13581c922428ddca2c8681204805449872e5e243b91a06` |
| `native-0.9.8-notification-permission.png` | `d107979693a0bc13ada58642480c888efb9361df8c8a8f67e0404dd4dd4dedca` |

Additional auth evidence: `native-0.9.8-auth-validation.png`, `native-0.9.8-auth-signup.png`, `native-0.9.8-auth-error.png`, `native-0.9.8-auth-mismatch.png`, `native-0.9.8-restored.png`.

## Source package

`Mobil/nudge-full-source-0.9.8.zip` contains 676 entries and is 10,876,867 bytes with SHA-256
`e87e9629a17a8be4e593274be24369d56227860414cdd932b2d165b2050abd3f`.
The packaging script verified the per-file inventory, confirmed no known private environment value is present, and included the four version-bound screenshots above plus `dist/latest-preview.json`. Environments, credentials, sessions, `.local`, dependencies, caches, generated Android and binary artifacts are excluded.

## Not verified in this change

- **Public email signup delivery is not verified.** The native sign-up UI and confirmation-required state are implemented, but unrestricted public signup requires owner-approved custom SMTP/sender configuration and a controlled-inbox delivery test. No server config was changed and no real account was created.
- **Native email confirmation deep-link return and password reset are not implemented.** Confirmation currently completes on the web callback; the user returns to the app to sign in. Provider-aware reauthentication (email users) and account linking remain open.
- **Authenticated flows are not device-verified.** Today, Journal, About/Profile, Tools, Account, first-save, daily no-auto-advance, comparison saving, deletion safeguards and account switching require the owner's sign-in. No owner-account writes were performed.
- **Notification delivery is not device-verified.** The permission dialog pass is not a scheduled-reminder pass. Signed-in random/fixed reminder scheduling, firing, tap-to-Today routing, reboot persistence and quiet-hours transitions remain open.
- **Physical Redmi acceptance is open.** The Redmi was not connected or modified. No data was cleared on any existing installation.
- **TalkBack, external keyboard, iOS and full WCAG certification are not claimed.** Native accessibility semantics and large-text/reduced-motion gallery checks were exercised; screen-reader focus restoration and announcement quality still need manual assistive-technology testing.
- Play Store publication, final signing identity, migrations, deployment and production writes remain unauthorized and were not performed.