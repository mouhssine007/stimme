import { useSQLiteContext } from 'expo-sqlite';
import { type ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import CircleCheck from 'lucide-react-native/icons/circle-check';
import { AppText, GermanText } from '@/components/ui';
import { Artwork } from './Artwork';
import { AnimatedFritz } from '@/components/companion';
import { wordCount } from '@/features/curriculum/engine';
import type { Learning, Task } from '@/schemas/learning';
import { readRecord, writeRecord } from '@/repositories/learningRecords';
import type { StudyProps } from './Study';
import { Segments } from './ModuleFrame';
import { engineLabels } from './engineLabels';
import { Recorder, Track } from './AudioTools';
import { ModuleArt } from './ModuleArt';
import { QuestionCard } from './QuestionCard';
import { Band, C, Sheet, TipBox, WineButton } from './ModuleKit';

type TaskProps = StudyProps & { task?: Task; exam?: boolean; submitted?: boolean; onResponse?: (text: string) => void };

function Check({ children }: { children: ReactNode }) {
  return <View style={k.check}><CircleCheck size={22} color="#FFF9EE" fill={C.green} />{children}</View>;
}

/** Schreiben: notebook editor with draft persistence; never auto-marked correct. */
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
  const labels = task?.fields?.map(l => l[language]) ?? [''];
  const valid = labels.every((_, i) => !!fields[i]?.trim());
  const instructions = (task?.instructions ?? lesson.exercises.writing)[language];
  const model = task ? task.model : lesson.exercises.writingModel;
  async function save(submit: boolean) {
    try {
      await writeRecord(db, id, { fields, sent: submit });
      send(submit);
      notice(submit ? ui.saved : ui.savedDraft);
      if (submit) onResponse?.(text);
    } catch { notice(ui.unavailable); }
  }
  const editor = <>
    {labels.map((label, i) => <View key={i} style={k.paper}>
      {!!label && <AppText variant="label" style={{ color: C.green }}>{label}</AppText>}
      <TextInput multiline editable={ready && !submitted} value={fields[i] ?? ''}
        placeholder={ui.writeHere} placeholderTextColor="#9A8F7C" accessibilityLabel={label || ui.writing}
        accessibilityLanguage={language} autoCorrect={false} spellCheck={false}
        onChangeText={value => { const copy = [...fields]; copy[i] = value; setFields(copy); send(false); notice(''); onResponse?.(''); }}
        style={[k.input, !fields[i] && language === 'ar' && {fontFamily:'IBMPlexSansArabic_400Regular', writingDirection:'rtl', textAlign:'right'}, { minHeight: labels.length > 1 ? 64 : 180 }]} textAlignVertical="top" />
    </View>)}
    <AppText variant="caption" style={k.count}>{ui.words} · {wordCount(text)}</AppText>
    {!submitted && <View style={k.row}>
      <WineButton tone="cream" label={ui.save} disabled={!ready} onPress={() => void save(false)} />
      <WineButton label={ui.check} disabled={!valid} onPress={() => void save(true)} />
    </View>}
    {!!status && <AppText center accessibilityLiveRegion="polite">{status}</AppText>}
  </>;
  return <Segments language={language} options={['task', 'write', 'model'] as const}>
    {tab => tab === 'model' ? <Sheet>
      {(exam ? submitted : sent) ? <>
        <Band>{ui.model}</Band>
        {model?.map((line, i) => <View key={i} style={{ gap: 2 }}>
          <GermanText>{line.de}</GermanText><AppText variant="small" tone="secondary">{line[language]}</AppText>
        </View>)}
        {task?.correction && <TipBox title={ui.feedback}><AppText>{task.correction[language]}</AppText></TipBox>}
        {!!task?.rubric?.length && <><AppText variant="label">{ui.rubric}</AppText>
          {task.rubric.map((line, i) => <Check key={i}><AppText style={k.flex}>{line[language]}</AppText></Check>)}</>}
        <AppText variant="caption" tone="secondary">{ui.unassessed} · {ui.notAssessedHint}</AppText>
      </> : <AppText>{ui.required}</AppText>}
    </Sheet> : <>
      {tab === 'task' && <Sheet>
        <Band>{ui.task}</Band>
        <AppText style={k.lead}>{instructions}</AppText>
        {task?.objectives && <AppText tone="secondary">{task.objectives[language]}</AppText>}
        {!exam && task?.hints?.map((h, i) => <Check key={i}>
          <GermanText variant="label" style={k.flex}>{h.de} <AppText variant="small" tone="secondary">({h[language]})</AppText></GermanText>
        </Check>)}
      </Sheet>}
      {tab === 'write' && !exam && !!task?.starters?.length && <Sheet>
        <AppText variant="label">{ui.starters}</AppText>
        {task.starters.map((line, i) => <GermanText key={i} style={{ color: C.green }}>{line}</GermanText>)}
      </Sheet>}
      {editor}
    </>}
  </Segments>;
}

