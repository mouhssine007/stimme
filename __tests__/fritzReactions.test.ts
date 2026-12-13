import { INITIAL_CONTROLLER_STATE, MIN_MOTION_GAP_MS, decide } from '@/features/fritz/reactions';

describe('Fritz reactions', () => {
  it('animates and speaks on a correct answer, rotating voice lines', () => {
    const a = decide(INITIAL_CONTROLLER_STATE, 'answerCorrect', 0);
    expect(a.animate).toBe(true);
    expect(a.voice).toBe('correct1');
    const b = decide(a.state, 'answerCorrect', 10_000);
    expect(b.voice).toBe('correct2');
  });

  it('does not repeat the voice inside the cooldown', () => {
    const a = decide(INITIAL_CONTROLLER_STATE, 'answerCorrect', 0);
    const b = decide(a.state, 'answerCorrect', 2_000);
    expect(b.animate).toBe(true);
    expect(b.voice).toBeNull();
  });

  it('ignores rapid repeats (no jitter, no voice)', () => {
    const a = decide(INITIAL_CONTROLLER_STATE, 'answerCorrect', 0);
    const b = decide(a.state, 'answerCorrect', MIN_MOTION_GAP_MS - 1);
    expect(b).toMatchObject({ animate: false, voice: null });
    expect(b.state).toBe(a.state);
  });

  it('never lets a lower-priority event interrupt lesson completion', () => {
    const done = decide(INITIAL_CONTROLLER_STATE, 'lessonComplete', 0);
    const late = decide(done.state, 'answerIncorrect', 1_500);
    expect(late).toMatchObject({ animate: false, voice: null });
    expect(late.state.current?.event).toBe('lessonComplete');
  });

  it('lets a weekly assessment completion take over', () => {
    const done = decide(INITIAL_CONTROLLER_STATE, 'lessonComplete', 0);
    const big = decide(done.state, 'assessmentComplete', 200);
    expect(big.animate).toBe(true);
    expect(big.state.current?.motion).toBe('grandCelebrate');
    expect(big.voice).toBe('assessmentComplete');
  });
});

jest.mock('expo-audio', () => ({}));
jest.mock('expo-file-system', () => ({}));
jest.mock('@/config/env', () => ({ env: {} }));

describe('Fritz voice paths', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { encodePath, localPath, remotePath } = require('@/features/fritz/VoiceManager');
  it('encodes the uploaded German file names for the R2 URL', () => {
    expect(encodePath(remotePath({ kind: 'line', id: 'welcomeBack' }))).toBe('audio/fritz/Willkommen%20zur%C3%BCck!.wav');
    expect(encodePath(remotePath({ kind: 'line', id: 'tryAgain2' }))).toBe(
      'audio/fritz/Kein%20Problem.%20Weiter%20geht%E2%80%99s.wav',
    );
  });
  it('caches voice lines under ASCII names', () => {
    expect(localPath({ kind: 'line', id: 'assessmentComplete' })).toBe('audio/fritz/assessmentComplete.wav');
  });
});
