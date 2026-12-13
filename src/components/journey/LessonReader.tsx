import { engineLabels } from './engineLabels';
import { ModuleBody } from './ModuleBody';
import { CompletionCard } from './Completion';
import { moduleAvailable } from '@/features/curriculum/engine';
import { FritzController } from '@/features/fritz/FritzController';
import { nextPart, results, type Responses } from '@/features/curriculum/practice';
import { A1_TOTAL_DAYS, dayPlan } from '@/features/curriculum/framework';
import { readAnswers, saveSection } from '@/repositories/practiceRepository';
import { Artwork } from './Artwork';
import { ChoiceQuestion, Listening, Prompt, Recall, Reveal, Writing } from './PracticeActivities';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText, GermanText, PrimaryButton, SecondaryButton } from '@/components/ui';
import type { Lesson, Trilingual } from '@/schemas/lesson';

type Props = {
  lesson: Lesson;
  version: string;
  language: 'en' | 'ar';
  started: boolean;
  review: boolean;
  exam: boolean;
  sections: string[];
  onSaved: () => void;
  onClose: () => void;
};

function Content({ lesson: l, language: lang, section, answers, choose }: Pick<Props, 'lesson' | 'language'> & {
  answers: Responses; choose: (id: string, option: number) => void;
  section: Lesson['schedule'][number]['section'];
}) {
  const { t } = useTranslation();
  const pairs = (items: Trilingual[]) => items.map((item, i) => (
    <Reveal key={i} item={item} language={lang} />
  ));
  switch (section) {
    case 'orientation':
      return <><AppText>{l.objectives[lang]}</AppText><AppText>{l.orientation.explanation[lang]}</AppText>
        {pairs([...l.orientation.falseFriends, ...l.orientation.cognates])}</>;
    case 'pronunciation':
      return <><AppText>{l.alphabetExplanation[lang]}</AppText>
        <GermanText>{l.alphabet.map(a => [a, l.alphabetNames[a]].filter(Boolean).join(' · ')).join('   ')}</GermanText>
        {l.pronunciation.map((p, i) => <View key={i}><GermanText>{p.pattern} · {p.examples.join(', ')}</GermanText>
          <AppText>{p.explanation[lang]}</AppText></View>)}<AppText>{l.pronunciationNotes[lang]}</AppText></>;
    case 'vocabulary':
      return <><AppText>{l.vocabularyExplanation[lang]}</AppText>{pairs(l.vocabulary)}
        {l.nouns.map((n, i) => <View key={i}><GermanText>{n.article} {n.singular} · {n.plural}</GermanText>
          <AppText>{n.meaning[lang]}</AppText></View>)}</>;
    case 'grammar':
      return <><AppText>{l.grammar.explanation[lang]}</AppText>{pairs(l.grammar.pronouns)}
        {Object.entries(l.grammar.sein).map(([k, v]) => <GermanText key={k}>{k} · {v}</GermanText>)}
        <AppText>{l.grammar.register[lang]}</AppText>{pairs(l.grammar.examples)}<AppText>{l.grammar.patternNote[lang]}</AppText></>;
    case 'reading':
      return <><GermanText>{l.reading.title.de}</GermanText><AppText>{l.reading.instructions[lang]}</AppText>
        {l.dialogue.map((line, i) => <Reveal key={i} item={{ ...line, de: line.speaker + ' · ' + line.de }} language={lang} />)}
        {l.reading.questions.map((q, i) => <Prompt key={i} prompt={q.question[lang]} answer={q.answer} />)}</>;
    case 'listeningSpeaking':
      return <><AppText>{l.listeningInstructions[lang]}</AppText>
        {l.listening.map(item => <Listening key={item.id} item={item} language={lang} />)}
        <AppText variant="headline">{t('practice.speaking')}</AppText>
        <AppText>{l.speakingInstructions[lang]}</AppText>
        <AppText variant="label">{t('practice.aloud')}</AppText>
        {pairs([...l.speaking, ...l.speakingPrompts])}</>;
    case 'exercises': {
      const e = l.exercises;
      return <><AppText>{e.instructions.sentenceOrder[lang]}</AppText>
        {e.sentenceOrder.map((q, i) => <Prompt key={i} german prompt={q.tokens.join(' / ')} answer={q.answer} />)}
        <AppText>{e.instructions.translation[lang]}</AppText>
        {e.translation.map((q, i) => <Prompt key={i} prompt={q[lang]} answer={q.de} />)}
        <AppText>{e.instructions.correction[lang]}</AppText>
        {e.correction.map((q, i) => <Prompt key={i} german feedback={q.feedback[lang]} prompt={q.incorrect} answer={q.answer} />)}
        <AppText>{e.instructions.multipleChoice[lang]}</AppText>
        {e.multipleChoice.map(q => <ChoiceQuestion key={q.id} question={q} language={lang}
          value={answers[q.id]} choose={option => choose(q.id, option)} />)}
        <Writing lesson={l} language={lang} /></>;
    }
    case 'recall':
      return <><AppText>{l.recallInstructions[lang]}</AppText><Recall lesson={l} language={lang} /></>;
    default:
      // v1.1 modules scheduled one by one use the shared renderers.
      return moduleAvailable(l, section) ? <ModuleBody lesson={l} language={lang} section={section} />
        : <AppText>{engineLabels[lang].emptyModule}</AppText>;
  }
}

