import { create } from 'zustand';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { VoiceManager } from './VoiceManager';
import { INITIAL_CONTROLLER_STATE, decide, type ControllerState, type FritzEvent } from './reactions';

type Store = ControllerState & { emit: (event: FritzEvent) => void; reset: () => void };

/**
 * The single entry point for Fritz. Learning flows call
 * `FritzController.emit('answerCorrect')` etc.; the controller decides the
 * pose, motion and voice line (with priority, cooldowns and rotation), and
 * every on-screen AnimatedFritz follows the current reaction.
 */
export const useFritzController = create<Store>((set, get) => ({
  ...INITIAL_CONTROLLER_STATE,
  emit: (event) => {
    const { companionEnabled, fritzVoiceEnabled } = usePreferencesStore.getState().prefs;
    if (!companionEnabled) return;
    const { emit: _e, reset: _r, ...prev } = get();
    const { state, voice, animate } = decide(prev, event, Date.now());
    if (!animate && !voice) return;
    set(state);
    if (voice) void VoiceManager.play({ kind: 'line', id: voice }, { enabled: fritzVoiceEnabled });
  },
  reset: () => {
    VoiceManager.stop();
    set(INITIAL_CONTROLLER_STATE);
  },
}));

export const FritzController = {
  emit: (event: FritzEvent) => useFritzController.getState().emit(event),
  reset: () => useFritzController.getState().reset(),
};
