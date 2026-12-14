import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText, SecondaryButton } from '@/components/ui';
import { Sheet, WineButton } from './ModuleKit';
import type { Verdict } from '@/features/curriculum/engine';
import { readRecord, writeRecord } from '@/repositories/learningRecords';
import type { Question } from '@/schemas/learning';
import { CompletionCard } from './Completion';
import { QuestionCard } from './QuestionCard';
import { engineLabels, type Language } from './engineLabels';

type Stored = Record<string, Verdict>;

/**
 * One-at-a-time exercise player ("Exercise 3 / 10"). Every first attempt is
 * stored locally (learning_records), so progress survives restarts and the
 * summary only shows answers the learner really gave.
 */
export function ExerciseSession({ id, questions, language }: { id: string; questions: Question[]; language: Language }) {
  const ui = engineLabels[language];
  const db = useSQLiteContext();
  const key = 'exercises:' + id;
  const [results, setResults] = useState<Stored>({});
  const [at, go] = useState(0);
  const [ready, setReady] = useState(false);
  const [error, fail] = useState(false);
  useEffect(() => {
    let active = true;
    void readRecord<Stored>(db, key, {}).then(saved => {
      if (!active) return;
      setResults(saved);
      const first = questions.findIndex(q => !saved[q.id]);
      go(first < 0 ? questions.length : first);
    }).catch(() => fail(true)).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [db, key, questions]);
  if (!ready) return <AppText>{ui.loading}</AppText>;
  if (!questions.length) return <AppText>{ui.emptyModule}</AppText>;
  const done = questions.filter(q => results[q.id]).length;
  const correct = questions.filter(q => results[q.id] === 'correct').length;
  async function record(question: Question, verdict: Verdict) {
    if (results[question.id]) return; // first attempt counts; retries are practice
    const next = { ...results, [question.id]: verdict };
    setResults(next);
    try { await writeRecord(db, key, next); fail(false); } catch { fail(true); }
  }
  if (at >= questions.length) return <CompletionCard kind="section" language={language} subtitle={ui.exercises}
    encouraging={correct < done} lines={[
      { label: ui.answered, value: `${done} / ${questions.length}` },
      { label: ui.correct, value: `${correct} / ${done}`, tone: correct === done ? 'good' : 'warn' },
    ]}>
    <SecondaryButton label={ui.practiceAgain} onPress={() => go(0)} />
  </CompletionCard>;
  const q = questions[at]!;
  return <View style={s.wrap}>
    <Sheet>
      <View style={s.head}>
        <AppText variant="label" style={s.counter}>{ui.exercise} {'\u2066'}{at + 1} / {questions.length}{'\u2069'}</AppText>
        <AppText variant="caption">{ui.correct} · {correct}</AppText>
      </View>
      <View style={s.bar} accessibilityRole="progressbar" accessibilityLabel={ui.progress}
        accessibilityValue={{ min: 0, max: questions.length, now: done }}>
        <View style={[s.fill, { width: `${(100 * done) / questions.length}%` }]} />
      </View>
    </Sheet>
    <QuestionCard key={q.id} q={q} language={language} onSubmit={(_, verdict) => void record(q, verdict)} />
    {error && <AppText>{ui.unavailable}</AppText>}
    <View style={s.nav}>
      <WineButton tone="cream" label={ui.previous} disabled={!at} onPress={() => go(at - 1)} />
      <WineButton tone="green" label={ui.next} disabled={!results[q.id]} onPress={() => go(at + 1)} />
    </View>
  </View>;
}

const s = StyleSheet.create({
  wrap: { gap: 12 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  counter: { color: '#1F2B25', fontSize: 17 },
  bar: { height: 10, borderRadius: 5, backgroundColor: '#EADBBE', overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: '#244638' },
  nav: { flexDirection: 'row', gap: 10 },
});
