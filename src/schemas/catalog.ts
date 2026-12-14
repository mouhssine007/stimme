import { z } from 'zod';
import { LocalizedText } from './lesson';
import { passageSchema, taskSchema, trackSchema } from './learning';

const id = z.string().regex(/^[\w.-]+$/);
const audio = z.string().trim().min(1);
const item = z.object({
  id, category: id, title: LocalizedText, level: z.literal('A1'),
  status: z.enum(['draft', 'published']),
});

export const catalogItemSchema = z.discriminatedUnion('kind', [
  item.extend({ kind: z.literal('speak'), task: taskSchema.refine(t =>
    !!t.audio && !!t.lines && new Set(t.lines.map(line => line.speaker)).size >= 2 &&
    t.lines.every(line => !!line.audio), 'Supply conversation audio and recorded lines for two speakers') }),
  item.extend({ kind: z.literal('listen'), track: trackSchema.extend({
    audio, questions: trackSchema.shape.questions.unwrap().min(1),
    transcript: trackSchema.shape.transcript.unwrap(),
  }).refine(t => new Set(t.questions.map(q => q.id)).size === t.questions.length, 'Duplicate question') }),
  item.extend({ kind: z.literal('library'), passage: passageSchema }),
  item.extend({ kind: z.literal('reference'), lessonId: z.string().regex(/^a1-day-00[1-7]$/),
    section: z.enum(['grammar', 'vocabulary', 'recall', 'reading']) }),
]);

export const catalogSchema = z.object({
  contentVersion: z.string().trim().min(1),
  categories: z.array(z.object({ id, title: LocalizedText })),
  items: z.array(catalogItemSchema),
}).superRefine(({ categories, items }, ctx) => {
  const keys = new Set(categories.map(c => c.id));
  if (keys.size !== categories.length || new Set(items.map(i => i.id)).size !== items.length)
    ctx.addIssue({ code: 'custom', message: 'Duplicate category or activity ID' });
  for (const entry of items) if (!keys.has(entry.category))
    ctx.addIssue({ code: 'custom', message: 'Unknown category for ' + entry.id });
});

export type Catalog = z.infer<typeof catalogSchema>;
export type CatalogItem = Catalog['items'][number];
