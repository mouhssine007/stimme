import { Segments } from './ModuleFrame';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { AppText, GermanText, PremiumCard, SecondaryButton, TextField } from '@/components/ui';
import { AnimatedFritz } from '@/components/companion';
import type { Task } from '@/schemas/learning';
import { readRecord, writeRecord } from '@/repositories/learningRecords';
import type { StudyProps } from './Study';
import { engineLabels } from './engineLabels';
import { Recorder, Track } from './AudioTools';
import { ModuleArt } from './ModuleArt';
import { QuestionCard } from './QuestionCard';
import { Reveal } from './PracticeActivities';

type TaskProps = StudyProps & { task?: Task; exam?: boolean; submitted?: boolean; onResponse?: (text: string) => void };

export function Notebook({ lesson, language, task = lesson.learning?.writing, exam, submitted, onResponse }: TaskProps) {
  const ui = engineLabels[language];
  const db = useSQLiteContext();
  const id = 'writing:' + lesson.id + ':' + (task?.id ?? 'legacy');
  const [fields, setFields] = useState<string[]>([]);
  const [sent, send] = useState(false);
  const [status, notice] = useState('');
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    void readRecord(db, id, { fields: [] as string[], sent: false }).then(data => {
      if (active) { setFields(data.fields); send(data.sent); }
    }).catch(() => notice(ui.unavailable)).finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [db, id, ui]);
  const text = fields.join('\n').trim();
  const labels = task?.fields?.map(l => l[language]) ?? [ui.writing];
  const valid = labels.every((_,i) => !!fields[i]?.trim());
  async function save(submit: boolean) {
    try {
      await writeRecord(db, id, { fields, sent: submit });
      send(submit);
      notice(submit ? ui.saved : ui.savedDraft);
      if (submit) onResponse?.(text);
    } catch { notice(ui.unavailable); }
  }
  return <Segments language={language} options={['task','write','model'] as const}>
    {tab => <PremiumCard>
    {tab === 'task' && <>
    <AppText>{(task?.instructions ?? lesson.exercises.writing)[language]}</AppText>
    {task?.objectives && <AppText>{task.objectives[language]}</AppText>}
    {!exam && task?.starters?.map((line,i) => <GermanText key={i}>{line}</GermanText>)}
    {!exam && task?.hints?.map((v,i) => <Reveal key={i} item={v} language={language} />)}
    </>}
    {tab === 'write' && <>
    {labels.map((label,i) => <TextField key={i} label={label} multiline editable={ready && !submitted}
      value={fields[i] ?? ''} onChangeText={value => {
        const copy = [...fields]; copy[i] = value; setFields(copy); send(false); notice(''); onResponse?.('');
      }} style={{ minHeight: labels.length > 1 ? 58 : 155, textAlign: 'left', textAlignVertical: 'top',
        writingDirection: 'ltr', fontFamily: 'Manrope_400Regular', lineHeight: 28 }} />)}
    <AppText variant="caption">{ui.words} · {text ? text.split(/\s+/).length : 0}</AppText>
    {!submitted && <>
      <SecondaryButton disabled={!ready} label={ui.draft} onPress={() => void save(false)} />
      <SecondaryButton disabled={!valid} label={ui.check} onPress={() => void save(true)} />
    </>}
    {!!status && <AppText accessibilityLiveRegion="polite">{status}</AppText>}
    </>}
    {tab === 'model' && ((exam ? submitted : sent) ? <>
      <AppText variant="label">{ui.model} · {ui.unassessed}</AppText>
      {(task ? task.model : lesson.exercises.writingModel)?.map((v,i) => <Reveal key={i} item={v} language={language} />)}
      {task?.correction && <AppText>{task.correction[language]}</AppText>}
    </> : <AppText>{ui.required}</AppText>)}
    {task?.rubric?.map((r,i) => <AppText key={i}>{r[language]}</AppText>)}
  </PremiumCard>}
  </Segments>;
}

