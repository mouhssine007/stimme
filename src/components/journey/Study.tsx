import { Alphabet, clips } from './Alphabet';
import { SoundLab } from './SoundLab';
import { SoundPractice } from './SoundPractice';
import { lessonLabCards } from '@/features/curriculum/soundLab';
import { practiceDrills } from '@/features/curriculum/pronunciationPractice';
import { Segments } from './ModuleFrame';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import Mic from 'lucide-react-native/icons/mic';
import Languages from 'lucide-react-native/icons/languages';
import { AppText, GermanText, TextField } from '@/components/ui';
import { rateCard } from '@/repositories/practiceRepository';
import type { Question } from '@/schemas/learning';
import type { Lesson } from '@/schemas/lesson';
import { vocabularyId } from '@/utils/ids';
import { engineLabels, type Language } from './engineLabels';
import { Recorder, Track } from './AudioTools';
import { Artwork } from './Artwork';
import { ModuleArt } from './ModuleArt';
import { Band, C, Sheet, SideArrows, Step, WineButton } from './ModuleKit';
import { QuestionCard, articleColors } from './QuestionCard';

export type StudyProps = { lesson: Lesson; language: Language };
export { articleColors };
const genders = { der: 'masculine', die: 'feminine', das: 'neuter' } as const;


type Word = NonNullable<NonNullable<Lesson['learning']>['words']>[number];

/** Words of a lesson: `learning.words`, else the v1.0.0 phrase and noun lists. */
export function lessonWords(lesson: Lesson): Word[] {
  return lesson.learning?.words?.length ? lesson.learning.words : [
    ...lesson.vocabulary.map(v => ({ ...v, id: vocabularyId(v.de) })),
    ...lesson.nouns.map(n => ({ ...n.meaning, de: n.singular, article: n.article, plural: n.plural, id: vocabularyId(n.article + ' ' + n.singular) })),
  ];
}

/** Practice items generated only from the word's own data (never new content). */
function wordQuestions(word: Word): Question[] {
  const base = { caseSensitive: true, ignorePunctuation: true, skill: 'language' as const, explanation: word };
  const full = [word.article, word.de].filter(Boolean).join(' ');
  return [
    ...(word.article ? [{ ...base, id: word.id + ':article', type: 'article' as const, prompt: word, de: word.de,
      options: ['der', 'die', 'das'], accepted: [[word.article]] }] : []),
    { ...base, id: word.id + ':translate', type: 'translation' as const, prompt: word, accepted: [[full]] },
  ];
}

