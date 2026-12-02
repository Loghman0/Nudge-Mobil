# Nudge Mobile — 0.9.7 redesign verification

Updated 18 November 2026. This records the complete mobile UI/UX redesign candidate. The 0.9.6 artifact and hash remain historical and unchanged.

## What this build changes

1. **One shared design system.** `src/theme.ts` remains the single token source; `src/components/native-ui.tsx` provides Action, Choice, NavigationRow, Copy, Card, StatusBanner, ProgressIndicator and ActionMenu. Screen families use these primitives instead of local one-off controls.
2. **Every screen family migrated.** Anonymous preview, Today, Decide/Journal, About/Profile, Tools, Account, settings, recent answers, notification settings, drawer and comparison form use the shared controls and semantic states. Business rules, API clients, SecureStore drafts, Google PKCE and notification integrations are preserved.
3. **No production mock substitution.** The development gallery is guarded by `__DEV__` and `EXPO_PUBLIC_NATIVE_TEST_HARNESS=1`. Its synthetic transports are never used by the signed-out or signed-in production paths.
4. **Version candidate.** `package.json` and `app.json` are 0.9.7; Android versionCode is 17. No dependency versions changed.

## Source checks

| Check | Command | Result |
| --- | --- | --- |
| Shared core sync | `npm run check:core` | 10 source hashes verified |
| TypeScript | `npm run typecheck` | passes |
| Native tests | `npm test` | 105 pass, 10 suites, 0 fail |
| Notification client config | `node scripts/check-notification-config.mjs` | passes |
| Generated manifest and launch window | `node scripts/check-push-manifest.mjs` | passes |
| Contrast pairs | included in native tests | normal/secondary/control/success/danger/warning pairs pass in both token themes; runtime remains light-only |

The repository PowerShell build script could not be executed because this machine disables script execution. The execution policy was not changed and no bypass flag was used. Equivalent checks were run directly, followed by Expo prebuild and Gradle:

`./android/gradlew.bat -p android :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64 --no-daemon --max-workers=1`

Gradle reported `BUILD SUCCESSFUL in 11m 2s`.

## Verified universal APK

`Mobil/dist/nudge-preview-0.9.7-universal.apk` is 42,636,842 bytes with SHA-256
`2cc313188df3c0266951c247c3da9e05266b233bb7a62ee017b2b1315028adf5`.

- Package `com.projectnudge.app`, versionName 0.9.7, versionCode 17, minSdk 24, targetSdk 36.
- Native code: `arm64-v8a` and `x86_64`.
- APK Signature Scheme v2 verifies. Preview signer certificate SHA-256 is `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`, unchanged from 0.9.4–0.9.6. This is not a Play upload identity.
- `zipalign -c -P 16 4` passes.
- Embedded Hermes JS bundle is present; Dex and both ABI library sets are present.
- The bundle does not contain the harness environment string or the development gallery deep-link string. Development module strings remain in the bundle but are unreachable in release; sending `com.projectnudge.app://dev/gallery` to the installed release left the normal preview visible.
- The base APK pulled from the fresh emulator has the exact same SHA-256.

Static artifact details are in `docs/evidence/0.9.7-artifact.json`.

## Fresh-install emulator checks — 18 November 2026

Device: isolated AVD `Nudge_097_Redesign`, `emulator-5562`, API 36 x86_64, 1080×1920 at 420dpi. No owner device or account was touched. No Metro or adb reverse forwarding was used (`adb reverse --list` empty).

- First install succeeded with `adb install` on an empty installation.
- Launch showed question 1/6 with no early account action.
- The development gallery deep link was inert.
- Selecting an answer saved and advanced; hardware Back returned to the previous question with the prior answer selected; choosing a different answer corrected it and advanced.
- Skip was exercised on a question that allows it.
- Six answers reached completion whose only action was **Continue with Google**.
- Force-stop and relaunch restored the completion screen.
- Back from completion opened the last question for correction.
- At font scale 2.0 the question remained readable and selectable.
- Landscape 1920×1080 rendered the question without horizontal clipping.
- Narrow 720×1280 at font scale 2.0 required scrolling; after scrolling, an answer was reachable and completed the preview. Font, size and rotation were restored afterward.
- `dumpsys alarm` listed zero `com.projectnudge.app` alarm lines while signed out.

### Notification permission

The first launch attempt was interrupted by an emulator System UI ANR dialog. After choosing Wait, the app rendered but the permission capture was not reliable. On the same isolated emulator, `pm clear com.projectnudge.app` followed by a cold launch displayed the genuine Android dialog **Allow Nudge to send you notifications?**. Tapping **Allow** set `POST_NOTIFICATIONS: granted=true` and opened question 1/6. Force-stop and relaunch did not repeat the prompt. This reset was performed only on the disposable emulator, never on the owner's Redmi.

## Version-bound screenshots

All captures are from the final APK above, under `Mobil/design/evidence/`. Only synthetic signed-out data is shown.

| File | SHA-256 |
| --- | --- |
| `native-0.9.7-launch.png` | `49484912e3d21c5f20e02f9f261041fea1c6a5489af292b00d1ce53ecaa543e7` |
| `native-0.9.7-onboarding.png` | `8cbf16b52e969246e70e9273a1e75ff2f22caa1a2263e24224436c3093f609c8` |
| `native-0.9.7-preview-result.png` | `ee7f2e29f32cd43c4a7e4b79fd367e47e3e7884d1289b43fedb528408d1dd63a` |
| `native-0.9.7-notification-permission.png` | `f97989e6d1097df234ba2a55e3d8d186ca780c22a4a1c06326984bd6db5b4f32` |

Additional release evidence: `native-0.9.7-restored.png`, `native-0.9.7-large-text-question.png`, `native-0.9.7-landscape-question.png`, `native-0.9.7-narrow-question.png`, `native-0.9.7-narrow-scrolled.png`.

Development-gallery evidence for shared controls, comparison form, keyboard-safe sheet, drawer and large text is under the same directory with the `redesign-` prefix. These are gallery checks, not authenticated product acceptance.

## Source package

`Mobil/nudge-full-source-0.9.7.zip` contains 668 entries and is 10,660,861 bytes with SHA-256
`0af4781ac113f6aea7fc6ae1c1613030e5793a82bbe65214a08dc58d3563111c`.
The packaging script verified the per-file inventory, confirmed no known private environment value is present, and included the four version-bound screenshots above plus `dist/latest-preview.json`. Environments, credentials, sessions, `.local`, dependencies, caches, generated Android and binary artifacts are excluded.

## Not verified in this change

- **Authenticated flows are not device-verified.** Today, Journal, About/Profile, Tools, Account, first-save, daily no-auto-advance, comparison saving, memory/circle deletion safeguards and account switching require the owner's Google sign-in. No credentials were requested or read, and no owner-account writes were performed.
- **Notification delivery is not device-verified.** The permission dialog pass is not a scheduled-reminder pass. Signed-in random/fixed reminder scheduling, firing, tap-to-Today routing, reboot persistence and quiet-hours transitions remain open.
- **Physical Redmi acceptance is open.** The Redmi was not connected or modified. No data was cleared on any existing installation.
- **TalkBack, external keyboard, iOS and full WCAG certification are not claimed.** Native accessibility semantics and large-text/reduced-motion gallery checks were exercised; screen-reader focus restoration and announcement quality still need manual assistive-technology testing.
- **No pixel-diff golden conformance is claimed.** Older 0.9.6 screenshots are historical before images, not approved same-state goldens.
- Play Store publication, final signing identity, migrations, deployment and production writes remain unauthorized and were not performed.