/**
 * Reusable prerecorded German voice lines for Fritz. Audio files are owner
 * delivered (see docs/ASSET_MANIFEST.md, "Fritz voice lines") and served from
 * Cloudflare R2 at `${contentBaseUrl}/audio/fritz/<file>`; a line whose file
 * is not available is simply skipped (never synthesized or faked).
 */
export const VOICE_LINES = {
  welcomeFirst: { file: 'fritz-welcome-first.mp3', de: 'Hallo! Ich bin Fritz. Schön, dass du da bist!' },
  welcomeBack: { file: 'fritz-welcome-back.mp3', de: 'Willkommen zurück!' },
  lessonStart: { file: 'fritz-lesson-start.mp3', de: 'Los geht’s!' },
  listen: { file: 'fritz-listen.mp3', de: 'Hör gut zu.' },
  speak: { file: 'fritz-speak.mp3', de: 'Jetzt bist du dran.' },
  correct1: { file: 'fritz-correct-1.mp3', de: 'Richtig!' },
  correct2: { file: 'fritz-correct-2.mp3', de: 'Sehr gut!' },
  correct3: { file: 'fritz-correct-3.mp3', de: 'Genau!' },
  tryAgain1: { file: 'fritz-try-again-1.mp3', de: 'Fast! Versuch es noch einmal.' },
  tryAgain2: { file: 'fritz-try-again-2.mp3', de: 'Kein Problem. Weiter geht’s!' },
  lessonComplete: { file: 'fritz-lesson-complete.mp3', de: 'Toll gemacht! Lektion geschafft.' },
  assessmentComplete: { file: 'fritz-assessment-complete.mp3', de: 'Glückwunsch! Du hast die Woche geschafft.' },
} as const;

export type VoiceLineId = keyof typeof VOICE_LINES;
