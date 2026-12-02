# Nudge Mobile — 0.9.6 preview verification

Updated 17 November 2026. Supersedes the 0.9.5 record for the changes listed
here. The 0.9.5 artifact and its hash remain historical and unchanged.

## What this build changes

1. **Daily question reminders are scheduled on the phone.** The owner asked for
   habit-app style reminders at random daytime times or a fixed time. The
   *Phone notifications* sheet now has a *Daily question reminder* section with
   three modes: **Random daytime time** (default; a different time each day
   between 09:00 and 20:00), **Fixed time** (one HH:MM every day, validated as
   24-hour input) and **Off**. The choice is stored on the device in
   SecureStore (`nudge.daily.reminder.v1`) and survives relaunch and upgrade.
2. **Reminders are signed-in only.** Signed-out installations schedule nothing:
   there is no daily content to remind about, so nagging would be a dark
   pattern. Sign-out and account switch cancel every scheduled reminder;
   *Turn off phone notifications* additionally persists mode `off` so a later
   foreground cannot silently re-schedule.
3. **Scheduling uses one-shot local alarms, not a new permission.** Each apply
   pre-schedules a 14-day horizon of `DATE` triggers on a private
   `daily_questions` channel (high importance, private lockscreen visibility).
   Random mode re-rolls each day's minute inside the window. No
   `SCHEDULE_EXACT_ALARM`/`USE_EXACT_ALARM` was added: delivery is best-effort
   and Android battery settings can delay it; the sheet says so plainly.
   expo-notifications persists scheduled requests and restores them on
   `BOOT_COMPLETED` and `MY_PACKAGE_REPLACED` (verified by reading
   `ExpoSchedulingDelegate.kt` and `NotificationsService.kt` in the installed
   library). That is source-level evidence, not a device reboot test.
4. **Tapping a reminder opens Today with the daily question.** Local reminder
   notifications carry `kind: 'daily_reminder'`; the tap routes to the Today
   tab and reserves the normal daily question. No server round-trip is needed
   for the reminder itself.
5. **Server daily enrollment is retired without a backend change.** The native
   client no longer calls the daily-enrollment route. Migration 00021 only
   claims a daily send when `daily_question_epoch = device_epoch`, and the
   existing device-registration upsert (00020) never touches
   `daily_question_epoch`. One epoch bump through the normal registration path
   therefore invalidates any 0.9.0–0.9.5 server daily enrollment for this
   installation; a one-time SecureStore marker
   (`nudge.daily.server-retired.v1`) keeps it to a single bump. Account-bound
   check-ins remain server/FCM-delivered and unchanged, as does the quiet-hours
   sheet for those check-ins.
6. **Eight new unit tests** cover settings parsing (defaults and rejects),
   reminder identifier shape, generic notification content, off = no slots,
   fixed-mode past-skip/14-slot horizon/midnight boundary, month rollover,
   random-window bounds/uniqueness/order and DST normalization
   (`America/New_York` spring-forward).

## Source checks (this machine, this source tree)

| Check | Command | Result |
| --- | --- | --- |
| Shared core sync | `node scripts/sync-core.mjs --check` | 10 source hashes verified |
| TypeScript | `npx tsc --noEmit` in `Mobil/` | passes |
| Native tests | `node --import ./tests/register.mjs --test tests/*.test.ts` | 105 pass, 0 fail |
| Notification client config | `node scripts/check-notification-config.mjs` | passes |
| Generated manifest and launch window | `node scripts/check-push-manifest.mjs` (inside build) | passes |

