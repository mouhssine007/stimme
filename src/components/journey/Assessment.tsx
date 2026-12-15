import { VoiceManager } from '@/features/fritz/VoiceManager';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSQLiteContext, type SQLiteDatabase } from 'expo-sqlite';
import { useTranslation } from 'react-i18next';
import type { LucideIcon } from 'lucide-react-native';
import BookOpen from 'lucide-react-native/icons/book-open';
import Headphones from 'lucide-react-native/icons/headphones';
import ListChecks from 'lucide-react-native/icons/list-checks';
import Mic from 'lucide-react-native/icons/mic';
import PenLine from 'lucide-react-native/icons/pen-line';
import Play from 'lucide-react-native/icons/play';
import { AppText, GermanText, ProgressBar } from '@/components/ui';
import { C, Sheet, WineButton } from './ModuleKit';
import { answeredCount, assessmentOutcome, grade, legacyMastery, modules, SKILLS, type Skill } from '@/features/curriculum/engine';
import { FritzController } from '@/features/fritz/FritzController';
import { isAssessmentDay } from '@/features/curriculum/framework';
import type { Question } from '@/schemas/learning';
import { writeRecord } from '@/repositories/learningRecords';
import { CompletionCard, type ResultLine } from './Completion';
import { QuestionCard } from './QuestionCard';
import { Notebook, Speaking } from './Skills';
import type { StudyProps } from './Study';
import { engineLabels } from './engineLabels';

/** Skill section names are German exam vocabulary and stay German in every UI language. */
const GERMAN: Record<Skill, string> = {
  listening: 'Hören', reading: 'Lesen', writing: 'Schreiben', speaking: 'Sprechen', language: 'Sprachbausteine',
};
const clock = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const now = () => Date.now();

async function saveAttempt(db: SQLiteDatabase, id: string, payload: object) {
  await writeRecord(db, id, { ...payload, submittedAt: now() });
}

/**
 * Daily mastery check and weekly assessment (Days 7, 14 … 70). Everything is
 * driven by `learning.mastery` (or the v1.0.0 multiple-choice items). Only
 * objective items are scored; writing and speaking stay "Not assessed".
 */
