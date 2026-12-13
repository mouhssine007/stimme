/**
 * Reusable prerecorded German voice lines for Fritz (owner recordings, WAV,
 * mono 24 kHz). They live in the R2 bucket `voce-media` under `audio/fritz/`,
 * named by their German text exactly as uploaded (verified 2026-12-13), and
 * are served from the bucket's public URL (EXPO_PUBLIC_CONTENT_BASE_URL).
 * A line whose file is unavailable is skipped, never synthesized.
 */
export const VOICE_LINES = {
  welcomeFirst: { file: 'Hallo! Ich bin Fritz. Schön, dass du da bist!.wav', de: 'Hallo! Ich bin Fritz. Schön, dass du da bist!' },
  welcomeBack: { file: 'Willkommen zurück!.wav', de: 'Willkommen zurück!' },
  lessonStart: { file: 'Los geht’s!.wav', de: 'Los geht’s!' },
  listen: { file: 'Hör gut zu.wav', de: 'Hör gut zu.' },
  speak: { file: 'Jetzt bist du dran.wav', de: 'Jetzt bist du dran.' },
  correct1: { file: 'Richtig.wav', de: 'Richtig!' },
  correct2: { file: 'Sehr gut.wav', de: 'Sehr gut!' },
  correct3: { file: 'Genau.wav', de: 'Genau!' },
  tryAgain1: { file: 'Fast! Versuch es noch einmal.wav', de: 'Fast! Versuch es noch einmal.' },
  tryAgain2: { file: 'Kein Problem. Weiter geht’s.wav', de: 'Kein Problem. Weiter geht’s!' },
  lessonComplete: { file: 'Toll gemacht! Lektion geschafft.wav', de: 'Toll gemacht! Lektion geschafft.' },
  assessmentComplete: { file: 'Glückwunsch! Du hast die Woche geschafft..wav', de: 'Glückwunsch! Du hast die Woche geschafft.' },
} as const;

export type VoiceLineId = keyof typeof VOICE_LINES;