Build: `powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-apk.ps1
-Architecture universal` (13 m 8 s; the plain `-File` invocation is blocked by
this machine's PowerShell execution policy). Artifact checks:
`powershell -NoProfile -ExecutionPolicy Bypass -File scripts/verify-apk.ps1
-Artifact dist/nudge-preview-0.9.6-universal.apk -Report docs/evidence/0.9.6-artifact.json`.

## Verified universal APK

`Mobil/dist/nudge-preview-0.9.6-universal.apk` is 42,628,378 bytes with SHA-256
`ec7b3ae73ebdc431bcced2b7eaf2139a9ec97dfebb4d615107aae30cc31b51c1`.
It identifies package `com.projectnudge.app`, version 0.9.6/code16, minSdk 24,
target 36, ARM64 and x86_64. The v2 preview signer certificate SHA-256 is
`fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c`, unchanged
from 0.9.4/0.9.5. ZIP alignment, 109 ELF LOAD segments at 16 KB, 18 ARM64 native
libraries, embedded Hermes (2,532,456 bytes) and private-configuration /
private-environment / fixture-value scans all pass
(`docs/evidence/0.9.6-artifact.json`). This is preview signing, not a Play
upload identity.

## Exact final-binary emulator checks — 17 November 2026

Both emulators are API 36 x86_64, signed out, with no Metro or reverse port
forwarding. No owner device or account data was touched and no app data was
cleared on any existing installation.

**Upgrade — `Nudge_095_Final` (emulator-5558).** Created 17 November 13:09:14
with 0.9.5 (café question plan, notification consent granted). Upgraded with
`adb install -r` at 14:02:27 to versionCode 16; `firstInstallTime` unchanged.
The question plan and `POST_NOTIFICATIONS: granted=true` survived the upgrade.
Pulling its installed base APK produced the exact final SHA-256 above. A cold
launch capture at ~1.7 s shows Nudge's own opening mark (two cards and the
wordmark), not the template grid; the plain background precedes it and the app
UI follows. `dumpsys alarm` lists zero `com.projectnudge.app` alarms while
signed out, confirming reminders do not schedule without an account.

**Fresh install — `Nudge_096_Fresh` (emulator-5560).** A new AVD (config cloned
from `Nudge_095_Final`, empty userdata) with no Nudge package before
installation at 14:04:46. First launch displayed **Allow Nudge to send you
notifications?** over question 1/6; **Allow** set
`POST_NOTIFICATIONS: granted=true`. Its first question was "A busy day gives
you 20 minutes back. What sounds best?" — different from the upgraded
installation's café plan, confirming per-install variation persists in 0.9.6.
Six explicit choice taps reached completion whose only action was **Continue
with Google**. Force-stop and relaunch showed no repeat consent dialog and
restored the completion screen. `dumpsys alarm` again lists zero Nudge alarms
while signed out. Its pulled installed base APK also matched the exact final
hash.

## Version-bound screenshots

All four captures below are from the final APK identified above, on 17 November
2026, under `Mobil/design/evidence/`. Only synthetic signed-out data is shown.
The launch frame is from the upgraded emulator; the other three are from the
fresh installation.

| File | SHA-256 |
| --- | --- |
| `native-0.9.6-launch.png` | `9992067b797c9e6455ced09b64145c2a3ab9f26bb0d89144c5ea2c30f45c538d` |
| `native-0.9.6-onboarding.png` | `c155b795aa7d2afa765560872facc9a1aa747312238afc150b9ee959efd8c7f7` |
| `native-0.9.6-preview-result.png` | `c12f867bb48a365ea8af6874039639c364689c58574767a5f21171055fd41e44` |
| `native-0.9.6-notification-permission.png` | `ac6701c91b85dee1b8029db693b9ee8362db1561ff0a7f3903200f7691c94e91` |

The source packaging script includes these captures and a per-file SHA-256
inventory; private device logs, environments and credentials are excluded.

## Not verified in this change

- **Signed-in reminder behavior on a device is not verified.** Scheduling while
  signed in, an actual reminder firing, tap-to-Today routing, reboot/upgrade
  alarm persistence and timezone-change handling all require an authenticated
  session. The owner performs Google sign-in personally; the Redmi is
  disconnected and there is no disposable-account native sign-in path. Unit
  tests and library source reading are not device delivery evidence.
- The one-time server-daily epoch retirement is implemented and reasoned from
  migrations 00020/00021, but was not exercised against the live backend in
  this checkpoint. No live-account, provider, migration, deployment or
  production write checks were performed.
- Battery-optimization delay is documented, not measured. A permission dialog
  pass is not a scheduled-reminder pass.
- Actual Google sign-in, first-save behavior, daily no-auto-advance, check-in
  delivery/routing, the Wi-Fi issue and TalkBack remain open from 0.9.5.
- Play Store publication stays deferred and unauthorized.