export function Vocabulary({ lesson, language }: StudyProps) {
  const db = useSQLiteContext();
  const ui = engineLabels[language];
  const [at, go] = useState(0);
  const [saved, setSaved] = useState<string[]>([]);
  const [shown, show] = useState(false);
  const [error, fail] = useState(false);
  const [due, setDue] = useState(0);
  const words = lessonWords(lesson);
  const word: Word | undefined = words[at];
  useEffect(() => {
    void db.getAllAsync<{ vocabulary_id: string }>('SELECT vocabulary_id FROM saved_words WHERE deleted_at IS NULL')
      .then(rows => setSaved(rows.map(r => r.vocabulary_id))).catch(() => fail(true));
  }, [db]);
  if (!word) return <AppText>{ui.emptyModule}</AppText>;
  const { article, de, plural, examples, ipa, audio, illustration, part } = word;
  const id = vocabularyId([article, de].filter(Boolean).join(' '));
  const marked = saved.includes(id);
  const step = (n: number) => { go(at + n); show(false); setDue(0); };
  async function toggle() {
    try {
      const now = Date.now();
      await db.runAsync('INSERT OR REPLACE INTO saved_words(vocabulary_id,saved_at,deleted_at) VALUES(?,?,?)',
        id, now, marked ? now : null);
      setSaved(marked ? saved.filter(x => x !== id) : [...saved, id]);
      fail(false);
    } catch { fail(true); }
  }
  async function schedule(rating: 'again' | 'good' | 'easy') {
    try {
      const card = { de: [article, de].filter(Boolean).join(' '), en: word!.en, ar: word!.ar };
      setDue(await rateCard(db, card, lesson.reviewOffsetsDays, rating !== 'again', rating));
      fail(false);
    } catch { fail(true); }
  }
  const color = article ? articleColors[article] : C.ink;
  return <>{lesson.learning?.vocabularyImage && <VocabularyImage key={lesson.id} lesson={lesson} language={language} />}
    <Segments language={language} options={['learn','front','review'] as const}>
    {tab => tab === 'review' ? <>
      <AppText variant="label" center>{'\u2066'}{at + 1} / {words.length}{'\u2069'}</AppText>
      {wordQuestions(word).map(q => <QuestionCard key={q.id} q={q} language={language} />)}
      <View style={v.row}>
        <WineButton tone="cream" label={ui.previous} disabled={!words[at - 1]} onPress={() => step(-1)} />
        <WineButton tone="green" label={ui.next} disabled={!words[at + 1]} onPress={() => step(1)} />
      </View>
    </> : <>
    <View>
      <Sheet style={v.card}>
        <View style={v.art}>
          <ModuleArt name={illustration ?? 'vocabulary'} width={220} height={150} />
          {audio ? <View style={v.audio}><Track compact path={audio} key={audio} /></View> : null}
        </View>
        <GermanText variant="display" editorial center style={[v.word, { color }]}>
          {[article, de].filter(Boolean).join(' ')}
        </GermanText>
        {(tab === 'learn' || shown) && plural && <GermanText center style={v.muted}>(pl. {plural})</GermanText>}
        {ipa && <GermanText center style={v.muted}>{ipa}</GermanText>}
        {(tab === 'learn' || shown) ? <>
          <AppText variant="headline" center style={v.meaning}>{word[language]}</AppText>
          {(article || part) && <AppText variant="caption" center style={{ color }}>
            {[article && ui[genders[article]], part?.[language]].filter(Boolean).join(' · ')}</AppText>}
        </> : <WineButton tone="green" label={ui.reveal} onPress={() => show(true)} />}
        <View style={v.rule} />
        <AppText variant="label" center>{'\u2066'}{at + 1} / {words.length}{'\u2069'}</AppText>
      </Sheet>
      <SideArrows language={language} onPrevious={words[at - 1] ? () => step(-1) : undefined}
        onNext={words[at + 1] ? () => step(1) : undefined} />
    </View>
    {(tab === 'learn' || shown) && !!examples?.length && <Sheet>
      <Band>{ui.example}</Band>
      {examples.map((e,i) => <View key={i} style={{ gap: 2 }}>
        <GermanText variant="bodyLarge" style={{ fontFamily: 'Manrope_600SemiBold' }}>{e.de}</GermanText>
        <AppText tone="secondary">{e[language]}</AppText>
      </View>)}
    </Sheet>}
    {(tab === 'learn' || shown) && <View style={v.row}>
      {(['again', 'good', 'easy'] as const).map((r, i) => <Pressable key={r} accessibilityRole="button" onPress={() => void schedule(r)}
        style={({ pressed }) => [v.rate, { backgroundColor: ['#A8463F', '#B08A4A', C.green][i] }, pressed && { opacity: 0.85 }]}>
        <AppText variant="label" center style={v.rateText}>{ui[r]}</AppText>
      </Pressable>)}
    </View>}
    {!!due && <AppText center>{ui.nextReview} · {new Date(due).toLocaleDateString(language)}</AppText>}
    <Pressable accessibilityRole="button" accessibilityState={{ selected: marked }} onPress={() => void toggle()} style={v.save}>
      <AppText variant="label" center style={{ color: C.green }}>{marked ? '✓ ' + ui.saved : ui.save}</AppText>
    </Pressable>
    {error && <AppText>{ui.unavailable}</AppText>}
    {tab === 'learn' && !!lesson.vocabularyExplanation[language] && <Sheet><AppText>{lesson.vocabularyExplanation[language]}</AppText></Sheet>}
    </>}
  </Segments></>;
}

