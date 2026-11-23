# Android 0.9.9 checkpoint - 19 November 2026

The 0.9.9/code19 build adds provider-aware reauthentication: email/password accounts confirm their password in-app when a privacy step requires re-login, while Google accounts keep the Google reconnect button (previously the Google button was shown for every provider). Source checks pass: TypeScript, ten shared-core hashes, 109 native tests, notification configuration and generated push manifest. The universal APK is 42,656,018 bytes with SHA-256 `c8946648ac4d2d46863030ec9f542e2cbcbae3e857899937b298b077a112870f`; v2 preview signing (unchanged signer), ZIP/16KB alignment and bundle hygiene checks pass (harness/gallery strings absent, email + reauth copy present). A relaunched isolated API 36 emulator verified install with a matching installed base hash, zero signed-out alarms and the restored completion surface with Google + email form. A hash-matching copy is in the owner's Downloads folder. See [the dated 0.9.9 verification record](VERIFICATION-0.9.9-2026-11-19.md). The email password-confirm branch is unit-tested but not device-verified (needs an authenticated email session); the Redmi disconnected before the 0.9.9 install and still runs 0.9.8, to be updated with install -r on reconnection. Public email signup delivery, confirmation deep-link return, password reset, authenticated flows, reminder delivery, TalkBack and physical Redmi acceptance are NOT verified; Play and SMTP are deferred by the owner. No owner credentials, account writes, migrations, server-config changes, signing-identity creation or publication were performed. The 0.9.8 record and artifact stay historical.

## Historical Android 0.9.8 checkpoint - 19 November 2026

The 0.9.8/code18 build adds email/password authentication alongside Google on the completion/auth surface, using the existing real Supabase PKCE/SecureStore client. A tested pure validation/error-mapping module (`src/auth-form.ts`), a reusable accessible `TextField` with a secure Show/Hide toggle, and a modular `EmailPasswordForm` (Sign in / Create account tabs, inline validation, first-invalid-field focus, busy states, reduced-motion transitions) are integrated without changing Google login, the anonymous preview, drafts, notifications or API contracts. Sign-up returns a confirmation-required state; no server configuration was changed and public SMTP signup delivery is NOT claimed verified. Source checks pass: TypeScript, ten shared-core hashes, 108 native tests, notification configuration and generated push manifest. The universal APK is 42,652,490 bytes with SHA-256 `2de7a308f1f8f3c0803a90ed36f993f315af9849f7036e2fedf2d61081c4e2d7`; v2 preview signing (unchanged signer), ZIP/16KB alignment and embedded Hermes/Dex/ABI checks pass; the bundle excludes harness/gallery strings and includes the email-auth copy. A fresh isolated API 36 emulator verified first install, notification Allow with no repeat prompt, six-question completion with Google + email form, inline validation, signup confirm field/hint, password toggle, a real invalid sign-in returning the friendly error (no account created), relaunch restore, Back-to-correct, inert development deep link and zero signed-out alarms. The installed base APK matches the exact release hash. See [the dated 0.9.8 verification record](VERIFICATION-0.9.8-2026-11-19.md). Public email signup delivery, native confirmation deep-link return, password reset, provider-aware reauthentication, authenticated flows, reminder delivery, TalkBack and physical Redmi acceptance are NOT verified; no owner credentials, account writes, migrations, server-config changes or publication were performed. The 0.9.7 record and artifact stay historical.

## Historical Android 0.9.7 checkpoint - 18 November 2026

The 0.9.7/code17 build is the complete mobile UI/UX redesign candidate: centralized tokens and shared native primitives across every screen family, with business rules, API clients, SecureStore drafts, Google PKCE and notification integrations preserved. No production path uses synthetic gallery data. Source checks pass: TypeScript, ten shared-core hashes, 105 native tests, notification configuration and generated push manifest. The universal APK is 42,636,842 bytes with SHA-256 `2cc313188df3c0266951c247c3da9e05266b233bb7a62ee017b2b1315028adf5`; v2 preview signing, ZIP/16KB alignment and embedded Hermes/Dex/ABI checks pass. A fresh isolated API 36 emulator verified first install, inert development deep link, six-question Back/Skip/correction, Google-only completion, relaunch restore, notification Allow with no repeat prompt, large text, landscape and narrow scrolling. The installed base APK matches the exact release hash; signed-out installations schedule zero Nudge alarms. See [the dated 0.9.7 verification record](VERIFICATION-0.9.7-2026-11-18.md). Authenticated flows, reminder delivery, TalkBack and physical Redmi acceptance are NOT verified; no owner credentials, account writes, migrations or publication were performed. The 0.9.6 record and artifact stay historical.

## Historical Android 0.9.6 checkpoint - 17 November 2026

The 0.9.6/code16 build adds the owner's requested on-device daily question reminders: random daytime time by default (09:00–20:00, re-rolled daily), optional fixed HH:MM, or off, chosen in the Phone notifications sheet and stored on the device. Reminders are signed-in only, pre-scheduled as 14 days of one-shot local alarms on a private channel, and tap opens Today with the daily question. Server daily enrollment from 0.9.0–0.9.5 is retired by a single epoch bump through the existing registration path; account-bound check-ins stay server/FCM-delivered. No exact-alarm permission was added; Android battery settings can delay delivery and the sheet says so.

