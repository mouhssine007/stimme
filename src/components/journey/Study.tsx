import { Segments } from './ModuleFrame';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import { AppText, GermanText, Icon, PremiumCard, SecondaryButton, TextField } from '@/components/ui';
import { rateCard } from '@/repositories/practiceRepository';
import type { Question } from '@/schemas/learning';
import type { Lesson } from '@/schemas/lesson';
import { vocabularyId } from '@/utils/ids';
import { engineLabels, type Language } from './engineLabels';
import { Recorder, Track } from './AudioTools';
import { ModuleArt } from './ModuleArt';
import { Reveal } from './PracticeActivities';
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
  const other: Language = language === 'en' ? 'ar' : 'en';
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
  const pager = <View style={v.pager}>
    <Pressable accessibilityRole="button" accessibilityLabel={ui.previous} disabled={!words[at - 1]}
      onPress={() => step(-1)} style={[v.arrow, !words[at - 1] && v.off]}>
      <Icon icon={ChevronLeft} directional color="#FFF9EB" size="md" />
    </Pressable>
    <AppText variant="label">{at + 1} / {words.length}</AppText>
    <Pressable accessibilityRole="button" accessibilityLabel={ui.next} disabled={!words[at + 1]}
      onPress={() => step(1)} style={[v.arrow, !words[at + 1] && v.off]}>
      <Icon icon={ChevronRight} directional color="#FFF9EB" size="md" />
    </Pressable>
  </View>;
  return <Segments language={language} options={['learn','front','practice'] as const}>
    {tab => tab === 'practice' ? <>
      {pager}
      {wordQuestions(word).map(q => <QuestionCard key={q.id} q={q} language={language} />)}
    </> : <>
    <PremiumCard style={v.card}>
      <View style={v.art}><ModuleArt name={illustration ?? 'vocabulary'} width={176} height={110} /></View>
      {audio ? <Track path={audio} key={audio} /> : null}
      <GermanText variant="display" editorial center style={{ color: article ? articleColors[article] : '#244638', fontSize: 34, lineHeight: 44 }}>
        {[article, de].filter(Boolean).join(' ')}
      </GermanText>
      {(tab === 'learn' || shown) && plural && <GermanText center style={v.muted}>(pl. {plural})</GermanText>}
      {ipa && <GermanText center style={v.muted}>{ipa}</GermanText>}
      {tab === 'front' && <SecondaryButton label={shown ? ui.hide : ui.reveal} onPress={() => show(!shown)} />}
      {(tab === 'learn' || shown) && <>
        <AppText variant="headline" center>{word[language]}</AppText>
        <AppText center tone="secondary">{word[other]}</AppText>
        <View style={v.tags}>
          {article && <AppText variant="caption" style={[v.tag, { borderColor: articleColors[article], color: articleColors[article] }]}>
            {article} · {ui[genders[article]]}</AppText>}
          {part && <AppText variant="caption" style={v.tag}>{part[language]}</AppText>}
        </View>
      </>}
      {pager}
    </PremiumCard>
    {(tab === 'learn' || shown) && !!examples?.length && <PremiumCard style={v.example}>
      <AppText variant="label" style={{ color: '#967341' }}>{ui.example}</AppText>
      {examples.map((e,i) => <View key={i} style={{ gap: 2 }}>
        <GermanText>{e.de}</GermanText>
        <AppText variant="small" tone="secondary">{e[language]}</AppText>
      </View>)}
    </PremiumCard>}
    {tab === 'front' && shown && <View style={v.rates}>
      {(['again', 'good', 'easy'] as const).map((r, i) => <Pressable key={r} accessibilityRole="button" onPress={() => void schedule(r)}
        style={[v.rate, { backgroundColor: ['#863D40', '#967341', '#244638'][i] }]}>
        <AppText variant="label" center style={{ color: '#FFF9EE' }}>{ui[r]}</AppText>
      </Pressable>)}
    </View>}
    {!!due && <AppText center>{ui.nextReview} · {new Date(due).toLocaleDateString(language)}</AppText>}
    <SecondaryButton label={marked ? '✓ ' + ui.saved : ui.save} onPress={() => void toggle()} />
    {error && <AppText>{ui.unavailable}</AppText>}
    {tab === 'learn' && !!lesson.vocabularyExplanation[language] &&
      <PremiumCard><AppText>{lesson.vocabularyExplanation[language]}</AppText></PremiumCard>}
    </>}
  </Segments>;
}

const v = StyleSheet.create({
  card: { gap: 10, backgroundColor: '#FFF9EB', borderColor: '#D9C096', borderRadius: 24, paddingVertical: 18 },
  art: { alignItems: 'center' },
  muted: { color: '#5E574B' },
  pager: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 4 },
  arrow: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#863D40', alignItems: 'center', justifyContent: 'center' },
  off: { opacity: 0.3 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  tag: { borderWidth: 1, borderColor: '#CDB080', borderRadius: 12, paddingHorizontal: 10, paddingVertical: 3, overflow: 'hidden' },
  example: { gap: 8, backgroundColor: '#FBF3E1', borderColor: '#D9C096', borderRadius: 18 },
  rates: { flexDirection: 'row', gap: 8 },
  rate: { flex: 1, minHeight: 50, borderRadius: 16, justifyContent: 'center' },
});

