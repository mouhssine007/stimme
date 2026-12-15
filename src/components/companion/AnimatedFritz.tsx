import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { ILLUSTRATIONS, type IllustrationId } from '@/assets/illustrations';
import { Illustration } from '@/components/ui/Illustration';
import { useFritzController } from '@/features/fritz/FritzController';
import type { FritzMotion } from '@/features/fritz/reactions';
import { usePreferencesStore } from '@/stores/preferencesStore';
import { FritzMascot, type FritzState } from './FritzMascot';

/** Eyes-closed frames (same canvas as the pose) used for blinking, once delivered. */
const POSE_ID: Record<FritzState, IllustrationId> = {
  welcome: 'FR-01',
  studying: 'FR-02',
  listening: 'FR-03',
  speaking: 'FR-04',
  celebrating: 'FR-05',
  encouraging: 'FR-06',
};

/**
 * The delivered poses are drawn at slightly different scales and ground
 * lines. These factors (measured from the frames' ear-to-ground height and
 * head width) bring every pose to the size and footing of FR-02 studying,
 * so Fritz does not grow or jump when he reacts. Offsets are fractions of
 * the frame size.
 */
const POSE_FIT: Record<FritzState, { scale: number; dx: number; dy: number }> = {
  studying: { scale: 1, dx: 0, dy: 0 },
  welcome: { scale: 0.89, dx: 0.028, dy: -0.025 },
  listening: { scale: 0.89, dx: 0.012, dy: -0.025 },
  speaking: { scale: 0.9, dx: 0.015, dy: -0.022 },
  celebrating: { scale: 0.9, dx: 0, dy: -0.03 },
  encouraging: { scale: 0.9, dx: 0, dy: -0.012 },
};

const BLINK_ID: Partial<Record<FritzState, IllustrationId>> = { welcome: 'FR-01B', studying: 'FR-02B' };

type Props = {
  /** Pose when nothing is happening (e.g. studying on Home). */
  restPose: FritzState;
  bounce?: boolean;
  size: number;
  style?: ViewStyle;
  /** Follow FritzController reactions (default true). */
  reactive?: boolean;
};

const ease = Easing.out(Easing.quad);
const t = (v: number, ms: number) => withTiming(v, { duration: ms, easing: ease });

/**
 * Fritz with lightweight Reanimated motion: idle breathing, blinking (when
 * the eyes-closed frame exists) and short transform-only reactions to real
 * learning events. Reduced motion, or the companion switched off, keeps him
 * still; pose changes still show.
 */