Fresh source checks: TypeScript, ten shared-core hashes and 105 native tests pass (eight new reminder-planning tests). The universal APK is 42,628,378 bytes with SHA-256 `ec7b3ae73ebdc431bcced2b7eaf2139a9ec97dfebb4d615107aae30cc31b51c1`; v2 preview signing, ZIP alignment, 109 ELF LOAD segments, embedded Hermes and private-value scans pass. An exact-hash API 36 upgrade preserved its question plan and granted consent and showed Nudge's own opening mark; a separate fresh AVD verified first-launch Allow, no repeat prompt, Google-only completion and a different per-install plan. Both signed-out installations schedule zero alarms. See [the dated 0.9.6 verification record](VERIFICATION-0.9.6-2026-11-17.md). Signed-in reminder scheduling, firing, tap routing and reboot persistence are NOT device-verified: they need the owner's Google sign-in. No new live-account checks were performed. Redmi installation, first-save, daily progression, check-in delivery, Wi-Fi and TalkBack remain open. The 0.9.5 record and artifact stay historical.

## Historical Android 0.9.5 checkpoint - 17 November 2026

The final 0.9.5/code15 build removes the template launch artwork, offers only **Continue with Google** after onboarding, and retains a randomized per-installation question plan. First-save simplification and the daily no-auto-advance guard are implemented in source but still need authenticated device acceptance. Both signed-out notification prompt defects are fixed; the final APK displays the Android permission dialog.

Fresh source checks: TypeScript, ten shared-core hashes and 97 native tests pass. The universal APK is 42,616,226 bytes with SHA-256 `e63d8a19b5760aae0f082edfffee29673881d34ad78152f8b67734694dd25c18`; v2 signing, ZIP alignment, 109 ELF LOAD segments, embedded Hermes and private-value scans pass. An exact-hash API 36 emulator upgrade preserved data, showed Nudge's own opening mark, remembered consent denial across relaunches, and passed Back/Skip, Google-only completion, offline restore and 200% completion text. A separate fresh AVD verified first-launch consent, Allow, no repeat on relaunch and a different per-install question plan. Random/fixed on-device reminders are not implemented in 0.9.5. See [the dated 0.9.5 verification record](VERIFICATION-0.9.5-2026-11-16.md). No new live-account checks were performed. Redmi installation, owner-handled sign-in, first-save simplification, daily progression and notification delivery remain open. The 0.9.4 record and artifact stay historical.


## Historical Android 0.9.4 checkpoint - 16 November 2026

Current preview: [nudge-preview-0.9.4-universal.apk](../dist/nudge-preview-0.9.4-universal.apk), 42,770,610 bytes, SHA-256 `fd814d5464aeb392ad665f09e25095323af7f0a5810b7d051080ce8b675ceb99`, package `com.projectnudge.app`, versionCode 14. Preview-signed; not Play-ready. No 0.9.4 AAB verification or new Gradle build is claimed.

Fresh checks: TypeScript, nine shared-core hashes and all 95 native tests pass; valid v2 preview signature, ZIP alignment and 109 ELF LOAD segment checks pass. Exact installed APK hash matches the API 36 x86_64 emulator. Cold launch without Metro/reverse forwarding, six-question preview with Back/Skip, delayed Google control, local source correction, offline restoration and 200% preview scrolling pass.

See [the dated 0.9.4 verification record](VERIFICATION-0.9.4-2026-11-16.md) for commands, device details, screenshot hashes and limitations. Signed-in ProfilePanel correction, comparison/drawer, actual Google return, physical daily-question delivery, Wi-Fi diagnosis and full accessibility/lifecycle acceptance remain open. No production account, migration, provider or hosting change was made. Play publication is deferred.

## Historical Android 0.8.1 checkpoint — 10 November 2026

The record below is historical and applies only to the hashes it identifies, not to 0.9.4. Its standalone copy remains [VERIFICATION-0.8.1.md](VERIFICATION-0.8.1.md).

Independent native preview, test-signed; not a Play-ready release. Historical exact-build evidence remains versioned in VERIFICATION-0.8.md and earlier files.

## Current artifacts

| Artifact | Bytes | SHA256 |
|---|---:|---|
| mobile/dist/nudge-preview-0.8.1-universal.apk | 41662736 | f8ceca45e190665c6d8ee0cc0fe9c5692dd23d1927b75f845a0ea5944c43cbd3 |
| mobile/dist/nudge-preview-0.8.1-test-signed.aab | 29620475 | 168f7362c0d067eee14e34ddfd8dfc7a91774f3b3986aa207f7d8d3185c2514d |

Package com.projectnudge.app, version0.8.1/code9, min24,target36,compile37, ARM64+x86_64. Embedded Hermes2461736 bytes;18 ARM64 libraries. APK v2 signature and AAB JAR signature verify with the Android Debug test identity. This is not the protected Play upload identity.

