# Android 0.9.4 verification — 16 November 2026

Independent native preview, Android Debug test-signed; not a finished mobile acceptance or Play-ready release. This record verifies the existing APK, not a new APK build. Earlier device evidence remains bound to its own version/hash.

## Exact artifact

| Field | Verified value |
| --- | --- |
| APK | `Mobil/dist/nudge-preview-0.9.4-universal.apk` |
| Bytes | 42,770,610 |
| SHA-256 | `fd814d5464aeb392ad665f09e25095323af7f0a5810b7d051080ce8b675ceb99` |
| Package / version | `com.projectnudge.app` / 0.9.4 / versionCode 14 |
| Minimum / target / compile SDK | 24 / 36 / 37 |
| ABIs | ARM64 + x86_64 |
| Embedded Hermes bytecode | 2,507,668 bytes |
| ARM64 libraries | 18; required RN/Expo libraries present for both ABIs |
| APK signature | v2 valid; Android Debug preview signer, RSA 2048 |
| Signer certificate SHA-256 | `fac61745dc0903786fb9ede62a962b399f7348f0bb6f899b8332667591033b9c` |
| ZIP / ELF checks | `zipalign -c -P 16 4` passed; all 109 checked ELF LOAD segments meet 16 KB alignment/congruence |

Static 16 KB checks are not a 16 KB-runtime or Play-generated-installation result. No 0.9.4 AAB was produced or verified. Installed package flags exclude DEBUGGABLE and ALLOW_BACKUP; native libraries are not extracted.

`docs/evidence/0.9.4-artifact.json` records decompressed bundle/native checks and absence of known private environment values, sender private key and forbidden private filenames. Zero fixture session values were available to check; this does not mean old fixture values were tested. Public Firebase/Supabase client configuration is intentionally allowed. The report's `deviceRuntimeVerified:false` describes that static check; installed evidence is recorded separately below.

## Source checks and checkout repair

Source metadata agrees at 0.9.4/code14. The checkout now has sibling `Mobil/` and `Web/` projects. The core sync, public-config, APK verification and build scripts still referenced the former root layout and failed with ENOENT. Their paths now use the actual sibling Web tree; generated core files and runtime feature source were not changed.

Commands run from `Mobil/`:

```powershell
npm run check:core
npm run typecheck
npm test
node scripts/configure-public.mjs
```

Results: nine canonical source hashes pass; TypeScript passes; 95 native tests pass, zero failures/skips. Public endpoint generation preserves the exact previous file hash `c2803dfcf63dff474e65942e996adf674782bc6b7df60bd4cf6d5c0fe059ec1b`. No API origin or client credentials changed. The test command used Node v24.14.0 as resolved in this shell; the session's advertised Node version was not used as evidence.