export function Speaking({ lesson, language, task = lesson.learning?.speaking, exam, submitted, onResponse }: TaskProps) {
  const ui = engineLabels[language];
  const [role, choose] = useState('');
  const [self, rate] = useState('');
  const lines = task?.lines ?? lesson.dialogue;
  return <Segments language={language} options={['practice','role','model'] as const}>
    {tab => <>
    <AppText>{(task?.instructions ?? lesson.speakingInstructions)[language]}</AppText>
    {task?.illustration && <ModuleArt name={task.illustration} width={180} height={126} />}
    {task?.audio && <Track path={task.audio} />}
    {tab === 'practice' && <>
      <AnimatedFritz size={118} restPose="speaking" />
      <Recorder onRecorded={onResponse} />
      <AppText variant="caption" tone="secondary">{ui.noRecordingScore}</AppText>
      {!exam && lesson.speakingPrompts.map((v,i) => <Reveal key={i} item={v} language={language} />)}
    </>}
    {tab === 'role' && !exam && <>
      <AppText variant="label">{ui.choose}</AppText>
      {[...new Set(lines.map(l => l.speaker))].map(name =>
        <SecondaryButton key={name} label={(role === name ? '✓ ' : '') + name} onPress={() => choose(name)} />)}
      {lines.map((line,i) => <View key={i} style={{ maxWidth: '94%', alignSelf: role === line.speaker ? 'flex-end' : 'flex-start',
        backgroundColor: role === line.speaker ? '#E7E6CC' : '#FFF9EB', padding: 14, borderRadius: 18, gap: 7 }}>
        <AppText variant="caption">{line.speaker}</AppText>
        <GermanText>{line.de}</GermanText>
        {task?.lines?.[i]?.audio && <Track path={task.lines[i]!.audio!} />}
      </View>)}
      <AppText variant="label">{ui.shadow}</AppText>
      {[...lesson.speaking, ...lesson.speakingPrompts].map((v,i) => <Reveal key={i} item={v} language={language} />)}
    </>}
    {tab === 'model' && (!exam || submitted) && <>
      {task?.model?.map((item,i) => <Reveal key={i} item={item} language={language} />)}
      <AppText variant="headline">{ui.self}</AppText>
      {task?.rubric?.map((line,i) => <AppText key={i}>{line[language]}</AppText>)}
      {[ui.ready, ui.more].map(label => <SecondaryButton key={label} label={(self === label ? '✓ ' : '') + label} onPress={() => rate(label)} />)}
      {!!self && <AnimatedFritz size={90} restPose="encouraging" />}
    </>}
    </>}
  </Segments>;
}

export function ListeningRoom({ lesson, language }: StudyProps) {
  const ui = engineLabels[language];
  return <Segments language={language} options={['audio','questions','transcript'] as const}>
    {tab => <>
      <AppText>{lesson.listeningInstructions[language]}</AppText>
      {lesson.learning?.tracks?.length ? lesson.learning.tracks.map(item => <PremiumCard key={item.id}>
        <AppText variant="headline">{item.title[language]}</AppText>
        {tab === 'audio' && <>
          <ModuleArt name={item.illustration ?? 'listening'} width={192} height={102} />
          <AppText>{item.instructions[language]}</AppText>
          {item.speakers?.map(s => <GermanText key={s}>{s}</GermanText>)}
        </>}
        {item.audio ? <Track path={item.audio} cues={tab === 'transcript' ? item.cues : undefined} /> : <AppText>{ui.audioScript}</AppText>}
        {tab === 'transcript' && (item.transcript ? <Reveal item={item.transcript} language={language} /> : !item.cues?.length && <AppText>{ui.unavailable}</AppText>)}
        {tab === 'questions' && (item.questions?.length ? item.questions.map(q => <QuestionCard key={q.id} q={q} language={language} />) : <AppText>{ui.unavailable}</AppText>)}
      </PremiumCard>) : lesson.listening.map((item,index) => <PremiumCard key={item.id}>
        <AppText variant="headline">{ui.listening} · {index+1}</AppText>
        {item.audio.type === 'file' ? <Track path={item.audio.url} /> : tab === 'audio' && <AppText>{ui.audioScript}</AppText>}
        {(tab === 'transcript' || (tab === 'audio' && item.audio.type === 'tts')) && <Reveal item={item.transcript} language={language} />}
        {tab === 'questions' && item.questions.map((q,i) => <QuestionCard key={i} language={language} q={{
          id: String(i), prompt:q.question, type:'shortAnswer', accepted:[[q.answer]], caseSensitive: true, ignorePunctuation: true, explanation:q.question, skill:'listening',
        }} />)}
      </PremiumCard>)}
      {!lesson.learning?.tracks?.length && !lesson.listening.length && <AppText>{ui.unavailable}</AppText>}
    </>}
  </Segments>;
}