export function Pronunciation({ lesson, language }: StudyProps) {
  const ui = engineLabels[language];
  return <Segments language={language} options={['sounds','words','practice'] as const}>
    {tab => tab === 'practice' ? <>
      <AppText variant="headline">{ui.listenRepeat}</AppText>
      {lesson.learning?.sounds?.filter(x => x.audio).map(x => <View key={x.id} style={{ gap: 4 }}>
        <GermanText variant="label">{x.target}</GermanText><Track path={x.audio!} />
      </View>)}
      <Recorder />
      <AppText variant="caption" tone="secondary">{ui.noRecordingScore}</AppText>
      <AppText>{lesson.pronunciationNotes[language]}</AppText>
      {lesson.pronunciation.map((p,i) => <GermanText key={i}>{p.example}</GermanText>)}
    </> : tab === 'words' ? <PremiumCard>
      <AppText>{lesson.alphabetExplanation[language]}</AppText>
      <GermanText>{lesson.alphabet.map(a => [a,lesson.alphabetNames[a]].filter(Boolean).join(' · ')).join('   ')}</GermanText>
    </PremiumCard> : <>
    {lesson.learning?.sounds?.length ? lesson.learning.sounds.map(s => <PremiumCard key={s.id}>
      {s.illustration && <ModuleArt name={s.illustration} />}
      <GermanText variant="headline">{s.target} {s.ipa}</GermanText>
      <View style={{ direction: 'ltr', flexDirection: 'row', gap: 5 }}>
        {s.syllables?.map((part,i) => <GermanText key={i} style={{ color: i === s.stress ? '#863D40' : '#244638', fontSize: i === s.stress ? 22 : 16 }}>{part}</GermanText>)}
      </View>
      <AppText>{s.instructions[language]}</AppText>
      {s.audio && <Track path={s.audio} />}
      {s.contrast && <GermanText>{s.contrast}</GermanText>}
      {s.contrastAudio && <Track path={s.contrastAudio} />}
    </PremiumCard>) : lesson.pronunciation.map((p,i) => <PremiumCard key={i}>
      <GermanText variant="headline">{p.pattern}</GermanText>
      <AppText>{p.explanation[language]}</AppText><GermanText>{p.examples.join(' · ')}</GermanText>
    </PremiumCard>)}
    </>}
  </Segments>;
}

export function Reading({ lesson, language }: StudyProps) {
  const [size, change] = useState(19);
  const [translated, toggle] = useState(false);
  const [term, search] = useState('');
  const ui = engineLabels[language];
  const matches = [...lesson.vocabulary, ...lesson.nouns.map(n => ({ de: n.singular, ...n.meaning }))]
    .filter(item => item.de.toLocaleLowerCase('de').includes(term.trim().toLocaleLowerCase('de')));
  return <Segments language={language} options={['text','questions','vocabulary'] as const}>
    {tab => tab === 'text' ? <>
    <GermanText variant="headline">{lesson.reading.title.de}</GermanText>
    <AppText>{lesson.reading.instructions[language]}</AppText>
    <SecondaryButton label={ui.textSize + ' · ' + size} onPress={() => change(size === 25 ? 16 : size + 3)} />
    <SecondaryButton label={translated ? ui.hide : ui.reveal} onPress={() => toggle(!translated)} />
    {lesson.learning?.passages?.length ? lesson.learning.passages.map(p => <PremiumCard key={p.id}>
      {p.category && <AppText variant="caption">{p.category[language]}</AppText>}
      {p.illustration && <ModuleArt name={p.illustration} width={166} height={92} />}
      <GermanText variant="headline">{p.title.de}</GermanText>
      {p.audio && <Track path={p.audio} />}
      {p.paragraphs.map((paragraph,i) => <View key={i}>
        <GermanText style={{ fontSize: size, lineHeight: size * 1.6 }}>{paragraph.de}</GermanText>
        {translated && <AppText>{paragraph[language]}</AppText>}
      </View>)}
    </PremiumCard>) : <PremiumCard>{lesson.dialogue.map((line,i) => <View key={i}>
      <GermanText style={{ fontSize: size, lineHeight: size * 1.6 }}>{line.speaker} · {line.de}</GermanText>
      {translated && <AppText>{line[language]}</AppText>}
    </View>)}</PremiumCard>}

    </> : tab === 'vocabulary' ? <>
    <TextField label={ui.lookup} value={term} onChangeText={search} />
    {!!term.trim() && (matches.length ? matches.map((m,i) => <Reveal key={i} item={m} language={language} />) : <AppText>{ui.noMatch}</AppText>)}

    {!term.trim() && matches.map((m,i) => <Reveal key={i} item={m} language={language} />)}
    </> : <>
    {lesson.reading.questions.map((q,i) => <QuestionCard key={i} language={language} q={{
      id: String(i), prompt:q.question, type:'reading', accepted:[[q.answer]], caseSensitive: true, ignorePunctuation: true, explanation:q.question, skill:'reading',
    }} />)}

    {!lesson.reading.questions.length && <AppText>{ui.unavailable}</AppText>}
    </>}
  </Segments>;
}