/** Sprechen: scenario, roles, recording and self-assessment. No speaking score. */
export function Speaking({ lesson, language, task = lesson?.learning?.speaking, exam, submitted, onResponse }: TaskProps | (Omit<TaskProps, 'lesson'> & { lesson?: never; task: Task })) {
  const ui = engineLabels[language];
  const [role, choose] = useState('');
  const [self, rate] = useState('');
  const lines = task?.lines ?? lesson?.dialogue ?? [];
  const speakers = [...new Set(lines.map(l => l.speaker))];
  const opener = lines[0];
  return <Segments language={language} options={['practice', 'role', 'model'] as const}>
    {tab => <>
      {tab === 'practice' && <>
        <Sheet>
          <AppText variant="headline" style={k.title}>{(task?.instructions ?? lesson?.speakingInstructions)?.[language]}</AppText>
          <View style={k.scene}>
            {task?.illustration ? <ModuleArt name={task.illustration} width={300} height={190} /> : <>
              <View pointerEvents="none" style={[StyleSheet.absoluteFill, {opacity: 0.68}]}><Artwork scene="river" /></View>
              <AnimatedFritz size={126} restPose="speaking" />
              {opener && <View style={k.bubble}><GermanText variant="label">{opener.de}</GermanText></View>}
            </>}
          </View>
          {task?.audio && <Track path={task.audio} />}
        </Sheet>
        <Recorder onRecorded={onResponse} />
        <AppText variant="caption" center tone="secondary">{ui.noRecordingScore}</AppText>
        {!exam && (task?.starters?.length || lesson?.speakingPrompts.length) ? <TipBox title={ui.tip}>
          {task?.starters?.map((line, i) => <GermanText key={i}>{line}</GermanText>)}
          {!task && lesson?.speakingPrompts.map((line, i) => <View key={i}>
            <GermanText>{line.de}</GermanText><AppText variant="small" tone="secondary">{line[language]}</AppText>
          </View>)}
        </TipBox> : null}
      </>}
      {tab === 'role' && (exam && !submitted ? <AppText>{ui.required}</AppText> : <>
        <AppText variant="label">{ui.choose}</AppText>
        <View style={k.roles}>{speakers.map(name => <Pressable key={name} accessibilityRole="radio"
          accessibilityState={{ checked: role === name }} onPress={() => choose(name)} style={[k.role, role === name && k.roleOn]}>
          <GermanText variant="label" style={{ color: role === name ? '#FFF9EE' : C.green }}>{name}</GermanText>
        </Pressable>)}</View>
        {lines.map((line, i) => {
          const mine = role === line.speaker;
          return <View key={i} style={[k.lineRow, mine && k.mineRow]}>
            <View style={[k.avatar, mine && { backgroundColor: C.wine }]}>
              <AppText variant="label" style={{ color: '#FFF9EE' }}>{line.speaker.slice(0, 1).toUpperCase()}</AppText>
            </View>
            <View style={[k.say, mine && k.sayMine]}>
              <AppText variant="caption">{line.speaker}</AppText>
              <GermanText>{line.de}</GermanText>
              {!mine && <AppText variant="small" tone="secondary">{line[language]}</AppText>}
              {'audio' in line && typeof line.audio === 'string' && <Track compact path={line.audio} />}
            </View>
          </View>;
        })}
        {!exam && lines.some(line => 'audio' in line && line.audio) && <Sheet>
          <Band>{ui.shadow}</Band>
          <Recorder />
          <AppText variant="caption">{ui.noRecordingScore}</AppText>
        </Sheet>}
        {!task && !!lesson?.speaking.length && <Sheet>
          <AppText variant="label">{ui.shadow}</AppText>
          {lesson.speaking.map((line, i) => <View key={i}>
            <GermanText>{line.de}</GermanText><AppText variant="small" tone="secondary">{line[language]}</AppText>
          </View>)}
        </Sheet>}
      </>)}
      {tab === 'model' && (exam && !submitted ? <AppText>{ui.required}</AppText> : <Sheet>
        {!!task?.model?.length && <Band>{ui.model}</Band>}
        {task?.model?.map((item, i) => <View key={i}>
          <GermanText>{item.de}</GermanText><AppText variant="small" tone="secondary">{item[language]}</AppText>
        </View>)}
        <AppText variant="headline" style={k.title}>{ui.self}</AppText>
        {task?.rubric?.map((line, i) => <Check key={i}><AppText style={k.flex}>{line[language]}</AppText></Check>)}
        <View style={k.row}>{[ui.ready, ui.more].map((label, i) => <WineButton key={label} tone={self === label ? (i ? 'wine' : 'green') : 'cream'}
          label={label} onPress={() => rate(label)} />)}</View>
        <AppText variant="caption" tone="secondary">{ui.selfOnly}</AppText>
      </Sheet>)}
    </>}
  </Segments>;
}

