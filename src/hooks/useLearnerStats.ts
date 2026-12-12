import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { loadLearnerStats, type LearnerStats } from '@/repositories/statsRepository';

/** Real local statistics, refreshed whenever the screen regains focus. */
export function useLearnerStats(): LearnerStats | null {
  const db = useSQLiteContext();
  const [stats, setStats] = useState<LearnerStats | null>(null);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      void loadLearnerStats(db).then((s) => alive && setStats(s));
      return () => {
        alive = false;
      };
    }, [db]),
  );
  return stats;
}
