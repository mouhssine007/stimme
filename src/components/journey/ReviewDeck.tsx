import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, GermanText } from '@/components/ui';
import { flashcardId } from '@/utils/ids';
import { rateCard } from '@/repositories/practiceRepository';
import type { StudyProps } from './Study';
import { CompletionCard } from './Completion';
import { engineLabels } from './engineLabels';
import { Track } from './AudioTools';
import { ModuleArt } from './ModuleArt';
import { C, Sheet, SideArrows, WineButton } from './ModuleKit';

type Rating = 'again' | 'hard' | 'good' | 'easy';
const RATINGS: { key: Rating; color: string }[] = [
  { key: 'again', color: '#A8463F' }, { key: 'hard', color: '#B08A4A' },
  { key: 'good', color: '#C29A55' }, { key: 'easy', color: '#244638' },
];
type Row = { next: number; step: number; state: string };

/**
 * Wiederholung: due queue → active recall → Again/Hard/Good/Easy. Scheduling
 * is the documented step ladder in practiceRepository.rateCard (offsets from
 * the lesson, default 1·3·7·14·30 days). Every number shown is read from
 * flashcard_reviews or counted in this session.
 */
export function ReviewDeck({ lesson, language }: StudyProps) {
  return <CardDeck language={language} cards={lesson.learning?.reviews ?? lesson.flashcards} offsets={lesson.reviewOffsetsDays} instructions={lesson.recallInstructions[language]}/>;
}
export function CardDeck({ language, cards, offsets=[1,3,7,14,30], instructions, independent=false }: {
  language: StudyProps['language']; cards: {de:string;en:string;ar:string;audio?:string;id?:string}[]; offsets?:number[]; instructions?:string; independent?:boolean
}) {
  const ui = engineLabels[language];
  const db = useSQLiteContext();
  const [rows, setRows] = useState<Record<string, Row>>();
  const [at, move] = useState(0);
  const [visible, reveal] = useState(false);
  const [all, switchMode] = useState(false);
  const [date, setDate] = useState(0);
  const [busy, disable] = useState(false);
  const [error, fail] = useState(false);
  const [tally, count] = useState<Record<Rating, number>>({ again: 0, hard: 0, good: 0, easy: 0 });
  const [now] = useState(Date.now);
  useEffect(() => {
    void db.getAllAsync<{ flashcard_id: string; next_review_at: number; step_index: number; review_state: string }>(
      'SELECT flashcard_id,next_review_at,step_index,review_state FROM flashcard_reviews')
      .then(items => setRows(Object.fromEntries(items.map(i => [i.flashcard_id,
        { next: i.next_review_at, step: i.step_index, state: i.review_state }])))).catch(() => fail(true));
  }, [db]);

  const key = (c: { de: string; en: string; id?:string }) => independent && c.id ? 'vocabulary:'+c.id : flashcardId(c.de, c.en);
  // `rows` is read once per session, so rated cards do not drop out of the queue mid-session.
  const deck = rows ? cards.filter(c => all || (rows[key(c)]?.next ?? 0) <= now) : [];
  const top = offsets.length - 1;
  const stats = rows ? {
    due: cards.filter(c => (rows[key(c)]?.next ?? 0) <= now).length,
    review: cards.filter(c => rows[key(c)] && rows[key(c)]!.next > now).length,
    mastered: cards.filter(c => rows[key(c)]?.state === 'remembered' && rows[key(c)]!.step >= top).length,
  } : undefined;
  const card = deck[at];
  const rated = tally.again + tally.hard + tally.good + tally.easy;
  async function rate(rating: Rating) {
    if (!card || busy) return;
    disable(true);
    try {
      const due = await rateCard(db, card, offsets, rating !== 'again', rating, independent ? key(card) : undefined);
      setDate(due);
      count(prev => ({ ...prev, [rating]: prev[rating] + 1 }));
      move(at + 1);
      reveal(false);
      fail(false);
    } catch { fail(true); }
    finally { disable(false); }
  }
  if (!rows || !stats) return error ? <AppText>{ui.unavailable}</AppText> : <AppText>{ui.loading}</AppText>;
  const tiles = <View style={s.tiles}>
    {([[stats.due, ui.dueToday, C.wine], [stats.review, ui.inReview, C.ink], [stats.mastered, ui.mastered, C.green]] as const)
      .map(([n, label, color]) => <View key={label} style={s.tile}>
        <AppText variant="display" center style={[s.tileNumber, { color }]}>{n}</AppText>
        <AppText variant="caption" center>{label}</AppText>
      </View>)}
  </View>;
  if (!card) {
    if (!rated) return <>
      {tiles}
      <Sheet>
        <AppText variant="headline" style={s.green}>{ui.empty}</AppText>
        <AppText tone="secondary">{ui.reviewEmptyHint}</AppText>
        {!all && !!cards.length && <WineButton tone="green" label={ui.all} onPress={() => { switchMode(true); move(0); }} />}
      </Sheet>
    </>;
    return <CompletionCard kind="review" language={language} lines={[
      { label: ui.cardsRated, value: String(rated) },
      ...RATINGS.filter(r => tally[r.key]).map(r => ({ label: ui[r.key], value: String(tally[r.key]) })),
      ...(date ? [{ label: ui.nextDue, value: new Date(date).toLocaleDateString(language) }] : []),
    ]} />;
  }
  const illustration = 'illustration' in card && typeof card.illustration === 'string' ? card.illustration : undefined;
  return <View style={s.wrap}>
    {tiles}
    {!!instructions && <AppText tone="secondary">{instructions}</AppText>}
    <View>
      <Sheet style={s.flash}>
        <AppText variant="caption" center style={s.kind}>
          {'kind' in card ? ui[(card as { kind: 'grammar' | 'vocabulary' }).kind] + ' · ' : ''}{all ? ui.all : ui.dueOnly} · {'\u2066'}{at + 1} / {deck.length}{'\u2069'}
        </AppText>
        {illustration && <View style={{ alignItems: 'center' }}><ModuleArt name={illustration} width={200} height={130} /></View>}
        <GermanText center variant="display" style={s.word}>{card.de}</GermanText>
        {'audio' in card && typeof card.audio === 'string' && <Track compact path={card.audio} />}
        {visible ? <AppText variant="headline" center style={s.meaning}>{card[language]}</AppText>
          : <WineButton tone="green" label={ui.reveal} onPress={() => reveal(true)} />}
      </Sheet>
      <SideArrows language={language} onPrevious={at > 0 ? () => { move(at - 1); reveal(false); } : undefined}
        onNext={deck[at + 1] ? () => { move(at + 1); reveal(false); } : undefined} />
    </View>
    {visible && <View style={s.ratings}>
      {RATINGS.map(r => <Pressable key={r.key} accessibilityRole="button" disabled={busy}
        accessibilityState={{ disabled: busy }} onPress={() => void rate(r.key)}
        style={({ pressed }) => [s.rating, { backgroundColor: r.color }, pressed && { opacity: 0.85 }]}>
        <AppText variant="label" center style={s.ratingText}>{ui[r.key]}</AppText>
      </Pressable>)}
    </View>}
    {error && <AppText>{ui.unavailable}</AppText>}
  </View>;
}

const s = StyleSheet.create({
  wrap: { gap: 12 },
  tiles: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, backgroundColor: C.paper, borderRadius: 18, borderWidth: 1, borderColor: C.line, paddingVertical: 10, paddingHorizontal: 4 },
  tileNumber: { fontSize: 28, lineHeight: 36 },
  flash: { minHeight: 260, justifyContent: 'center', marginHorizontal: 6 },
  kind: { color: C.gold },
  word: { color: C.ink, fontSize: 36, lineHeight: 46 },
  meaning: { color: C.ink },
  green: { color: C.green },
  ratings: { flexDirection: 'row', gap: 8 },
  rating: { flex: 1, minHeight: 58, borderRadius: 18, justifyContent: 'center', paddingHorizontal: 4 },
  ratingText: { color: '#FFF9EE', fontSize: 16 },
});
