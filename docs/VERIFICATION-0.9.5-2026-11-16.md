# Nudge Mobile — 0.9.5 preview verification

Updated 17 November 2026. Supersedes the 0.9.4 record for the changes listed
here. The 0.9.4 artifact and its hash remain historical and unchanged.

## What this build changes

1. **The placeholder screen at launch is gone.** The native launch window
   previously drew `splashscreen_logo.png`, the React Native template image of a
   grid with concentric circles. It now shows only the Nudge background colour
   and hands over to the app's own opening motion. The template drawable and
   the unused `ic_launcher_background.xml` were removed.
2. **The last onboarding screen has one action.** After the six questions the
   app shows a short completion message and a single *Continue with Google*
   button. Reflection cards, review/change-answer controls and *Start again*
   are absent from that screen.
3. **The six questions are chosen per installation.** Each device keeps its own
   set of six from a pool of twelve published preview questions (two editions of
   each topic), in its own order with its own option order. The set is stored on
   the device and never changes between launches.
4. **The first-save screen is simplified in source.** The normal in-progress
   save no longer shows a permanent *Saving your answers* card or *Reload
   latest answers*. A failed save keeps the device answers and offers explicit
   recovery. The real Google sign-in and save path still need device acceptance.
5. **Daily auto-progression is guarded in source.** The initial-question effect
   no longer requests another question when the current question is already
   answered. Explicit *One more question* remains intentional; live behavior
   still needs an authenticated device pass.
6. **The notification permission prompt is restored.** Android 13+ already
   declared `POST_NOTIFICATIONS` in 0.9.4, but the app never asked. Two defects
   caused this. Expo reports a never-asked Android 13+ notification permission
   as `denied` with `canAskAgain: true`, while the app only asked on
   `undetermined`. The signed-out prompt marker also used an empty SecureStore
   key, which Expo rejects. The app now asks once per installation (and once
   per account) whenever the permission is not granted and Android still
   allows asking. Signed-out users get only the OS prompt, with no FCM token or
   device registration. Signed-in registration still requires server
   configuration, OS permission and a valid account-bound token.

## Source checks (this machine, this source tree)

| Check | Command | Result |
| --- | --- | --- |
| Shared core sync | `node Mobil/scripts/sync-core.mjs --check` | 10 source hashes verified |
| TypeScript | `npx tsc --noEmit` in `Mobil/` | passes |
| Native tests | `node --import ./tests/register.mjs --test tests/*.test.ts` | 97 pass, 0 fail |
| Notification client config | `node Mobil/scripts/check-notification-config.mjs` | passes |
| Generated manifest and launch window | `node Mobil/scripts/check-push-manifest.mjs` | passes |

The shared core now carries one more generated file,
`Mobil/src/core/onboarding.json`, copied from
`Web/data/discovery-onboarding.json`. The web app is unchanged: it still uses
`discovery-preview.json` and `discovery-history.json` exactly as before.

## Verified universal APK

`Mobil/dist/nudge-preview-0.9.5-universal.apk` is 42,616,226 bytes with SHA-256
`e63d8a19b5760aae0f082edfffee29673881d34ad78152f8b67734694dd25c18`.
This is the final build, after both permission fixes and removal of diagnostic
logging. Earlier 0.9.5 hashes `5d869c24…` and `938968be…` are superseded;
the diagnostic x86_64 APK is not the handoff artifact.
It identifies package `com.projectnudge.app`, version 0.9.5/code15, target 36,
ARM64 and x86_64. The v2 signer matches 0.9.4. ZIP alignment, 109 ELF LOAD
segments, embedded Hermes, required native libraries and private-value scans
pass. This is preview signing, not a Play upload identity.

## Exact final-binary emulator checks — 17 November 2026

`Nudge_095_Acceptance`, API 36 x86_64, was upgraded with `adb install -r`.
Pulling its installed base APK produced the exact final SHA-256 above. Its
first-install timestamp remained 16 November, and its question/option plan
was preserved. No Metro or reverse port forwarding was used.

- Android displayed **Allow Nudge to send you notifications?** while signed out.
- **Don't allow** left permission denied; cold and offline relaunches did not
  repeat the prompt.
- A selected answer advanced to question two; Back restored question one with
  that answer selected. Six explicit Skip taps reached completion, whose only
  action was **Continue with Google**. No account button appeared in questions.
- Offline cold relaunch restored completion. At font scale 2.0, its text
  reflowed and the Google button remained fully visible. Font scale and
  connectivity were restored afterward.
- A cold relaunch returned `Status: ok`, 1,218 ms Android activity-start time;
  the capture shows Nudge's own opening mark, not the template grid. This is
  not physical-device performance or time-to-interactive evidence.
- No fatal exception appeared in the inspected final app-process log.

The emulator's Android System UI briefly reported an ANR during its initial
cold boot; choosing Wait recovered it. This was not a Nudge crash and that
frame is excluded from release screenshots. This upgraded emulator alone is
not first-install evidence.

A second, genuinely fresh `Nudge_095_Final` AVD (API 36 x86_64) had no Nudge
package before installation. The final APK displayed the OS notification
prompt on its first launch; **Allow** changed `POST_NOTIFICATIONS` to
`granted=true`. A cold relaunch retained permission without another dialog.
Its first question was the café/snack question rather than the other
installation's free-day question, confirming visible per-install variation.
Its pulled installed APK also matched the exact final hash. Neither emulator
used an authenticated account, and no device or owner app data was cleared.

No new live-account, provider, migration, deployment or production write checks
were performed for this checkpoint.

## Version-bound screenshots

All four captures below are from the final APK identified above, on 17 November
2026, under `Mobil/design/evidence/`. Only synthetic signed-out data is shown.

| File | SHA-256 |
| --- | --- |
| `native-0.9.5-launch.png` | `5e89f885191aadbf48aa1537706ae1ea1cad46a26ba55f25195e5fa5e57d3d57` |
| `native-0.9.5-onboarding.png` | `f7994cee1d398fdb4e6fccb64c34af997d5e6b3dfb994d76fc97645204e0a33e` |
| `native-0.9.5-preview-result.png` | `6ccf4c141f806b57bf3f5e736e50702219f3f1a1fb4ed1c487cf056914fff0d7` |
| `native-0.9.5-notification-permission.png` | `ac769109c87185d1a52452310bb96bbd600ba62a6dd3f5165e0eecdbe9a69d90` |

The source packaging script includes these captures and a per-file SHA-256
inventory; private device logs, environments and credentials are excluded.

## Not verified in this change

- The Redmi disconnected before 0.9.5 installation. Physical launch and all
  signed-in behavior remain open.
- Fresh-install OS consent is verified, but token registration and actual
  notification delivery are not. On-device random/fixed daily scheduling is
  proposed for 0.9.6 and is not implemented in this APK.
- Actual Google sign-in, first-save behavior, daily no-auto-advance, daily and
  check-in delivery/routing, the Wi-Fi issue and TalkBack remain open.
- Play Store publication stays deferred and unauthorized.