/** Hören: player, questions, transcript. Transcripts stay hidden in exam mode until submission. */
export function ListeningRoom({ lesson, language, tracks = lesson?.learning?.tracks }: StudyProps & {tracks?: Learning['tracks']} | { language: StudyProps['language']; lesson?: never; tracks: NonNullable<Learning['tracks']> }) {
  const ui = engineLabels[language];

  return <Segments language={language} options={['audio', 'questions', 'transcript'] as const}>
    {tab => <>
      {tracks?.length ? tracks.map(item => <View key={item.id} style={k.stack}>
        {tab === 'audio' && <Sheet>
          <AppText variant="headline" style={k.title}>{item.title[language]}</AppText>
          <AppText tone="secondary">{item.instructions[language]}</AppText>
          {item.illustration && <ModuleArt name={item.illustration} width={320} height={200} />}
          {!!item.speakers?.length && <AppText variant="caption">{ui.speakers} · {item.speakers.join(', ')}</AppText>}
          {item.audio ? <Track path={item.audio} /> : <AppText>{ui.noAudio}</AppText>}
          {!!item.audio && <AppText variant="caption" center tone="secondary">{ui.offlineAudio}</AppText>}
        </Sheet>}
        {tab === 'questions' && <Sheet>
          <Band>{ui.comprehension}</Band>
          {item.questions?.length ? item.questions.map(q => <QuestionCard key={q.id} q={q} language={language} flat />)
            : <AppText>{ui.emptyModule}</AppText>}
        </Sheet>}
        {tab === 'transcript' && <Sheet>
          <AppText variant="headline" style={k.title}>{item.title[language]}</AppText>
          {item.audio && item.cues?.length ? <Track path={item.audio} cues={item.cues} /> : null}
          {item.transcript ? <><GermanText>{item.transcript.de}</GermanText>
            <AppText tone="secondary">{item.transcript[language]}</AppText></> : !item.cues?.length && <AppText>{ui.noTranscript}</AppText>}
        </Sheet>}
      </View>) : lesson?.listening.map((item, index) => <Sheet key={item.id}>
        <AppText variant="headline" style={k.title}>{ui.listening} · {index + 1}</AppText>
        {index === 0 && !!lesson.listeningInstructions[language] && <AppText tone="secondary">{lesson.listeningInstructions[language]}</AppText>}
        {tab === 'audio' && (item.audio.type === 'file' ? <Track path={item.audio.url} /> : <AppText>{ui.audioScript}</AppText>)}
        {(tab === 'transcript' || (tab === 'audio' && item.audio.type === 'tts')) && <>
          <GermanText>{item.transcript.de}</GermanText><AppText tone="secondary">{item.transcript[language]}</AppText>
        </>}
        {tab === 'questions' && <>
          <Band>{ui.comprehension}</Band>
          {item.questions.map((q, i) => <QuestionCard key={i} language={language} flat q={{
            id: String(i), prompt: q.question, type: 'shortAnswer', accepted: [[q.answer]], caseSensitive: true, ignorePunctuation: true,
            explanation: q.question, skill: 'listening',
          }} />)}
        </>}
      </Sheet>)}
      {!tracks?.length && !lesson?.listening.length && <AppText>{ui.emptyModule}</AppText>}
    </>}
  </Segments>;
}

const k = StyleSheet.create({
  stack: { gap: 12 },
  flex: { flex: 1 },
  title: { color: C.ink, fontSize: 21, lineHeight: 28 },
  lead: { fontSize: 16, lineHeight: 24 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  paper: { backgroundColor: '#FFFDF6', borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 14, gap: 6 },
  input: { direction: 'ltr', writingDirection: 'ltr', textAlign: 'left', fontFamily: 'Manrope_400Regular', fontSize: 17, lineHeight: 30, color: C.ink },
  count: { alignSelf: 'flex-end', color: '#5E574B' },
  row: { flexDirection: 'row', gap: 10 },
  scene: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', minHeight: 170, backgroundColor: '#F7EEDB', borderRadius: 18, overflow: 'hidden', padding: 8 },
  bubble: { flex: 1, minWidth: 98, alignSelf: 'flex-start', marginTop: 6, backgroundColor: '#FFFFFF', borderRadius: 18, padding: 12,
    borderWidth: 1, borderColor: C.line },
  roles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  role: { minHeight: 44, paddingHorizontal: 18, borderRadius: 22, borderWidth: 1, borderColor: C.line, justifyContent: 'center', backgroundColor: '#FFFDF6' },
  roleOn: { backgroundColor: C.green, borderColor: C.green },
  lineRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-end' },
  mineRow: { flexDirection: 'row-reverse' },
  avatar: { width: 38, height: 38, borderRadius: 19, backgroundColor: C.green, alignItems: 'center', justifyContent: 'center' },
  say: { maxWidth: '82%', backgroundColor: '#FFF9EB', borderRadius: 18, padding: 12, gap: 4, borderWidth: 1, borderColor: C.line },
  sayMine: { backgroundColor: '#EEF0DC' },
});