export function AnimatedFritz({ restPose, size, style, reactive = true, bounce = false }: Props) {
  const reduced = useReducedMotion();
  const enabled = usePreferencesStore((s) => s.prefs.companionEnabled);
  const reaction = useFritzController((s) => s.current);
  const [endedSeq, setEndedSeq] = useState<number | null>(null);
  const focused = useIsFocused();
  const still = reduced || !enabled || !focused;

  const active = reactive && enabled && reaction && reaction.seq !== endedSeq ? reaction : null;
  // Only switch to a reaction pose whose art is delivered; otherwise move in the rest pose.
  const pose = active && ILLUSTRATIONS[POSE_ID[active.pose]].source ? active.pose : restPose;
  const blinkId = BLINK_ID[pose];
  const canBlink = !!blinkId && !!ILLUSTRATIONS[blinkId].source;

  const ty = useSharedValue(0);
  const rot = useSharedValue(0);
  const scale = useSharedValue(1);
  const breath = useSharedValue(1);
  const blink = useSharedValue(0);

  // Return to the rest pose when the reaction ends.
  useEffect(() => {
    if (!reaction) return;
    const id = setTimeout(() => setEndedSeq(reaction.seq), Math.max(0, reaction.until - Date.now()));
    return () => clearTimeout(id);
  }, [reaction]);

  const hop = useSharedValue(0);
  useEffect(() => {
    if (!bounce || still) {
      hop.value = 0;
      return;
    }
    hop.value = withRepeat(withSequence(
      t(-0.18, 170), t(1, 270), t(0, 270), t(0.38, 160), t(0, 180),
      withDelay(3200, t(0, 1)),
    ), -1);
    return () => cancelAnimation(hop);
  }, [bounce, still, hop]);

  // Idle breathing.
  useEffect(() => {
    if (still) {
      cancelAnimation(breath);
      breath.value = 1;
      return;
    }
    breath.value = withRepeat(withSequence(t(1.018, 1800), t(1, 1800)), -1);
    return () => cancelAnimation(breath);
  }, [still, breath]);

  // Blinking every few seconds.
  useEffect(() => {
    if (still || !canBlink) return;
    let id: ReturnType<typeof setTimeout>;
    const next = () => {
      id = setTimeout(() => {
        blink.value = withSequence(withTiming(1, { duration: 50 }), withDelay(90, withTiming(0, { duration: 70 })));
        next();
      }, 3500 + Math.random() * 3000);
    };
    next();
    return () => { clearTimeout(id); cancelAnimation(blink); blink.value = 0; };
  }, [still, canBlink, blink]);

  // Reaction motion, once per reaction.
  const seq = active?.seq;
  const motion = active?.motion;
  useEffect(() => {
    if (seq === undefined || !motion || still) return;
    play(motion, { ty, rot, scale });
    return () => {
      cancelAnimation(ty); cancelAnimation(rot); cancelAnimation(scale);
      ty.value = 0; rot.value = 0; scale.value = 1;
    };
  }, [seq, motion, still, ty, rot, scale]);

  const body = useAnimatedStyle(() => ({
    transform: [
      { translateY: ty.value - 9 * hop.value },
      { rotate: `${rot.value - 7 * hop.value}deg` },
      { scale: scale.value * breath.value },
    ],
  }));
  const blinkStyle = useAnimatedStyle(() => ({ opacity: blink.value }));

  return (
    <View style={[{ width: size, height: size }, style]}>
      <Animated.View style={[StyleSheet.absoluteFill, body]}>
        <View style={[StyleSheet.absoluteFill, fitStyle(pose, size)]}>
          <FritzMascot state={pose} size={size} />
        </View>
        {canBlink ? (
          <Animated.View style={[StyleSheet.absoluteFill, blinkStyle]} pointerEvents="none">
            <Illustration id={blinkId!} style={{ width: size, height: size }} contentFit="contain" />
          </Animated.View>
        ) : null}
      </Animated.View>
    </View>
  );
}

type Values = {
  ty: { value: number };
  rot: { value: number };
  scale: { value: number };
};

function hop(height: number, times: number) {
  const one = [t(-height, 170), withTiming(0, { duration: 230, easing: Easing.bounce })];
  return withSequence(...Array.from({ length: times }, () => one).flat());
}

function play(motion: FritzMotion, { ty, rot, scale }: Values) {
  switch (motion) {
    case 'welcome':
      ty.value = hop(8, 1);
      rot.value = withSequence(t(-4, 180), t(4, 220), t(-2, 200), t(0, 180));
      break;
    case 'nod':
      rot.value = withSequence(t(3, 160), t(0, 200));
      ty.value = withSequence(t(-3, 160), t(0, 200));
      break;
    case 'hop':
      ty.value = hop(12, 1);
      break;
    case 'tilt':
      rot.value = withSequence(t(-6, 260), withDelay(500, t(0, 300)));
      break;
    case 'celebrate':
      ty.value = hop(14, 2);
      scale.value = withSequence(t(1.06, 200), withDelay(500, t(1, 300)));
      break;
    case 'grandCelebrate':
      ty.value = hop(16, 3);
      scale.value = withSequence(t(1.1, 220), withDelay(900, t(1, 320)));
      rot.value = withSequence(t(-5, 180), t(5, 220), t(-3, 200), t(0, 180));
      break;
  }
}

function fitStyle(pose: FritzState, size: number): ViewStyle {
  const f = POSE_FIT[pose];
  return { transform: [{ translateX: f.dx * size }, { translateY: f.dy * size }, { scale: f.scale }] };
}