The base0.8.1 build passed in10m1s. Subsequent JS fixes were repackaged against that unchanged Android payload;1105 non-JS Android entries match candidate1 byte-for-byte. A final full-source build including every native CMake task also passed in8m46s: its container SHA256 is63eedc8ed5631475a643f9605f091d337098365aaeb0d00a6d901559db2f2a0d, and all1178 decompressed entries plus signer match the device-tested version. Keep the versioned device-tested f8ce… APK as the download; do not silently substitute an unversioned file. Current APK/AAB match across38 native-library/DEX/Hermes entries. Full fresh-build reproduction uses mobile/scripts/build-apk.ps1; do not skip native compilation after dependency/config/native changes.

APK ZIP16KB alignment passed;109 ELF LOAD segments across both64-bit ABIs have at least16KB alignment and congruent offsets. Official Google bundletool1.18.3 passed validate and reports PAGE_ALIGNMENT_16K. Bundletool download matched its official release SHA256. These are static/format checks, not a Play-generated installation or16KB-device proof.

Actual private environment values, sender PEM and two disposable session values were checked absent from decompressed artifacts before fixture cleanup. Public Firebase Android SDK configuration is intentionally packaged. Compiled APK and AAB manifests disable Firebase automatic registration and Analytics collection.

## Source and hosted checks

823 web/backend tests passed in the broad run, plus one separate scheduler SQL contract test.91 native tests, both TypeScript checks and9 shared-source hashes passed. New permission tests cover late account-change results, permanent denial and non-interactive renewal.

Migration00020 applied to awlaxvfnibugdqqqvkac. Hosted role/token-column checks passed. Backend dpl_HeDwdM6m1oqLNWnZWjMdDGhpbMSi serves https://projectnudge.vercel.app. Owner-scoped push/epoch/replay/auth checks passed. Approved Vault/pg_net private five-minute scheduler is active and its real HTTPS call returned200/worker_ok=true. See PUSH-2026-11-10.md.

## Exact installed evidence

Current hash matched both the isolated API36 x86_64 emulator and the owner's physical Redmi15C/API35. Metro was stopped and ADB reverse removed.

Emulator: standalone preview tap/Back correction; actual generic release push receipt; process absence after am kill then correct decision routing; explicit opt-out cleared the server token, with a later reminder producing one in-app check-in and zero native claims. Current final patch closes phone settings before a valid notification opens its decision. Offline status says it cannot confirm instead of claiming off/unconfigured, and retains the off control. Captures native-0.8.1-final-notification-open.png and native-0.8.1-final-offline-status.png. Earlier0.8 captures remain tied to their own hash.

At font_scale2.0 account navigation wraps and settings scroll; Close and final Refresh remain reachable. Scale restored1.0. Temporary emulator Wi-Fi/mobile-data changes were restored1/1. This is bounded rendering evidence, not full TalkBack acceptance.

Physical Redmi: owner completed Google sign-in/password steps, returned to Nudge, and loaded authenticated questions over mobile data. The final APK upgrade retained sign-in. Owner accepted current terms personally and confirmed saving a daily answer. Native input injection is blocked by Redmi security, so the owner performed taps; ADB observation/screenshots stayed inside Nudge. No Google credentials were read.

Owner explicitly enabled physical notifications and disabled quiet hours for testing. The newly registered Google-account device received one generic FCM notification-only test; provider200 and owner-confirmed arrival/tap-opening of Nudge. No test decision/answer was created. This physical check is transport/app-launch evidence; durable reminder/decision routing has emulator evidence, not equivalent physical proof. Quiet hours remain the owner's preference to restore.

## Connectivity limitation

Owner's Wi-Fi produced Chrome ERR_SSL_PROTOCOL_ERROR and native load failure. The same site and app loaded on mobile data. A protected disposable profile request returned200 in about2s from the diagnostic environment. This narrows failure to the Wi-Fi connection path; it does not prove whether DNS/router/ISP is responsible. TLS verification was not weakened and no insecure fallback was added. Follow the Vercel connectivity guide if investigating further.

## Cleanup and remaining gates

Marked disposable emulator account deleted and absence verified; private fixture session files removed, isolated Nudge app data cleared, no reverse forwarding left. The physical owner's account/answers remain intact. Sanitized portable evidence is under docs/evidence; private logs/credentials stay in .local and are excluded from source packages.

Public AI stays unavailable. A bounded local NVIDIA development run passed5/6 pipeline checks, with one explicit game-setting case requiring review; cleanup verified. This is not semantic-quality/public-AI acceptance.

Open: physical process-death/account switching/revocation and durable-reminder routing/quiet transitions, TalkBack/RTL/largest-font/long-session/performance coverage, real AI quality/public configuration, supported fixes/review for five moderate tooling audit findings (no high/critical in that audit), final package/upload identity/AAB track installation, and accurate operator/privacy/retention/Data safety/store details. Public email signup remains deliberately deferred. No Play upload or publication was performed.
