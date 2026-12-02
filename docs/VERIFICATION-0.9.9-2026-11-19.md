# Android 0.9.9 verification record — 19 November 2026

Scope: provider-aware reauthentication on top of the 0.9.8 email/password auth. No server configuration, account writes, migrations, publication or signing-identity change was performed. Public email signup delivery and Play remain deferred by the owner (see [HANDOFF-EMAIL-SIGNUP-SMTP.md](HANDOFF-EMAIL-SIGNUP-SMTP.md)).

## What changed

- `src/auth-form.ts`: pure `authProviderOf(user)` returning `google | email | other` from `app_metadata.provider` / `identities`, unit-tested.
- `src/use-native-auth.ts`: exposes `provider` and `reauthenticateWithPassword(password)` (re-signs-in with the session email on the same real Supabase PKCE/SecureStore client; guards concurrent attempts; friendly error mapping).
- `src/AccountTools.tsx`: when a privacy operation returns `reauthenticate`, email/password accounts now get an in-app secure password-confirm form (`TextField` + "Confirm and continue"); Google accounts keep the existing "Sign in with Google again" button. Previously the Google button was shown for every provider.
- `src/AccountScreen.tsx` / `App.tsx`: thread `provider` and `onReauthenticateWithPassword` through to `AccountTools`.
- Version bumped to 0.9.9 / versionCode 19 (gradle, app.json, package.json).

## Source checks

| Check | Result |
| --- | --- |
| TypeScript (`tsc --noEmit`) | pass |
| Native tests | 109 pass / 10 suites (includes new provider-detection test) |
| Shared-core hashes (`check:core`) | 10 verified |
| Notification config (`check-notification-config.mjs`) | pass |
| Push manifest (`check-push-manifest.mjs`) | pass |

## Build and artifact

Incremental Gradle `:app:assembleRelease` (arm64-v8a, x86_64), BUILD SUCCESSFUL in 4m58s. Universal APK `dist/nudge-preview-0.9.9-universal.apk`, 42,656,018 bytes, SHA-256 `c8946648ac4d2d46863030ec9f542e2cbcbae3e857899937b298b077a112870f`. v2 preview signing with the unchanged signer `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c` (v1/v3 false); `zipalign -c -P 16 4` passes. Badging: versionCode 19, versionName 0.9.9, minSdk 24, targetSdk 36, native-code arm64-v8a + x86_64.

Bundle `assets/index.android.bundle` = 2,560,096 bytes. Harness environment string absent; gallery deep-link strings absent; email-auth copy and the new provider-reauth copy ("Confirm your password to continue", "Confirm and continue") present.

A copy was placed in the owner's Downloads folder (`nudge-preview-0.9.9-universal.apk`) with a matching SHA-256.

## Installed-device evidence (emulator)

The disposable API 36 x86_64 emulator (emulator-5562) was relaunched after the prior instance exited. `install -r` succeeded; the pulled installed base APK SHA-256 equals the release hash `c8946648…`; versionName 0.9.9. Signed-out installation schedules zero Nudge alarms (`dumpsys alarm` grep count 0). Cold launch renders the restored completion surface with Continue with Google plus the email form (Sign in / Create account tabs, Email, Password, Show toggle). Screenshot `design/evidence/native-0.9.9-auth.png`, SHA-256 `fc043fe91b28feeac0d10ceba089e24feea15da3ee5792fe4d96b984922d7d9e`.

## Fresh-install walk (disposable emulator)

After `pm clear` on the disposable emulator only, first launch shows Nudge's own opening mark, then the Android notification permission dialog (captured). One run tapped Allow and reached the six-question preview; a separate fresh run tapped Don't allow and completed the six tap-answers to the completion surface with Google + email form. The per-install question plan differed between the two runs (café-snacks vs puzzle-box first question). Signed-out alarms remained zero. Software-rendering System UI ANR dialogs were dismissed with Wait and are emulator instability, not an app defect.

### Version-bound screenshots (SHA-256)

| File | SHA-256 |
| --- | --- |
| native-0.9.9-launch.png | 6db88c6f8d97e20189a1e6104a0642f0a4a46ad55208fa90733cb47de4290b50 |
| native-0.9.9-onboarding.png | 20a7327948f06ba1635d247d97c6ad3c4232ca8d61033debf629fbaf437d79bf |
| native-0.9.9-preview-result.png | 9cc64fa3747f7b848efe361c11ac4ebefa8f605939b890e118c2467908219bea |
| native-0.9.9-notification-permission.png | 49e123f22622d2ac3c8cff7ff0227500294f5081a3035b5961a59ea9f381cb9c |
| native-0.9.9-auth.png | fc043fe91b28feeac0d10ceba089e24feea15da3ee5792fe4d96b984922d7d9e |

## Source package

`nudge-full-source-0.9.9.zip`: 679 entries, 10,803,207 bytes, SHA-256 `ed5e25e15cf21a4719952c16f5d64ee314370d87f4b1b27ba13468bf93c769cc`; private environment values absent, inventory verified.

## Not verified / boundaries

- The email password-confirm reauth branch is unit-tested and wired but NOT device-verified: it requires an authenticated email/password session, which needs owner sign-in (and public delivery needs SMTP, deferred). Google reauth path is unchanged.
- The owner's Redmi (LN9PAIVCNZQGDELR) disconnected before the 0.9.9 install; it currently runs 0.9.8 (hash-verified earlier). 0.9.9 will be installed with `install -r` (never clear) once reconnected. Authenticated acceptance (first save, daily guard, correction, deletion, reminders) remains owner-driven and open.
- Public email signup delivery, native confirmation deep-link return and password reset remain unimplemented/deferred. No account writes, migrations, server-config changes, signing-identity creation or publication were performed. Play is deferred.
- TalkBack, full accessibility matrix and physical-device acceptance remain open.

The 0.9.8 record and artifact stay historical.