export function LessonReader({ lesson, version, sections, language, started, review, exam, onSaved, onClose }: Props) {
  const db = useSQLiteContext();
  const { t } = useTranslation();
  const [index, setIndex] = useState<number | null>(null);
  const [finished, setFinished] = useState(sections);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [answers, setAnswers] = useState<Responses>({});
  const [startedAt] = useState(Date.now);
  const [complete, setComplete] = useState(false);
  const total = lesson.schedule.length;
  const part = lesson.schedule[index ?? 0]!;
  const last = index === total - 1;
  const score = results(lesson, answers);
  const needsAnswers = !review && index !== null && part.section === 'exercises' && !score.ready;

  async function advance() {
    if (busy || needsAnswers) return;
    setBusy(true);
    setError(false);
    try {
      const response = index === null ? await readAnswers(db, lesson, version) : answers;
      if (index === null) setAnswers(response);
      if (review) {
        if (last) setComplete(true);
        else setIndex((index ?? -1) + 1);
        return;
      }
      const ids = index === null ? finished : [...new Set([...finished, part.section])];
      const next = nextPart(lesson, ids);
      await saveSection(db, lesson, version, ids, next, response, startedAt);
      setFinished(ids);
      onSaved();
      if (next < 0) {
        setComplete(true);
        FritzController.emit(exam ? 'assessmentComplete' : 'lessonComplete');
      } else {
        if (index === null) FritzController.emit('lessonStart');
        setIndex(next);
      }
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const warning = error && <AppText accessibilityLiveRegion="polite">{t('learn.saveError')}</AppText>;
  if (index === null && !complete) return <>
    {warning}
    <PrimaryButton disabled={busy} onPress={() => void advance()}
      label={engineLabels[language][review ? 'review' : started ? 'continue' : exam ? 'startExam' : 'start']} />
  </>;
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: '#F5F0E4' }}>
        <ScrollView key={complete ? 'done' : index} keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 18, gap: 16 }}>
          <SecondaryButton label={t('actions.close')} onPress={onClose} />
          {!complete && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14,
            backgroundColor: '#FFF9EB', borderRadius: 20, borderWidth: 1, borderColor: '#967341' }}>
            {<View style={{ width: 72, height: 62, borderRadius: 14, overflow: 'hidden' }}>
                <Artwork week={lesson.week} lesson={lesson} exam={exam} category={dayPlan[lesson.day - 1]?.category} />
              </View>}
            <View style={{ flex: 1 }}>
              <AppText variant="caption">{t('learn.dayN', { day: lesson.day })} · {lesson.title[language]}</AppText>
              <AppText variant="headline" accessibilityRole="header">
                {complete ? t(exam ? 'practice.results' : 'practice.done') : t(`learn.section.${part.section}`)}
              </AppText>
              {!complete && <AppText variant="small">{t('learn.part', { n: (index ?? 0) + 1, total })} · {t('learn.minutes', { count: part.minutes })}</AppText>}
            </View>
          </View>}
          {complete ? <>
            <CompletionCard language={language} kind={exam ? 'weekly' : lesson.day === A1_TOTAL_DAYS && !review ? 'milestone' : 'lesson'}
              subtitle={lesson.title.de} lines={[
                { label: t('practice.sections'), value: `${total} / ${total}` },
                ...(score.total > 0 && score.ready ? [{ label: t('practice.correctCount'), value: `${score.correct} / ${score.total}` }] : []),
              ]} />
            {score.total > 0 && score.ready && <>
              {score.missed.length > 0 && <AppText variant="label">{t('practice.revise')}</AppText>}
              {score.missed.map(q => <View key={q.id}>
                <AppText>{q.question[language]}</AppText><GermanText>{q.options[q.correctIndex]}</GermanText>
                <AppText>{q.feedback[language]}</AppText>
              </View>)}
            </>}
            <AppText>{t('practice.self')}</AppText>
            <PrimaryButton label={t('actions.close')} onPress={onClose} />
          </> : <>
            <Content lesson={lesson} language={language} section={part.section} answers={answers}
              choose={(id, option) => setAnswers(prev => ({ ...prev, [id]: option }))} />
            {warning}
            {needsAnswers && <AppText>{t('practice.answerFirst')}</AppText>}
            {index !== null && index > 0 && <SecondaryButton disabled={busy} label={t('learn.previous')} onPress={() => setIndex(index - 1)} />}
            <PrimaryButton disabled={busy || needsAnswers} onPress={() => void advance()} label={t(review ?
              (last ? 'learn.close' : 'learn.next') : last ? (exam ? 'learn.finishExam' : 'learn.finish') : 'learn.mark')} />
          </>}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