function VocabularyImage({ lesson, language }: StudyProps) {
  const activity = lesson.learning!.vocabularyImage!;
  const [selected, select] = useState<string>();
  const [measured, setMeasured] = useState(0);
  const { width } = useWindowDimensions();
  const imageWidth = measured || Math.max(1, width - 48);
  const imageHeight = imageWidth * activity.height / activity.width;
  const words = lessonWords(lesson);
  const word = words.find(entry => entry.id === selected);
  return <View>
    <AppText>{activity.instructions[language]}</AppText>
    <View onLayout={event => setMeasured(event.nativeEvent.layout.width)}
      style={{ direction: 'ltr', width: '100%', height: imageHeight }}>
      <ModuleArt name={activity.illustration} width={imageWidth} height={imageHeight} />
      {activity.hotspots.map((spot, index) => <Pressable
        key={index}
        accessibilityRole="button"
        accessibilityLabel={`${language === 'ar' ? 'الشخص' : 'Person'} ${index + 1}`}
        accessibilityState={{ selected: selected === spot.wordId }}
        onPress={() => select(spot.wordId)}
        style={({ pressed }) => ({
          position: 'absolute', left: imageWidth * spot.x - 22, top: imageHeight * spot.y - 22,
          width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center',
          backgroundColor: C.ink, borderColor: '#fff', borderWidth: 2,
          opacity: pressed ? 0.65 : 1,
        })}>
        <AppText style={{ color: '#fff' }}>{index + 1}</AppText>
      </Pressable>)}
    </View>
    {word && <View accessibilityLiveRegion="polite">
      <GermanText>{[word.article, word.de].filter(Boolean).join(' ')}</GermanText>
      <AppText>{word[language]}</AppText>
      {word.audio && <Track path={word.audio} compact />}
    </View>}
  </View>;
}

const v = StyleSheet.create({
  card: { alignItems: 'stretch', paddingTop: 18, paddingBottom: 12, marginHorizontal: 6 },
  art: { alignItems: 'center', paddingBottom: 18 },
  audio: { position: 'absolute', bottom: -10, alignSelf: 'center' },
  word: { fontSize: 38, lineHeight: 48, fontFamily: 'BodoniModa_700Bold' },
  muted: { color: '#4A443A', fontSize: 18 },
  meaning: { color: C.ink, fontFamily: undefined },
  rule: { height: 1, backgroundColor: '#E8D7B4', marginHorizontal: 30, marginTop: 4 },
  row: { flexDirection: 'row', gap: 10 },
  rate: { flex: 1, minHeight: 56, borderRadius: 18, justifyContent: 'center' },
  rateText: { color: '#FFF9EE', fontSize: 16 },
  save: { minHeight: 44, justifyContent: 'center' },
});

/** Sounds of a lesson: `learning.sounds`, else the v1.0.0 pronunciation patterns. */
function lessonSounds(lesson: Lesson) {
  if (lesson.learning?.sounds?.length) return lesson.learning.sounds;
  return lesson.pronunciation.map((p, i) => ({
    id: 'pattern-' + i, target: p.pattern, instructions: p.explanation, ipa: undefined as string | undefined,
    syllables: undefined as string[] | undefined, stress: undefined as number | undefined, audio: undefined as string | undefined,
    illustration: undefined as string | undefined, contrast: undefined as string | undefined, contrastAudio: undefined as string | undefined,
    words: p.examples.map(de => ({ de, en: '', ar: '', ipa: undefined as string | undefined, audio: undefined as string | undefined })),
  }));
}