export function Assessment({ lesson, language, onResult }: StudyProps & {
  onResult?: (passed: boolean, answers: Record<string, number>) => void;
}) {
  const ui = engineLabels[language];
  const { t } = useTranslation();
  const db = useSQLiteContext();
  const spec = lesson.learning?.mastery;
  const weekly = isAssessmentDay(lesson.day);
  const questions: Question[] = useMemo(() => {
    const list = spec?.questions ?? legacyMastery(lesson);
    // Weekly papers run section by section: Hören, Lesen, then language items.
    return weekly ? [...list].sort((a, b) => SKILLS.indexOf(a.skill) - SKILLS.indexOf(b.skill)) : list;
  }, [spec, lesson, weekly]);
  const [index, jump] = useState(-1);
  const [responses, answer] = useState<Record<string, string[]>>({});
  const [writing, setWriting] = useState('');
  const [speech, setSpeech] = useState('');
  const [submitted, finish] = useState(false);
  const [error, fail] = useState(false);
  const [busy, wait] = useState(false);
  const [until, setUntil] = useState(0);
  const [seconds, tick] = useState(0);
  const [attempt, newAttempt] = useState(0);
  const limit = spec?.durationSeconds;
  const count = questions.length + Number(!!spec?.writing) + Number(!!spec?.speaking);
  const current = questions[index];
  const answered = answeredCount(questions, responses) + Number(!!writing) + Number(!!speech);
  const outcome = assessmentOutcome(questions, responses, {
    minimumPercent: spec?.minimumPercent, requireHumanReview: spec?.requireHumanReview,
    writing: !!spec?.writing, speaking: !!spec?.speaking,
  });
  const missed = questions.filter(q => !grade(q, responses[q.id] ?? []));
  const expired = !!until && seconds <= 0;
  const sectionSkill: Skill | 'writingTask' | 'speakingTask' = current ? current.skill
    : index === questions.length && spec?.writing ? 'writingTask' : 'speakingTask';
  const previousSkill = index > 0 ? questions[index - 1]?.skill : undefined;
  useEffect(() => {
    if (!until || submitted) return;
    const timer = setInterval(() => tick(Math.max(0, Math.ceil((until - now()) / 1000))), 500);
    return () => clearInterval(timer);
  }, [until, submitted]);

  async function submit() {
    const audioEpoch = VoiceManager.generation;
    if (busy) return;
    wait(true);
    try {
      await saveAttempt(db, 'assessment:' + lesson.id + ':' + attempt, {
        responses, writing, speech, outcome, weekly,
      });
      const selected = Object.fromEntries(questions.map(q => [q.id, q.options?.indexOf(responses[q.id]?.[0] ?? '') ?? -1]));
      onResult?.(outcome.status === 'passed' || outcome.status === 'recorded', selected);
      finish(true);
      fail(false);
      if (audioEpoch === VoiceManager.generation) FritzController.emit('assessmentComplete');
    } catch { fail(true); }
    finally { wait(false); }
  }
  function start() {
    const at = now();
    newAttempt(at); jump(0); tick(limit ?? 0); setUntil(limit ? at + limit * 1000 : 0);
  }

  if (!count) return <AppText>{ui.emptyModule}</AppText>;

  const icons: Record<Skill, LucideIcon> = { listening: Headphones, reading: BookOpen, writing: PenLine, speaking: Mic, language: ListChecks };
  const minutes = limit ? Math.round(limit / 60) : modules(lesson).find(m => m.section === 'mastery')?.minutes;
  if (index === -1) return <>
    <Sheet>
      <AppText variant="display" center style={s.dayTitle}>
        {weekly ? ui.assessment : ui.dayAssessment.replace('{{day}}', String(lesson.day))}</AppText>
      <AppText center tone="secondary">{spec?.instructions[language] ?? lesson.exercises.instructions.multipleChoice[language]}</AppText>
      {weekly && <AppText center variant="small" tone="secondary">{ui.weeklyIntro}</AppText>}
      {outcome.skills.filter(sk => sk.tasks || (weekly && sk.skill !== 'language' && sk.total)).map(sk => {
        const Glyph = icons[sk.skill];
        return <View key={sk.skill} style={s.skill}>
          <Glyph size={34} color={C.ink} strokeWidth={1.5} />
          <View style={s.flex}>
            <AppText variant="label" style={s.skillName}>{ui[sk.skill]}</AppText>
            {weekly && <GermanText variant="caption" style={{ color: C.gold }}>{GERMAN[sk.skill]}</GermanText>}
            <AppText variant="small" tone="secondary">
              {sk.total ? ui.questionsN.replace('{{count}}', String(sk.total))
                : sk.tasks ? ui.tasksN.replace('{{count}}', String(sk.tasks)) + ' · ' + ui.unassessed : ui.comingSoon}
            </AppText>
          </View>
        </View>;
      })}
      {!!minutes && <AppText variant="label" center>{ui.durationApprox.replace('{{count}}', String(minutes))}</AppText>}
      {spec?.minimumPercent !== undefined && <AppText center variant="small">{ui.minimum} · {spec.minimumPercent}%</AppText>}
      <AppText variant="caption" center tone="secondary">{ui.notOfficial}</AppText>
    </Sheet>
    <WineButton icon={Play} label={ui.startExam} onPress={start} />
  </>;

  if (submitted) {
    const status = { passed: ui.passed, notPassed: ui.notPassed, recorded: ui.recorded, pending: ui.pending }[outcome.status];
    const lines: ResultLine[] = [
      ...(outcome.total ? [{ label: ui.score, value: `${outcome.correct} / ${outcome.total} · ${outcome.percent}%` }] : []),
      ...outcome.skills.filter(sk => sk.tasks).map((sk): ResultLine => ({
        label: GERMAN[sk.skill] + ' · ' + ui[sk.skill],
        value: sk.state === 'scored' ? `${sk.correct} / ${sk.total}` : ui.unassessed,
        tone: sk.state === 'scored' ? (sk.correct === sk.total ? 'good' : 'warn') : 'muted',
      })),
      ...(spec?.minimumPercent !== undefined ? [{ label: ui.minimum, value: spec.minimumPercent + '%' }] : []),
      { label: ui.result, value: status, tone: outcome.status === 'passed' ? 'good' : outcome.status === 'notPassed' ? 'warn' : 'muted' },
    ];
    return <>
      <CompletionCard kind={weekly ? 'weekly' : 'mastery'} language={language} lines={lines}
        encouraging={outcome.status !== 'passed'} subtitle={ui.notOfficial}>
        {outcome.status === 'pending' && <AppText center>{ui.pendingHint}</AppText>}
        {(spec?.writing || spec?.speaking) && <AppText center tone="secondary">{ui.notAssessedHint}</AppText>}
      </CompletionCard>
      {missed.length > 0 && <AppText variant="headline" style={s.heading}>{ui.revision}</AppText>}
      {missed.map(q => <QuestionCard key={q.id} q={q} language={language} exam submitted value={responses[q.id]} />)}
      {spec?.writing && <Notebook task={spec.writing} lesson={lesson} language={language} exam submitted />}
      {spec?.speaking && <Speaking task={spec.speaking} lesson={lesson} language={language} exam submitted />}
      {spec?.retry !== false && <WineButton tone="cream" label={ui.retry} onPress={() => {
        finish(false); answer({}); jump(-1); setUntil(0); setWriting(''); setSpeech('');
      }} />}
    </>;
  }

  return <>
    <View style={s.row}>
      <AppText variant="label" style={s.flex}>{ui.question} {index + 1} / {count}</AppText>
      {!!limit && <AppText variant="label" accessibilityLiveRegion="polite" style={seconds < 60 ? s.warn : undefined}>
        {ui.time} · {clock(seconds)}</AppText>}
    </View>
    <ProgressBar value={answered / count} accessibilityLabel={ui.progress} />
    {weekly && (index === 0 || sectionSkill !== previousSkill) && <View style={s.section}>
      <AppText variant="caption">{ui.skillSection}</AppText>
      <GermanText variant="headline" style={s.german}>
        {sectionSkill === 'writingTask' ? GERMAN.writing : sectionSkill === 'speakingTask' ? GERMAN.speaking : GERMAN[sectionSkill]}
      </GermanText>
    </View>}
    {!expired && <>
      {current ? <QuestionCard key={current.id} q={current} language={language} exam value={responses[current.id]}
        onChange={value => answer(prev => ({ ...prev, [current.id]: value }))} /> :
        index === questions.length && spec?.writing ?
          <Notebook lesson={lesson} language={language} task={spec.writing} exam onResponse={setWriting} /> :
          <Speaking lesson={lesson} language={language} task={spec?.speaking} exam onResponse={setSpeech} />}
      <View style={s.row}>
        <WineButton tone="cream" label={ui.previous} disabled={index === 0} onPress={() => jump(index - 1)} />
        <WineButton tone="cream" label={ui.next} disabled={index >= count - 1} onPress={() => jump(index + 1)} />
      </View>
    </>}
    {error && <AppText>{t('learn.saveError')}</AppText>}
    <AppText variant="caption" center>{ui.answered} · {answered} / {count}</AppText>
    <WineButton label={ui.submit} loading={busy} disabled={!expired && answered !== count} onPress={() => void submit()} />
  </>;
}

const s = StyleSheet.create({
  dayTitle: { color: C.wine, fontSize: 28, lineHeight: 36 },
  skill: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 14, borderRadius: 18, borderWidth: 1, borderColor: C.line, backgroundColor: '#FFFDF6' },
  skillName: { fontSize: 17, color: C.ink },
  heading: { color: '#244638' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  flex: { flex: 1 },
  german: { color: '#244638' },
  warn: { color: '#863D40' },
  section: { padding: 12, borderRadius: 16, backgroundColor: '#F3E7CC', borderWidth: 1, borderColor: '#CDB080' },
});