Artifact commands run from the workspace root:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File Mobil/scripts/verify-apk.ps1 -Artifact Mobil/dist/nudge-preview-0.9.4-universal.apk -Report Mobil/docs/evidence/0.9.4-artifact.json
Web/.local/android-sdk/build-tools/37.0.0/apksigner.bat verify --verbose --print-certs Mobil/dist/nudge-preview-0.9.4-universal.apk
Web/.local/android-sdk/build-tools/37.0.0/zipalign.exe -c -P 16 4 Mobil/dist/nudge-preview-0.9.4-universal.apk
Web/.local/android-sdk/build-tools/37.0.0/aapt2.exe dump badging Mobil/dist/nudge-preview-0.9.4-universal.apk
```

No fresh Gradle build, web/backend suite, database write, hosted deployment, migration, provider AI evaluation or production configuration change was performed in this verification.

## Exact installed emulator evidence

A fresh project-scoped `Nudge_094` AVD uses the already installed Google APIs API 36 x86_64 image. Emulator 37.2.13.0, generic Pixel 6 profile, 1080×2400, 420 dpi, 3072 MB launch RAM, SwiftShader, headless. No physical device was attached. The previous AVD contains obsolete paths and was not reset or overwritten; the new AVD image path was corrected after the AVD manager reported a missing device catalog.

`adb install` succeeded. `adb shell pm path com.projectnudge.app` located the installed base APK; `adb pull` followed by `sha256sum` gave the exact artifact hash above. `dumpsys package` confirmed code14/name0.9.4, x86_64 and non-debuggable flags. `adb reverse --list` was empty. Metro was not started or forwarded.

`adb shell am start -W -n com.projectnudge.app/.MainActivity` reported COLD, Status ok, TotalTime 2861 ms for first launch. The first immediate capture was the plain startup surface; a later UI hierarchy and capture showed the real first question. This launch timing is Android's activity-start timing, not a measured time-to-interactive or physical-phone performance result. Nudge process logs show Hermes loaded and `Running "main"`; no fatal exception was found in the inspected process log.

| Scenario | Observed result |
| --- | --- |
| Fresh signed-out launch | First curious question, progress 1/6, Back disabled, Skip visible; no Google/account control |
| Tap response | Advances directly to 2/6 |
| Back | Returns to 1/6 with the chosen response selected; no duplicate answer |
| Completion including Skip | One Skip plus five selected responses reaches results; hierarchies confirm steps 2–6 with no Google control before completion |
| Completed preview | Grounded reflections and source controls; Continue with Google appears only now |
| Preview source correction | See source answers → Change answer opens the exact original question with its response selected; selecting the familiar option replaces the old curiosity reflection |
| Offline cold restore | Force-stop, Wi-Fi/data disabled, cold launch restores the corrected completed preview from device storage |
| Large text | At font_scale 2.0 the text reflows and the page scrolls; Continue with Google and Start again remain fully reachable after scrolling |

These are **local preview** correction results, not the signed-in ProfilePanel's new **Correct this answer** transport, revision/conflict or hosted save behavior. Signed-in Today/drawer/comparison screens were not reached. The release binary's development-only fixture/gallery paths were not enabled or bypassed.

Emulator Wi-Fi/data were restored to 1/1 and font_scale to 1.0, with empty reverse forwarding. The emulator contains only this synthetic local preview and no authenticated account. No owner data, Google credentials or production records were read or modified.

## Version-bound screenshots

All files below are actual captures of the installed SHA-256 above, 16 November 2026. Synthetic preview answers only; no personal account/session information.

| File under `Mobil/design/evidence/` | SHA-256 |
| --- | --- |
| `native-0.9.4-onboarding.png` | `9d2b1b66b176dfa57829cd50e68fc1afafb971d16237b94b82c31e83d58c664c` |
| `native-0.9.4-preview-result.png` | `fa7e8207fd61314fe0af3b22d7529df85ef1be55c5b9ec8480412ee8888f3e3c` |
| `native-0.9.4-source-correction.png` | `19b7dcbb83a7ca77fc824d8dbe2b409288c6fe69cb3c7a1c83cc5c5416fa1a2d` |
| `native-0.9.4-offline-restore.png` | `e3531dba60c7afe91fa12cca887bcd332bff14b8138165dd14eefed5b4a3a847` |
| `native-0.9.4-large-font.png` | `b32538f4eafcad6f4cfd351f71c9de25f3264b40acf3ccb1b26978a07a0fb2b3` |
| `native-0.9.4-large-font-scrolled.png` | `6950c334a3782ded8484c70cdc27266bd418f2a1b09c8a14fd9bba345dc635d4` |

UI hierarchy dumps and the pulled installed APK stay in private local evidence and are excluded from the source archive.

## Source handoff

`node Mobil/scripts/package-source.mjs` creates `Mobil/nudge-full-source-0.9.4.zip` without overwriting an existing versioned archive. It preserves the actual sibling `Web/` and `Mobil/` layout, source/assets/plugins/tests/configuration, web documentation/licenses/E2E sources, and these six hash-bound screenshots. `SOURCE-INVENTORY.json` identifies every included source file by bytes and SHA-256. Generated Android, dependencies/caches, private environments/sessions/logs and old binary evidence are excluded. Public endpoint and Firebase client configuration remain included; private sender/environment values are checked in memory only and never printed.

The packaging command checks safe paths/content, duplicate names, CRCs, written ZIP integrity and the source inventory before reporting success. The archive's own SHA-256 is returned separately because it cannot be embedded in itself. The old 0.9.3 ZIP is historical and is not the current source handoff.

## Remaining acceptance

1. Exact-binary Google sign-in/cancel/callback, account switching, revoked/expired tokens and interrupted saves. Owner enters credentials and handles OS prompts; fixture login is not Google proof.
2. Signed-in Today and hamburger destinations; ProfilePanel source correction and evidence removal; revision/conflict/lost-success behavior; recent-answer correction/delete; compact priority/ratings comparison and optional advanced controls. Written context needs an intentionally enabled isolated test environment; production writing remains documented as off.
3. Physical daily-question receipt/expansion, exact reserved prompt routing, rollover/reroll/dedup, logout and process death. No daily notification was sent in this run.
4. TalkBack/focus order, RTL, landscape, all-screen large text, keyboard/long lists, oldest supported Android and physical mid-range performance. The bounded 200% preview check is not full accessibility acceptance.
5. Reproduce the owner's Wi-Fi issue on the same network and compare mobile data. No TLS/DNS/origin workaround was introduced.
6. Hosted/provider AI remains unavailable according to prior configuration; real provider quality/privacy/accounting and current hosting state are not established by this run.

Play work remains explicitly deferred: no upload, publication, paid account, store agreements, final signing identity or release claim.