export function Pronunciation({ lesson, language }: StudyProps) {
  const ui = engineLabels[language];
  const sounds = lessonSounds(lesson);
  const [recording, record] = useState(false);
  const [practiceIndex, setPracticeIndex] = useState(0);
  const drills = practiceDrills(lesson);
  const labCards = lessonLabCards(lesson);
  const count = sounds.length;
  const practice = sounds[practiceIndex] ?? sounds[0];
  const wordRow = (w: { de: string; ipa?: string; en: string; ar: string; audio?: string }, i: number) =>
    <View key={i} style={p.wordRow}>
      <GermanText variant="label" style={p.wordDe}>{w.de}</GermanText>
      {w.ipa ? <GermanText style={p.ipa}>[{w.ipa.replace(/^\[|\]$/g, '')}]</GermanText> : <View style={{ flex: 1 }} />}
      {!!w[language] && <AppText variant="small" style={p.wordMeaning}>{w[language]}</AppText>}
      {w.audio && <Track compact path={w.audio} />}
    </View>;
  const options = lesson.id === 'a1-day-001' && lesson.alphabet.length ? ['alphabet','sounds','soundLab','practice'] as const :
    lesson.alphabet.length ? ['alphabet','sounds','practice'] as const :
    labCards.length ? ['sounds','soundLab','words','practice'] as const : ['sounds','words','practice'] as const;
  return <Segments language={language} options={options}>
    {tab => tab === 'alphabet' ? <Alphabet lesson={lesson} language={language} /> :
      tab === 'soundLab' ? <SoundLab cards={labCards} language={language} audio={clips}/> : tab === 'practice' ? <>
      {!!drills.length && <SoundPractice drills={drills} language={language}/>}
      <Sheet>
        <View key={practice?.id} style={{gap:12}}>
          {practice && <>
          <AppText variant="headline" style={p.title}>{ui.listenRepeat}</AppText>
          <GermanText center variant="display" style={p.bigIpa}>{practice.target}</GermanText>
          {practice.audio && <Track path={practice.audio} />}
          {(practice.words ?? []).map(wordRow)}
          </>}
          {count > 1 && <View style={{flexDirection:'row',alignItems:'center',gap:8}}>
            <WineButton tone="cream" label={ui.previous} disabled={practiceIndex === 0}
              onPress={() => { record(false); setPracticeIndex(practiceIndex - 1); }} />
            <GermanText center variant="label">{practiceIndex + 1} / {count}</GermanText>
            <WineButton tone="green" label={ui.next} disabled={practiceIndex >= count - 1}
              onPress={() => { record(false); setPracticeIndex(practiceIndex + 1); }} />
          </View>}
        </View>
        {!!lesson.pronunciationNotes[language] && <AppText>{lesson.pronunciationNotes[language]}</AppText>}
      </Sheet>
      {recording ? <Recorder /> : <WineButton icon={Mic} label={ui.listenRepeat} onPress={() => record(true)} />}
      <AppText variant="caption" center tone="secondary">{ui.noRecordingScore}</AppText>
    </> : tab === 'words' ? <Sheet>
      {sounds.flatMap(x => x.words ?? []).map(wordRow)}
    </Sheet> : <>
      {sounds.map(x => <Sheet key={x.id}>
        <View style={p.hero}><GermanText variant="headline" style={p.title}>{x.target}</GermanText>
          {x.ipa && <GermanText variant="display" center style={p.bigIpa}>[{x.ipa}]</GermanText>}
          {x.audio && <Track compact path={x.audio} />}
        </View>
        <View style={p.hero}>
          {x.illustration ? <ModuleArt name={x.illustration} width={150} height={120} /> : null}

        </View>
        {!!x.syllables?.length && <View style={p.syllables}>
          {x.syllables.map((part, i) => <GermanText key={i} style={[p.syllable, i === x.stress && p.stress]}>{part}</GermanText>)}
        </View>}
        {x.instructions[language].split(/\n+/).filter(Boolean).map((line, i) => <Step key={i} n={i + 1}><AppText>{line}</AppText></Step>)}
        {x.contrast && <View style={p.pair}>
          <GermanText variant="label">{x.target}</GermanText><AppText>↔</AppText><GermanText variant="label">{x.contrast}</GermanText>
          {x.contrastAudio && <Track compact path={x.contrastAudio} />}
        </View>}
        {(x.words ?? []).map(wordRow)}
      </Sheet>)}
    </>}
  </Segments>;
}

const p = StyleSheet.create({
  title: { color: C.ink, fontSize: 21, lineHeight: 28 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16, justifyContent: 'center' },
  bigIpa: { color: C.ink, fontSize: 28, lineHeight: 36 },
  syllables: { direction: 'ltr', flexDirection: 'row', justifyContent: 'center', gap: 4 },
  syllable: { fontSize: 20, color: C.green, paddingHorizontal: 6, borderRadius: 8 },
  stress: { color: C.wine, backgroundColor: '#F5E2C0', fontFamily: 'Manrope_600SemiBold' },
  pair: { direction: 'ltr', flexDirection: 'row', alignItems: 'center', gap: 10, justifyContent: 'center' },
  wordRow: { direction: 'ltr', flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 50, paddingHorizontal: 14,
    borderRadius: 16, borderWidth: 1, borderColor: '#E3D0AC', backgroundColor: '#FFFDF6' },
  wordDe: { maxWidth: 110 },
  ipa: { flex: 1, color: '#3E3A33' },
  wordMeaning: { color: '#3E3A33', flexShrink: 1 },
});

