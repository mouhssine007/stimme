import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { loadLearnerStats, type LearnerStats } from '@/repositories/statsRepository';

/** Real local statistics, refreshed whenever the screen regains focus. */
export function useLearnerStats(revision = 0): LearnerStats | null {
  const db = useSQLiteContext();
  const [result, setResult] = useState<{ revision: number; stats: LearnerStats } | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadLearnerStats(db).then((s) => alive && setResult({ revision, stats: s }));
      return () => {
        alive = false;
      };
    }, [db, revision]),
  );
  return result?.stats ?? null;
}
