# Background (screen-off) playback: conflict and safe resolution

Status: **not resolved**. For Codex to resolve. Written 2026-12-15 by Claude; no code was changed for this note.

## Product requirement (from the owner)

- Stories and podcast episodes keep playing when the screen turns off or the app goes to the background, with lock-screen controls.
- Playback stops immediately when the user leaves the content screen, presses Back, switches tabs, or a fullscreen ad starts.
- Short sounds (Fritz voice, word audio, effects) and anything else never play in the background.

## What conflicts today

| Where | Current behaviour | Effect |
|---|---|---|
| `app.json` plugin `expo-audio` | `"enableBackgroundPlayback": false` | Next native build removes the `AudioControlsService` media foreground service, the `FOREGROUND_SERVICE_MEDIA_PLAYBACK` permission and the iOS `audio` background mode. Screen-off playback is impossible. The installed dev client (built 2026-12-12) still has them. |
| `VoiceManager.configure()` | `shouldPlayInBackground: false`, `interruptionMode: 'doNotMix'` | The audio session is never allowed to continue in the background. |
| `VoiceManager.attach()` | `AppState 'change'` to a non-active state calls `stop()`; Android `blur` calls `stop()` | Every player is stopped when the screen turns off. |
| `Player` in `AudioTools.tsx` | No `setActiveForLockScreen` | Even with the settings above, Android stops background audio after about 3 minutes without lock-screen controls (expo-audio docs). |
| `__tests__/audioLifecycle.test.ts` | Asserts `shouldPlayInBackground:false` and "pause on blur" | These tests must be updated together with the change. |

An earlier working version (a `VoiceManager.background(on)` helper plus a `background` title prop on `Track`) was overwritten when the lifecycle was rewritten.

## Safe design that keeps the existing lifecycle

1. **One owner, with a flag.** Extend `claimMedia(stop, recording)` to `claimMedia(stop, { recording, background })`. `background` is a title string, set only for story chapters (`LibraryDetail` Reader `Track`) and podcast episodes (`LibraryDetail` main `Track`). Everything else leaves it unset.
2. **Lifecycle rules in `VoiceManager`:**
   - `AppState 'change'` away from `active`: call `stop()` **only if the current owner is not `background`**.
   - Android `blur`: same exception (it fires for window focus loss such as the notification shade; the owner should not stop for it).
   - `setFullscreenAd(true)`: **always** `stop()`, background owner or not, and keep `available` false so nothing restarts it. Do not auto-resume after the ad.
   - `claimMedia` by any other owner, `releaseMedia`, recording start: stop the background owner as today.
3. **Audio mode follows the owner.** When a background owner is claimed: `setAudioModeAsync({ shouldPlayInBackground: true, interruptionMode: 'doNotMix', playsInSilentMode: true })`. When it is released or stopped: restore the current default (`shouldPlayInBackground: false`). Never leave the background mode on after the owner is gone.
4. **Lock-screen controls.** In `Player`, when `background` is set, call `player.setActiveForLockScreen(true, { title: background, artist: 'STIMME' })` before `play()` (after the mode is set). On stop, release and unmount call `setActiveForLockScreen(false)` inside try/catch (the player may already be released). The lock-screen pause button must go through the same `stop` path.
5. **Stop on leaving the screen.** Tabs stay mounted in Expo Router, so unmount is not enough. In `Player`, when `background` is set, add `useFocusEffect(useCallback(() => () => stop(), [stop]))`. The cleanup runs on tab switch or when another route is pushed. It does not run when the app goes to the background, so screen-off playback is unaffected. Back inside Stories is state-based (`ContentShelf` stack), so unmounting `LibraryDetail` releases the player and stops it; keep that covered by a test.
6. **Config.** Set `"enableBackgroundPlayback": true` (or remove the key; true is the default) in `app.json`. This needs a native rebuild (`npx expo run:android`). Do not hand-edit `android/`.
7. **Tests to change or add** in `audioLifecycle.test.ts`:
   - non-background owner: still stops on `change` to `background`/`inactive` and on `blur`;
   - background owner: survives `change`/`blur`, stops on `setFullscreenAd(true)`, on `releaseMedia`, on a second `claimMedia`, and on recording start;
   - mode is set to `shouldPlayInBackground:true` while the owner is claimed and restored afterwards;
   - lock screen is activated on play and cleared on stop (mock `setActiveForLockScreen`).

## Google Play risk to check before release

`FOREGROUND_SERVICE_MEDIA_PLAYBACK` needs the foreground-service type declared in Play Console (media playback, with a short reason). Keep it on only if screen-off playback ships in V1.

## How to verify on a device

1. Play a story chapter, press the power button: audio continues, lock-screen controls appear, still playing after more than 3 minutes.
2. Press pause on the lock screen: audio stops.
3. Play, then switch to another tab: audio stops. Play, then press Back from the story: audio stops.
4. Play, then trigger a rewarded or interstitial test ad: audio stops before the ad and does not resume after it.
5. Fritz voice and word audio stop when the screen turns off.
