import { z } from 'zod';

const text = z.string().trim().min(1);
const local = z.object({ en: text, ar: text });
const translated = local.extend({ de: text });
const id = text.regex(/^[\w.-]+$/);
export const moduleTypes = ['orientation', 'vocabulary', 'grammar', 'pronunciation', 'listening', 'reading',
  'speaking', 'writing', 'exercises', 'recall', 'mastery'] as const;
export const exerciseTypes = ['single', 'multiple', 'boolean', 'blank', 'blanks', 'matching', 'imageMatching',
  'article', 'plural', 'conjugation', 'sentenceOrder', 'wordOrder', 'translation', 'listening', 'reading',
  'dictation', 'shortAnswer', 'form', 'correction'] as const;

const media = z.object({ audio: text.optional(), illustration: text.optional() });
export const questionSchema = media.extend({
  id, type: z.enum(exerciseTypes), prompt: local, instructions: local.optional(), de: text.optional(),
  options: z.array(text).optional(), prompts: z.array(text).optional(), images: z.array(text).optional(),
  optionImages: z.array(text).optional(),
  accepted: z.array(z.array(text).min(1)).min(1), caseSensitive: z.boolean().default(true),
  /** Typed answers only: ignore . , ! ? ; : and quotation marks when comparing. */
  ignorePunctuation: z.boolean().default(true),
  explanation: local, skill: z.enum(['listening','reading','speaking','writing','language']).default('language'),
}).superRefine((q, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: 'custom', message });
  if (['single','multiple','boolean','sentenceOrder','wordOrder','article','matching','imageMatching'].includes(q.type)
      && !q.options?.length) fail('Options required');
  if (q.options && new Set(q.options).size !== q.options.length && !q.type.endsWith('Order')) fail('Duplicate options');
  if (q.type === 'boolean' && q.options?.length !== 2) fail('Two choices required');
  if (q.type === 'imageMatching' && q.images?.length !== q.accepted.length) fail('One image per answer');
  if (q.optionImages && (q.type !== 'single' || q.optionImages.length !== q.options?.length)) fail('One image per choice');
  if (['matching','form','blanks'].includes(q.type) && q.prompts?.length !== q.accepted.length) fail('One label per answer');
  if (['listening','dictation'].includes(q.type) && !q.audio) fail('Audio required');
  if (q.options && !q.type.endsWith('Order') && q.accepted.some(group => group.some(a => !q.options!.includes(a)))) fail('Answer outside options');
});
export const grammarBlock = z.object({
  type: z.enum(['rule','tip','mistake','table','diagram','exception','guidance','example']),
  title: local, body: local.optional(), rows: z.array(z.array(text).min(1)).optional(),
  parts: z.array(text).optional(), examples: z.array(translated.extend({ audio: text.optional() })).optional(), incorrect: text.optional(),
});
export const wordSchema = media.extend({
  id, ...translated.shape, article: z.enum(['der','die','das']).optional(), plural: text.optional(),
  part: local.optional(), ipa: text.optional(), examples: z.array(translated).optional(),
});
export const soundSchema = media.extend({
  id, target: text, ipa: text.optional(), syllables: z.array(text).optional(),
  stress: z.number().int().nonnegative().optional(), instructions: local,
  contrast: text.optional(), contrastAudio: text.optional(),
  /** Practice words for this sound: German word, IPA, meaning, optional audio. */
  words: z.array(translated.extend({ ipa: text.optional(), audio: text.optional() })).optional(),
});
export const passageSchema = media.extend({
  id, category: local.optional(), title: translated, paragraphs: z.array(translated).min(1),
});
const interval = z.object({ start: z.number().nonnegative(), end: z.number().positive() });
export const sentenceSchema = interval.extend({
  id: id.optional(), de: text, en: text.optional(), ar: text.optional(),
  speaker: text.optional(), speakerId: text.optional(), verified: z.boolean().optional(),
  words: z.array(interval.extend({ id: id.optional(), de: text })).optional(),
});
export type SentenceCue = z.infer<typeof sentenceSchema>;
export const trackSchema = media.extend({
  id, title: local, instructions: local, speakers: z.array(text).optional(),
  cues: z.array(sentenceSchema).optional(),
  transcript: translated.optional(), questions: z.array(questionSchema).optional(),
});
export const taskSchema = media.extend({
  id, instructions: local, objectives: local.optional(), rubric: z.array(local).optional(),
  starters: z.array(text).optional(), hints: z.array(translated).optional(), fields: z.array(local).optional(),
  model: z.array(translated).optional(), correction: local.optional(),
  lines: z.array(translated.extend({ speaker: text, audio: text.optional() })).optional(),
});
export const assessmentSchema = z.object({
  instructions: local, durationSeconds: z.number().int().positive().optional(),
  questions: z.array(questionSchema).default([]),
  writing: taskSchema.optional(), speaking: taskSchema.optional(),
  retry: z.boolean().default(true), minimumPercent: z.number().min(0).max(100).optional(),
  requireHumanReview: z.boolean().default(false),
}).refine(a => a.questions.length || a.writing || a.speaking, 'Assessment requires tasks');
export const learningSchema = z.object({
  vocabularyImage: z.object({
    illustration: text,
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    instructions: local,
    hotspots: z.array(z.object({ wordId: id, x: z.number().min(.08).max(.92), y: z.number().min(.08).max(.92) })).min(1),
  }).optional(),
  words: z.array(wordSchema).optional(), sounds: z.array(soundSchema).optional(),
  blocks: z.array(grammarBlock).optional(), tracks: z.array(trackSchema).optional(),
  passages: z.array(passageSchema).optional(), speaking: taskSchema.optional(), writing: taskSchema.optional(),
  practice: z.array(questionSchema).optional(), mastery: assessmentSchema.optional(),
  reviews: z.array(translated.extend({ id, kind: z.enum(['grammar','vocabulary']), audio: text.optional(), illustration: text.optional() })).optional(),
}).refine(learning => !learning.vocabularyImage ||
  learning.vocabularyImage.hotspots.every(hotspot => learning.words?.some(word => word.id === hotspot.wordId)),
'Every vocabulary image hotspot must reference a vocabulary word');
export type Question = z.infer<typeof questionSchema>;
export type ModuleType = typeof moduleTypes[number];
export type Learning = z.infer<typeof learningSchema>;
export type Task = z.infer<typeof taskSchema>;