export function Reading({ lesson, language }: StudyProps) {
  const [size, change] = useState(18);
  const [translated, toggle] = useState(false);
  const [term, search] = useState('');
  const ui = engineLabels[language];
  const words = lessonWords(lesson);
  const needle = term.trim().toLocaleLowerCase('de');
  const matches = words.filter(item => !needle || item.de.toLocaleLowerCase('de').includes(needle)
    || item[language].toLocaleLowerCase().includes(needle));
  const passages = lesson.learning?.passages?.length ? lesson.learning.passages : lesson.dialogue.length ? [{
    id: 'dialogue', category: undefined, illustration: undefined, audio: undefined, title: lesson.reading.title,
    paragraphs: lesson.dialogue.map(line => ({ ...line, de: line.speaker + ': ' + line.de })),
  }] : [];
  const text = { fontSize: size, lineHeight: Math.round(size * 1.55) };
  return <Segments language={language} options={['text','questions','vocabulary'] as const}>
    {tab => tab === 'text' ? <>
      {!!lesson.reading.instructions[language] && !lesson.learning?.passages?.length && <AppText tone="secondary">{lesson.reading.instructions[language]}</AppText>}
      {passages.map(item => <Sheet key={item.id}>
        {item.category && <AppText variant="caption" style={{ color: C.gold }}>{item.category[language]}</AppText>}
        <GermanText variant="headline" style={r.title}>{item.title.de}</GermanText>
        {!!item.title[language] && <AppText style={r.sub}>{item.title[language]}</AppText>}
        {item.illustration ? <ModuleArt name={item.illustration} width={320} height={150} /> : <View style={{height:115, borderRadius:14, overflow:'hidden'}}><Artwork scene="river" /></View>}
        {item.audio && <Track path={item.audio} />}
        <View style={r.tools}>
          <Pressable accessibilityRole="button" accessibilityLabel={ui.textSize + ' −'} style={r.tool} disabled={size <= 15}
            onPress={() => change(size - 2)}><GermanText variant="label">A−</GermanText></Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={ui.textSize + ' +'} style={r.tool} disabled={size >= 26}
            onPress={() => change(size + 2)}><GermanText variant="label">A+</GermanText></Pressable>
          <View style={{ flex: 1 }} />
          <Pressable accessibilityRole="switch" accessibilityState={{ checked: translated }} accessibilityLabel={ui.translation}
            style={[r.tool, translated && r.toolOn]} onPress={() => toggle(!translated)}>
            <Languages size={18} color={translated ? '#FFF9EE' : C.green} />
          </Pressable>
        </View>
        {item.paragraphs.map((paragraph, i) => <View key={i} style={{ gap: 6 }}>
          <GermanText style={text}>{paragraph.de}</GermanText>
          {translated && <AppText style={r.translation}>{paragraph[language]}</AppText>}
        </View>)}
      </Sheet>)}
      {!passages.length && <AppText>{ui.emptyModule}</AppText>}
    </> : tab === 'vocabulary' ? <Sheet>
      <Band>{ui.vocabulary}</Band>
      <TextField label={ui.lookup} value={term} onChangeText={search} />
      {matches.map(m => <View key={m.id} style={r.vocab}>
        {m.audio ? <Track compact path={m.audio} /> : <View style={r.dot} />}
        <View style={{ flex: 1 }}>
          <GermanText variant="label">{[m.article, m.de].filter(Boolean).join(' ')}{m.plural ? ` (pl. ${m.plural})` : ''}</GermanText>
          <AppText variant="small" tone="secondary">{m[language]}</AppText>
        </View>
      </View>)}
      {!!needle && !matches.length && <AppText>{ui.noMatch}</AppText>}
    </Sheet> : <>
      {(lesson.learning?.passages?.length ? [] : lesson.reading.questions).map((q,i) => <QuestionCard key={i} language={language} q={{
        id: String(i), prompt: q.question, type: 'reading', accepted: [[q.answer]], caseSensitive: true, ignorePunctuation: true,
        explanation: q.question, skill: 'reading',
      }} />)}
      {lesson.learning?.practice?.filter(q => q.skill === 'reading').map(q => <QuestionCard key={q.id} q={q} language={language} />)}
      {!lesson.reading.questions.length && !lesson.learning?.practice?.some(q => q.skill === 'reading') && <AppText>{ui.emptyModule}</AppText>}
    </>}
  </Segments>;
}

const r = StyleSheet.create({
  title: { color: C.ink, fontSize: 22, lineHeight: 30 },
  sub: { color: C.wine },
  tools: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  tool: { minWidth: 44, minHeight: 40, borderRadius: 20, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 10, backgroundColor: '#FFFDF6' },
  toolOn: { backgroundColor: C.green, borderColor: C.green },
  translation: { color: '#4A443A', paddingTop: 6, borderTopWidth: 1, borderTopColor: '#EFE2C6' },
  vocab: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.gold, marginHorizontal: 19 },
});
