import { z } from 'zod';
import { wordSchema, questionSchema, grammarBlock, trackSchema } from './learning';

export const streams = [
  'conversations',
  'shadowing',
  'podcasts',
  'assisted',
  'stories',
  'vocabulary',
  'grammar',
] as const;
export type Stream = (typeof streams)[number];
const text = z.string().trim().min(1);
const id = text.regex(/^[a-z0-9][a-z0-9_-]*$/);
const local = z.object({ en: text, ar: text });
const translated = local.extend({ de: text });
const asset = text.regex(/^(https:\/\/|media\/)/);
const seconds = z.number().positive();
const words = z.array(id).default([]);
const questions = z.array(questionSchema).min(1);
const common = z.object({
  id,
  category: id,
  level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  status: z.literal('published'),
  publishedAt: z.string().datetime(),
  featured: z.boolean().optional(),
});
const illustrated = common.extend({ title: text, description: local, cover: asset });
const audio = illustrated.extend({ audio: asset, durationSeconds: seconds, wordIds: words, questions });
const dialogue = audio.extend({ lines: z.array(translated.extend({ speaker: text, audio: asset })).min(1) });
const episode = audio.extend({ transcript: translated, cues: trackSchema.shape.cues, timingsVerified: z.boolean().optional() });
const chapter = z.object({
  id,
  title: text,
  paragraphs: z.array(translated).min(1),
  wordIds: words,
  recording: z.object({ audio: asset, durationSeconds: seconds, cues: trackSchema.shape.cues }).optional(),
  questions: z.array(questionSchema).optional(),
});
export const entrySchema = z
  .discriminatedUnion('kind', [
    dialogue.extend({ kind: z.literal('conversations') }),
    dialogue.extend({ kind: z.literal('shadowing') }),
    episode.extend({
      kind: z.literal('podcasts'),
      format: z.enum(['podcast', 'dialogues', 'culture', 'everyday']),
    }),
    episode.extend({ kind: z.literal('assisted') }),
    illustrated.extend({
      kind: z.literal('stories'),
      thumbnail: asset.optional(),
      access: z.literal('free').default('free'),
      readingMinutes: seconds,
      chapters: z.array(chapter).min(1),
    }),
    common.extend({
      ...wordSchema.shape,
      id,
      kind: z.literal('vocabulary'),
      gender: z.enum(['masculine', 'feminine', 'neuter']).optional(),
    }),
    illustrated.extend({
      kind: z.literal('grammar'),
      blocks: z.array(grammarBlock).min(1),
      questions: z.array(questionSchema).default([]),
    }),
  ])
  .superRefine((e, c) => {
    const error = (message: string) => c.addIssue({ code: 'custom', message });
    if ('chapters' in e && new Set(e.chapters.map((x) => x.id)).size !== e.chapters.length)
      error('Duplicate chapter');
    if ('questions' in e && new Set(e.questions.map((x) => x.id)).size !== e.questions.length)
      error('Duplicate question');
    if ('cues' in e && e.cues) {
      const ids = e.cues.flatMap(c => c.id ? [c.id] : []);
      if (new Set(ids).size !== ids.length) error('Duplicate sentence ID');
      if (e.cues.some(c => c.words?.some((w,i,list) => w.start < (list[i-1]?.end ?? c.start) ||
        w.end <= w.start || w.end > c.end))) error('Invalid word timing');
    }
    if (
      'cues' in e &&
      e.cues?.some((v, i, a) => v.start >= v.end || v.end > e.durationSeconds || v.start < (a[i - 1]?.end ?? 0))
    )
      error('Invalid timing');
  });
export type Entry = z.infer<typeof entrySchema>;
export const feedSchema = z.object({
  schema: z.literal(1),
  stream: z.enum(streams),
  version: z.number().int().positive(),
  categories: z.array(z.object({ id, title: local, cover: asset.optional() })),
  pages: z.number().int().nonnegative(),
});
export type Feed = z.infer<typeof feedSchema>;
export const pageSchema = z.array(entrySchema).min(1).max(50);
export function validateFeed(feed: Feed, items: Entry[]) {
  const categories = new Set(feed.categories.map((x) => x.id));
  if (
    categories.size !== feed.categories.length ||
    new Set(items.map((x) => x.id)).size !== items.length ||
    items.some((x) => x.kind !== feed.stream || !categories.has(x.category))
  )
    throw Error('Invalid feed relationships');
  return { feed, items };
}
export const keyOf = (e: Entry) => e.kind + ':' + e.id;
