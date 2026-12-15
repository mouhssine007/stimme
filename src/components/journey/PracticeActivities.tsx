import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, GermanText, PrimaryButton, SecondaryButton, TextField } from '@/components/ui';
import { FritzController } from '@/features/fritz/FritzController';
import { VoiceManager } from '@/features/fritz/VoiceManager';
import { rateCard } from '@/repositories/practiceRepository';
import { flashcardId } from '@/utils/ids';
import type { Lesson, Trilingual } from '@/schemas/lesson';

type Language = 'en' | 'ar';

export function Prompt({ prompt, answer, feedback, german }: {
  prompt: string; answer: string; feedback?: string; german?: boolean;
}) {
  const [shown, reveal] = useState(false);
  const { t } = useTranslation();
  return <View style={styles.panel}>
    {german ? <GermanText>{prompt}</GermanText> : <AppText>{prompt}</AppText>}
    <TextField label={t('practice.answer')} style={styles.field} autoCorrect={false} />
    {shown ? <><GermanText>{answer}</GermanText>{feedback && <AppText>{feedback}</AppText>}</> :
      <SecondaryButton label={t('learn.reveal')} onPress={() => reveal(true)} />}
  </View>;
}

export function ChoiceQuestion({ question: q, language, value, choose }: {
  question: Lesson['exercises']['multipleChoice'][number]; language: Language;
  value?: number; choose: (option: number) => void;
}) {
  const { t } = useTranslation();
  return <View style={styles.panel}>
    <AppText variant="label">{q.question[language]}</AppText>
    {q.options.map((text, index) => (
      <Pressable key={index} accessibilityRole="radio" accessibilityState={{ checked: value === index, disabled: value !== undefined }}
        style={[styles.option, value === index && styles.chosen, value !== undefined && index === q.correctIndex && styles.right]}
        disabled={value !== undefined} onPress={() => {
          choose(index);
          FritzController.emit(index === q.correctIndex ? 'answerCorrect' : 'answerIncorrect');
        }}>
        <GermanText>{text}</GermanText>
      </Pressable>
    ))}
    {value !== undefined && <View accessibilityLiveRegion="polite">
      <AppText variant="label">{t(value === q.correctIndex ? 'practice.correct' : 'practice.revise')}</AppText>
      <GermanText>{q.options[q.correctIndex]}</GermanText>
      <AppText>{q.feedback[language]}</AppText>
    </View>}
  </View>;
}

export function Listening({ item, language }: { item: Lesson['listening'][number]; language: Language }) {
  const [shown, show] = useState(false);
  const [failed, fail] = useState(false);
  const { t } = useTranslation();
  const source = item.audio;
  const [owner] = useState(()=>Symbol('listening'));
  useLayoutEffect(() => () => VoiceManager.stop(owner), [owner,source]);
  return <View style={styles.panel}>
    {source.type === 'file' ? <SecondaryButton label={t('practice.play')} onPress={async () => {
      fail(false);
      try {
        const played = await VoiceManager.play({ kind: 'content', path: source.url }, { enabled: true, owner });
        fail(!played);
      } catch { fail(true); }
    }} /> : <AppText variant="small">{t('practice.script')}</AppText>}
    {failed && <AppText>{t('practice.noAudio')}</AppText>}
    <SecondaryButton label={t(shown ? 'practice.hide' : 'practice.show')} onPress={() => show(!shown)} />
    {shown && <><GermanText>{item.transcript.de}</GermanText><AppText>{item.transcript[language]}</AppText></>}
    {item.questions.map((q, i) => <Prompt key={i} prompt={q.question[language]} answer={q.answer} />)}
  </View>;
}

export function Reveal({ item, language }: { item: Trilingual; language: Language }) {
  const [visible, setVisible] = useState(false);
  const { t } = useTranslation();
  return <Pressable style={styles.panel} accessibilityRole="button" accessibilityState={{ expanded: visible }}
    onPress={() => setVisible(!visible)}>
    <GermanText>{item.de}</GermanText>
    <AppText variant="small">{visible ? item[language] : t('practice.translate')}</AppText>
  </Pressable>;
}

export function Recall({ lesson, language }: { lesson: Lesson; language: Language }) {
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const [deck, setDeck] = useState(lesson.flashcards);
  const [at, setAt] = useState(0);
  const [shown, show] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    void db.getAllAsync<{ flashcard_id: string }>('SELECT flashcard_id FROM flashcard_reviews WHERE next_review_at<=?', Date.now())
      .then(rows => {
        if (!active) return;
        const ids = new Set(rows.map(row => row.flashcard_id));
        const due = (c: Trilingual) => Number(ids.has(flashcardId(c.de, c.en)));
        setDeck([...lesson.flashcards].sort((a,b) => due(b) - due(a)));
      }).catch(() => { if (active) setError(true); }).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [lesson, db]);
  const card = deck[at];
  if (!ready) return <AppText>{t('learn.loading')}</AppText>;
  if (!card) return deck.length ? <AppText>{t('practice.saved')}</AppText> : null;
  async function rate(remembered: boolean) {
    if (!card || busy) return;
    setBusy(true);
    try {
      await rateCard(db, card, lesson.reviewOffsetsDays, remembered);
      setError(false);
      show(false);
      setAt(at + 1);
    } catch { setError(true); }
    finally { setBusy(false); }
  }
  return <View style={styles.panel}>
    <AppText variant="caption">{at + 1} / {deck.length}</AppText>
    <AppText variant="headline" center>{card[language]}</AppText>
    {error && <AppText>{t('learn.saveError')}</AppText>}
    {shown ? <>
      <GermanText center>{card.de}</GermanText>
      <PrimaryButton disabled={busy} label={t('practice.remembered')} onPress={() => void rate(true)} />
      <SecondaryButton disabled={busy} label={t('practice.repeat')} onPress={() => void rate(false)} />
    </> : <SecondaryButton label={t('learn.reveal')} onPress={() => show(true)} />}
  </View>;
}

export function Writing({ lesson, language }: { lesson: Lesson; language: Language }) {
  const { t } = useTranslation();
  const [shown, show] = useState(false);
  return <View style={styles.panel}>
    <AppText variant="headline">{t('practice.writing')}</AppText>
    <AppText>{lesson.exercises.writing[language]}</AppText>
    <TextField label={t('practice.text')} multiline style={[styles.field, { minHeight: 132 }]} />
    <SecondaryButton label={t('practice.compare')} onPress={() => show(!shown)} />
    {shown && lesson.exercises.writingModel.map((line, i) => <GermanText key={i}>{line.de}</GermanText>)}
  </View>;
}

const styles = StyleSheet.create({
  panel: { backgroundColor: '#FFF9EB', borderRadius: 18, padding: 14, borderWidth: 1, borderColor: '#E3D0AC', gap: 12 },
  field: { writingDirection: 'ltr', textAlign: 'left', fontFamily: 'Manrope_400Regular' },
  option: { minHeight: 48, justifyContent: 'center', borderRadius: 12, padding: 10, borderWidth: 1, borderColor: '#967341' },
  chosen: { backgroundColor: '#F7DFDC', borderColor: '#863D40' },
  right: { backgroundColor: '#E3EEDB', borderColor: '#244638' },
});
