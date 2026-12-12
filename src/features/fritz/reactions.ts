import type { FritzState } from '@/components/companion/FritzMascot';
import type { VoiceLineId } from './voiceLines';

/** Real learning events Fritz reacts to (emitted by lesson, quiz, listening, speaking and assessment flows). */
export type FritzEvent =
  | 'welcomeFirst'
  | 'welcomeBack'
  | 'lessonStart'
  | 'listeningStart'
  | 'speakingPrompt'
  | 'answerCorrect'
  | 'answerIncorrect'
  | 'lessonComplete'
  | 'assessmentComplete';

/** Body motions, all transform-only (cheap on the UI thread). */
export type FritzMotion = 'welcome' | 'nod' | 'hop' | 'tilt' | 'celebrate' | 'grandCelebrate';

type ReactionSpec = {
  pose: FritzState;
  motion: FritzMotion;
  voices: readonly VoiceLineId[];
  /** Higher wins; a lower-priority event cannot interrupt a running higher one. */
  priority: number;
  /** How long the pose stays before Fritz returns to rest. */
  holdMs: number;
  /** Minimum gap between two voiced reactions of this event (avoid nagging). */
  voiceCooldownMs: number;
};

export const REACTIONS: Record<FritzEvent, ReactionSpec> = {
  welcomeFirst: { pose: 'welcome', motion: 'welcome', voices: ['welcomeFirst'], priority: 2, holdMs: 2600, voiceCooldownMs: 0 },
  welcomeBack: { pose: 'welcome', motion: 'welcome', voices: ['welcomeBack'], priority: 2, holdMs: 2200, voiceCooldownMs: 60_000 },
  lessonStart: { pose: 'studying', motion: 'nod', voices: ['lessonStart'], priority: 1, holdMs: 1500, voiceCooldownMs: 120_000 },
  listeningStart: { pose: 'listening', motion: 'tilt', voices: ['listen'], priority: 1, holdMs: 1800, voiceCooldownMs: 90_000 },
  speakingPrompt: { pose: 'speaking', motion: 'nod', voices: ['speak'], priority: 1, holdMs: 1800, voiceCooldownMs: 90_000 },
  answerCorrect: { pose: 'celebrating', motion: 'hop', voices: ['correct1', 'correct2', 'correct3'], priority: 2, holdMs: 1400, voiceCooldownMs: 8_000 },
  answerIncorrect: { pose: 'encouraging', motion: 'tilt', voices: ['tryAgain1', 'tryAgain2'], priority: 2, holdMs: 1800, voiceCooldownMs: 10_000 },
  lessonComplete: { pose: 'celebrating', motion: 'celebrate', voices: ['lessonComplete'], priority: 3, holdMs: 3000, voiceCooldownMs: 0 },
  assessmentComplete: { pose: 'celebrating', motion: 'grandCelebrate', voices: ['assessmentComplete'], priority: 4, holdMs: 3600, voiceCooldownMs: 0 },
};

/** Minimum gap between any two animations, so rapid answers don't make Fritz jitter. */
export const MIN_MOTION_GAP_MS = 900;

export type Reaction = {
  seq: number;
  event: FritzEvent;
  pose: FritzState;
  motion: FritzMotion;
  priority: number;
  until: number;
};

export type ControllerState = {
  current: Reaction | null;
  lastMotionAt: number;
  lastVoiceAt: Partial<Record<FritzEvent, number>>;
  rotation: Partial<Record<FritzEvent, number>>;
  seq: number;
};

export const INITIAL_CONTROLLER_STATE: ControllerState = {
  current: null,
  lastMotionAt: -Infinity,
  lastVoiceAt: {},
  rotation: {},
  seq: 0,
};

export type Decision = { state: ControllerState; voice: VoiceLineId | null; animate: boolean };

/**
 * Pure decision for one event: whether Fritz animates, which voice line (if
 * any) plays, and the next state. Deterministic, so it is unit tested.
 */
export function decide(prev: ControllerState, event: FritzEvent, now: number): Decision {
  const spec = REACTIONS[event];
  const running = prev.current && prev.current.until > now ? prev.current : null;

  // Never interrupt a more important reaction (e.g. a correct answer during "lesson complete").
  if (running && running.priority > spec.priority) return { state: prev, voice: null, animate: false };

  const animate = now - prev.lastMotionAt >= MIN_MOTION_GAP_MS || (running !== null && spec.priority > running.priority);
  const lastVoice = prev.lastVoiceAt[event] ?? -Infinity;
  const voiceAllowed = spec.voices.length > 0 && now - lastVoice >= spec.voiceCooldownMs;

  const turn = prev.rotation[event] ?? 0;
  const voice = voiceAllowed ? spec.voices[turn % spec.voices.length]! : null;
  if (!animate && !voice) return { state: prev, voice: null, animate: false };

  const seq = animate ? prev.seq + 1 : prev.seq;
  const state: ControllerState = {
    seq,
    current: animate
      ? { seq, event, pose: spec.pose, motion: spec.motion, priority: spec.priority, until: now + spec.holdMs }
      : prev.current,
    lastMotionAt: animate ? now : prev.lastMotionAt,
    lastVoiceAt: voice ? { ...prev.lastVoiceAt, [event]: now } : prev.lastVoiceAt,
    rotation: voice ? { ...prev.rotation, [event]: turn + 1 } : prev.rotation,
  };
  return { state, voice, animate };
}
