/**
 * Runtime schema for daily lesson JSON (content contract v1.0.0).
 * Derived from the supplied linguvera-stimme-a1-day-001.json. It describes
 * that file as it is; it does not invent fields. Gaps are documented in
 * docs/CONTENT_SCHEMA.md.
 */
import { z } from 'zod';

const nonEmpty = z.string().trim().min(1);

/** Text in the supported interface languages. */
export const LocalizedText = z.object({ en: nonEmpty, ar: nonEmpty });
/** A German item with its translations. */
export const TrilingualText = z.object({ de: nonEmpty, en: nonEmpty, ar: nonEmpty });

export const ScheduleSection = z.enum([
  'orientation',
  'pronunciation',
  'vocabulary',
  'grammar',
  'reading',
  'listeningSpeaking',
  'exercises',
  'recall',
]);

const TtsAudio = z.object({ type: z.literal('tts'), locale: nonEmpty, text: nonEmpty });
const FileAudio = z.object({ type: z.literal('file'), url: nonEmpty, durationSeconds: z.number().positive().optional() });
export const AudioSource = z.discriminatedUnion('type', [TtsAudio, FileAudio]);

const OpenQuestion = z.object({ question: LocalizedText, answer: nonEmpty });

export const LessonSchema = z.object({
  schemaVersion: z.string().regex(/^1\.\d+\.\d+$/),
  id: z.string().regex(/^a1-day-\d{3}$/),
  level: z.literal('A1'),
  week: z.number().int().min(1).max(10),
  day: z.number().int().min(1).max(70),
  durationMinutes: z.number().int().positive(),
  targetLanguage: z.literal('de'),
  supportLanguages: z.array(z.enum(['en', 'ar'])).min(1),
  title: TrilingualText,
  schedule: z.array(z.object({ section: ScheduleSection, minutes: z.number().int().positive() })).min(1),
  objectives: LocalizedText,

  orientation: z.object({
    explanation: LocalizedText,
    falseFriends: z.array(TrilingualText),
    cognates: z.array(TrilingualText),
  }),

  alphabet: z.array(nonEmpty),
  alphabetNames: z.record(z.string(), z.string()),
  alphabetExplanation: LocalizedText,
  pronunciation: z.array(
    z.object({
      pattern: nonEmpty,
      explanation: LocalizedText,
      example: nonEmpty,
      examples: z.array(nonEmpty).min(1),
    }),
  ),
  pronunciationNotes: LocalizedText,

  vocabulary: z.array(TrilingualText).min(1),
  vocabularyExplanation: LocalizedText,
  nouns: z.array(
    z.object({
      article: z.enum(['der', 'die', 'das']),
      singular: nonEmpty,
      plural: nonEmpty,
      meaning: LocalizedText,
    }),
  ),

  grammar: z.object({
    explanation: LocalizedText,
    sein: z.record(z.string(), nonEmpty),
    register: LocalizedText,
    examples: z.array(TrilingualText),
    pronouns: z.array(TrilingualText),
    patternNote: LocalizedText,
  }),

  dialogue: z.array(TrilingualText.extend({ speaker: nonEmpty })).min(1),
  reading: z.object({
    title: TrilingualText,
    instructions: LocalizedText,
    questions: z.array(OpenQuestion),
  }),

  listening: z.array(
    z.object({
      id: nonEmpty,
      transcript: TrilingualText,
      answers: z.array(nonEmpty),
      questions: z.array(OpenQuestion).min(1),
      audio: AudioSource,
    }),
  ),
  listeningInstructions: LocalizedText,

  speaking: z.array(TrilingualText),
  speakingInstructions: LocalizedText,
  speakingPrompts: z.array(TrilingualText),

  exercises: z.object({
    instructions: z.object({
      sentenceOrder: LocalizedText,
      translation: LocalizedText,
      correction: LocalizedText,
      multipleChoice: LocalizedText,
    }),
    sentenceOrder: z.array(z.object({ tokens: z.array(nonEmpty).min(2), answer: nonEmpty })),
    translation: z.array(TrilingualText),
    correction: z.array(z.object({ incorrect: nonEmpty, answer: nonEmpty, feedback: LocalizedText })),
    multipleChoice: z.array(
      z
        .object({
          id: nonEmpty,
          question: LocalizedText,
          options: z.array(nonEmpty).min(2),
          correctIndex: z.number().int().min(0),
          feedback: LocalizedText,
        })
        .refine((q) => q.correctIndex < q.options.length, { message: 'correctIndex out of range' }),
    ),
    writing: LocalizedText,
    writingModel: z.array(TrilingualText),
  }),

  flashcards: z.array(TrilingualText),
  recallInstructions: LocalizedText,
  reviewOffsetsDays: z.array(z.number().int().positive()).min(1),

  assessment: z.object({
    maximumScore: z.number().int().positive(),
    components: z.record(z.string(), z.number().int().nonnegative()),
    thresholds: z.array(
      z.object({ min: z.number().int(), max: z.number().int(), label: LocalizedText }),
    ),
    officialGoetheScore: z.literal(false),
  }),

  audioStatus: z.string().optional(),
  integrationStatus: z.string().optional(),
  platforms: z.array(z.string()).optional(),
  localization: z
    .object({
      default: z.enum(['en', 'ar']),
      directions: z.record(z.string(), z.enum(['ltr', 'rtl'])),
      audioLanguage: nonEmpty,
    })
    .optional(),
});

export type Lesson = z.infer<typeof LessonSchema>;
export type Localized = z.infer<typeof LocalizedText>;
export type Trilingual = z.infer<typeof TrilingualText>;
