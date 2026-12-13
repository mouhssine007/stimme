import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, GermanText, PremiumCard, ProgressBar, SecondaryButton } from '@/components/ui';
import { flashcardId } from '@/utils/ids';
import { rateCard } from '@/repositories/practiceRepository';
import type { StudyProps } from './Study';
import { CompletionCard } from './Completion';
import { engineLabels } from './engineLabels';
import { Track } from './AudioTools';

type Rating = 'again' | 'hard' | 'good' | 'easy';
const RATINGS: { key: Rating; color: string }[] = [
  { key: 'again', color: '#863D40' }, { key: 'hard', color: '#967341' },
  { key: 'good', color: '#B08A4A' }, { key: 'easy', color: '#244638' },
];

/**
 * Wiederholung: due queue → active recall → Again/Hard/Good/Easy. Scheduling
 * is the documented step ladder in practiceRepository.rateCard (offsets from
 * the lesson, default 1·3·7·14·30 days). The summary counts only this session.
 */
export function ReviewDeck({ lesson, language }: StudyProps) {
  const ui = engineLabels[language];
  const db = useSQLiteContext();
  const [rows, setRows] = useState<Record<string, number>>();
  const [at, move] = useState(0);
  const [visible, reveal] = useState(false);
  const [all, switchMode] = useState(false);
  const [date, setDate] = useState(0);
  const [busy, disable] = useState(false);
  const [error, fail] = useState(false);
  const [tally, count] = useState<Record<Rating, number>>({ again: 0, hard: 0, good: 0, easy: 0 });
  const [now] = useState(Date.now);
  useEffect(() => {
    void db.getAllAsync<{flashcard_id: string; next_review_at: number}>('SELECT flashcard_id,next_review_at FROM flashcard_reviews')
      .then(items => setRows(Object.fromEntries(items.map(i => [i.flashcard_id,i.next_review_at])))).catch(() => fail(true));
  }, [db]);
  const cards = lesson.learning?.reviews ?? lesson.flashcards;
  // `rows` is read once per session, so rated cards do not drop out of the queue mid-session.
  const deck = rows ? cards.filter(c => all || (rows[flashcardId(c.de, c.en)] ?? 0) <= now) : [];
  const card = deck[at];
  const rated = tally.again + tally.hard + tally.good + tally.easy;
  async function rate(rating: Rating) {
    if (!card || busy) return;
    disable(true);
    try {
      const due = await rateCard(db, card, lesson.reviewOffsetsDays, rating !== 'again', rating);
      setDate(due);
      count(prev => ({ ...prev, [rating]: prev[rating] + 1 }));
      move(at + 1);
      reveal(false);
      fail(false);
    } catch { fail(true); }
    finally { disable(false); }
  }
  if (!rows) return error ? <AppText>{ui.unavailable}</AppText> : <AppText>{ui.loading}</AppText>;
  if (!card) {
    if (!rated) return <PremiumCard style={s.card}>
      <AppText variant="headline" style={s.green}>{ui.empty}</AppText>
      <AppText tone="secondary">{ui.reviewEmptyHint}</AppText>
      {!all && !!cards.length && <SecondaryButton label={ui.all} onPress={() => { switchMode(true); move(0); }} />}
    </PremiumCard>;
    return <CompletionCard kind="review" language={language} lines={[
      { label: ui.cardsRated, value: String(rated) },
      ...RATINGS.filter(r => tally[r.key]).map(r => ({ label: ui[r.key], value: String(tally[r.key]) })),
      ...(date ? [{ label: ui.nextDue, value: new Date(date).toLocaleDateString(language) }] : []),
    ]} />;
  }
  return <View style={s.wrap}>
    {!!lesson.recallInstructions[language] && <AppText tone="secondary">{lesson.recallInstructions[language]}</AppText>}
    <View style={s.head}>
      <AppText variant="label" style={s.green}>{all ? ui.all : ui.dueOnly}</AppText>
      <AppText variant="caption">{at + 1} / {deck.length}</AppText>
    </View>
    <ProgressBar value={at / deck.length} accessibilityLabel={ui.progress} />
    <PremiumCard style={{ ...s.card, ...s.flash }}>
      {'kind' in card && <AppText variant="caption" style={s.kind}>{ui[(card as { kind: 'grammar' | 'vocabulary' }).kind]}</AppText>}
      <AppText variant="headline" center>{card[language]}</AppText>
      {visible ? <>
        <View style={s.rule} />
        <GermanText center variant="display" style={s.green}>{card.de}</GermanText>
        {'audio' in card && typeof card.audio === 'string' && <Track path={card.audio} />}
      </> : <SecondaryButton label={ui.reveal} onPress={() => reveal(true)} />}
    </PremiumCard>
    {visible && <View style={s.ratings}>
      {RATINGS.map(r => <Pressable key={r.key} accessibilityRole="button" disabled={busy}
        accessibilityState={{ disabled: busy }} onPress={() => void rate(r.key)}
        style={({ pressed }) => [s.rating, { backgroundColor: r.color }, pressed && { opacity: 0.8 }]}>
        <AppText variant="label" center style={s.ratingText}>{ui[r.key]}</AppText>
      </Pressable>)}
    </View>}
    {error && <AppText>{ui.unavailable}</AppText>}
  </View>;
}

const s = StyleSheet.create({
  wrap: { gap: 12 },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  card: { gap: 12, backgroundColor: '#FFF9EB', borderColor: '#D9C096', borderRadius: 22 },
  flash: { minHeight: 220, justifyContent: 'center' },
  kind: { alignSelf: 'center', color: '#967341' },
  rule: { height: 1, backgroundColor: '#E3D0AC', marginHorizontal: 30 },
  green: { color: '#244638' },
  ratings: { flexDirection: 'row', gap: 8 },
  rating: { flex: 1, minHeight: 52, borderRadius: 16, justifyContent: 'center', paddingHorizontal: 4 },
  ratingText: { color: '#FFF9EE' },
});
