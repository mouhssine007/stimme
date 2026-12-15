import type { SQLiteDatabase } from 'expo-sqlite';
import { cached, type Collection } from './libraries';
import { readRecord } from './learningRecords';
import type { Mark } from '../stores/libraryStore';
import { keyOf } from '../schemas/libraries';

type Marks = Record<string, Mark>;

export function finishedStories(collection: Collection | undefined, marks: Marks) {
  if (!collection) return undefined;
  return collection.items.filter(item => {
    if (item.kind !== 'stories' || !item.chapters.length) return false;
    const done = marks[keyOf(item)]?.done;
    return item.chapters.every(chapter => done?.includes(chapter.id));
  }).length;
}

export async function profileStats(db: SQLiteDatabase, stories?: Collection) {
  const [words, time, library, marks] = await Promise.all([
    db.getFirstAsync<{ n: number }>(
      "SELECT COUNT(DISTINCT vocabulary_id) AS n FROM flashcard_reviews WHERE review_state='remembered'",
    ),
    db.getFirstAsync<{ seconds: number | null }>('SELECT SUM(duration_seconds) AS seconds FROM study_sessions'),
    stories ?? cached(db,'stories').catch(() => undefined),
    readRecord<Marks>(db,'library:marks',{}),
  ]);
  return {
    words: words?.n,
    seconds: time?.seconds ?? undefined,
    stories: finishedStories(library, marks),
    // The player persists a seek position, including zero after finishing or rewinding.
    podcasts: undefined,
  };
}
