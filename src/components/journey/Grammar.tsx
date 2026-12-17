import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AnimatedFritz } from '@/components/companion';
import { AppText, GermanText } from '@/components/ui';
import { Segments } from './ModuleFrame';
import { engineLabels, type Language } from './engineLabels';
import { C, Sheet, TipBox } from './ModuleKit';
import { QuestionCard } from './QuestionCard';
import { Track } from './AudioTools';
import type { StudyProps } from './Study';
import type { Learning } from '@/schemas/learning';

type Block = NonNullable<Learning['blocks']>[number];
/** Column colours: label, German form (burgundy), translation. */
const tones = ['#1F2B25', '#863D40', '#3E3A33'];
/** Colour-coded sentence components (diagram blocks). */
const parts = ['#244638', '#863D40', '#967341', '#245678'];

function GermanTable({ rows }: { rows: string[][] }) {
  const { width } = useWindowDimensions();
  const count = Math.max(1, ...rows.map(row => row.length));
  const column = Math.max(82, (Math.min(width, 740) - 64) / count);
  return <View style={s.table}>
    <ScrollView horizontal style={{ direction: 'ltr' }} contentContainerStyle={{ direction: 'ltr', minWidth: '100%' }}>
      <View style={{ direction: 'ltr', flex: 1 }}>
        {rows.map((row, i) => <View key={i} style={[s.line, i > 0 && s.divider]}>
          {row.map((cell, j) => <View key={j} style={[s.cell, { width: column }, j > 0 && s.cellBorder]}>
            {/[\u0600-\u06ff]/.test(cell) ? <AppText style={{textAlign: 'right', writingDirection: 'rtl'}}>{cell}</AppText> : <GermanText variant="body" style={{ color: tones[j % tones.length], fontFamily: j === 1 ? 'Manrope_600SemiBold' : 'Manrope_500Medium', fontSize: 17 }}>{cell}</GermanText>}
          </View>)}
        </View>)}
      </View>
    </ScrollView>
  </View>;
}

export function BlockView({ block, language }: { block: Block; language: Language }) {
  const ui = engineLabels[language];
  const body = block.body?.[language];
  const examples = block.examples?.map((e, j) => <View key={j} style={s.example}>
    <GermanText style={block.type === 'mistake' ? s.right : undefined}>{block.type === 'mistake' ? '✓ ' : ''}{e.de}</GermanText>
    <AppText variant="small" tone="secondary">{e[language]}</AppText>
    {e.audio && <Track path={e.audio} compact />}
  </View>);
  if (block.type === 'tip' || block.type === 'exception') return <TipBox title={block.title[language]}>
    {body ? <AppText>{body}</AppText> : null}{examples}
  </TipBox>;
  if (block.type === 'guidance') return <View style={s.guide}>
    <AnimatedFritz size={92} restPose="encouraging" />
    <View style={s.bubble}>
      <AppText variant="label" style={{ color: C.green }}>{block.title[language]}</AppText>
      {body ? <AppText>{body}</AppText> : null}
    </View>
  </View>;
  return <Sheet>
    <AppText variant="headline" style={s.heading}>{block.title[language]}</AppText>
    {body ? <AppText style={s.body}>{body}</AppText> : null}
    {block.rows && <GermanTable rows={block.rows} />}
    {block.parts && <View style={s.parts}>
      {block.parts.map((part, j) => <View key={j} style={[s.part, { borderColor: parts[j % parts.length] }]}>
        <GermanText variant="label" style={{ color: parts[j % parts.length] }}>{part}</GermanText>
      </View>)}
    </View>}
    {block.incorrect && <View style={s.example}><GermanText style={s.incorrect}>✗ {block.incorrect}</GermanText></View>}
    {examples}
    {block.type === 'mistake' && <AppText variant="caption" tone="secondary">{ui.correctAnswer}</AppText>}
  </Sheet>;
}

export function Grammar({ lesson, language }: StudyProps) {
  const g = lesson.grammar;
  const ui = engineLabels[language];
  const blocks = lesson.learning?.blocks ?? [];
  const examples = blocks.flatMap(b => b.examples ?? []);
  const practice = lesson.learning?.practice?.filter(q => ['article', 'plural', 'conjugation', 'correction', 'blank'].includes(q.type)) ?? [];
  const legacyRows = Object.entries(g.sein).map(([key, form]) => {
    const pronoun = key.replace(/ \(plural\)$/, '');
    const matches = g.pronouns.filter(p => p.de === pronoun);
    const meaning = matches[key === pronoun ? 0 : matches.length - 1];
    return [pronoun, form, meaning?.[language] ?? ''];
  });
  const topic = blocks.find(b => b.type === 'rule' || b.type === 'table');
  return <>
    {topic && <Sheet><AppText variant="headline" style={s.topic}>{topic.title[language]}</AppText></Sheet>}
    <Segments language={language} options={['explanation', 'examples', 'practice'] as const}>
      {tab => {
        if (tab === 'examples') {
          const list = [...(examples.length ? examples : g.examples), ...g.pronouns];
          return list.length ? <Sheet>{list.map((item, i) => <View key={i} style={[s.example, i > 0 && s.rule]}>
            <GermanText variant="bodyLarge">{item.de}</GermanText>
            <AppText variant="small" tone="secondary">{item[language]}</AppText>
          </View>)}</Sheet> : <AppText>{ui.emptyModule}</AppText>;
        }
        if (tab === 'practice') {
          if (practice.length) return practice.map(q => <QuestionCard key={q.id} q={q} language={language} />);
          if (!lesson.exercises.correction.length) return <AppText>{ui.emptyModule}</AppText>;
          return lesson.exercises.correction.map((q, i) => <QuestionCard key={i} language={language} q={{
            id: String(i), type: 'correction', prompt: lesson.exercises.instructions.correction, de: q.incorrect,
            accepted: [[q.answer]], explanation: q.feedback, caseSensitive: true, ignorePunctuation: true, skill: 'language',
          }} />);
        }
        return <>
          {(!!g.explanation[language] || !!legacyRows.length) && <Sheet>
            {!!g.explanation[language] && <AppText style={s.body}>{g.explanation[language]}</AppText>}
            {!blocks.length && !!legacyRows.length && <>
              <View style={s.hr} />
              <AppText variant="headline" style={s.heading}>{ui.conjugation}</AppText>
              <GermanTable rows={legacyRows} />
            </>}
          </Sheet>}
          {blocks.filter(b => b !== topic || b.body || b.rows).map((block, i) => <BlockView key={i} block={block} language={language} />)}
          {!blocks.length && (!!g.patternNote[language] || !!g.register[language]) && <TipBox title={ui.tip}>
            {!!g.patternNote[language] && <AppText>{g.patternNote[language]}</AppText>}
            {!!g.register[language] && <AppText>{g.register[language]}</AppText>}
          </TipBox>}
        </>;
      }}
    </Segments>
  </>;
}

const s = StyleSheet.create({
  topic: { color: C.ink, fontSize: 22, lineHeight: 30 },
  heading: { color: C.green, fontSize: 20, lineHeight: 28 },
  body: { fontSize: 16, lineHeight: 25 },
  hr: { height: 1, backgroundColor: '#E8D7B4' },
  table: { direction: 'ltr', borderRadius: 14, borderWidth: 1, borderColor: '#D9C096', overflow: 'hidden', backgroundColor: '#FFFDF6' },
  line: { direction: 'ltr', flexDirection: 'row' },
  divider: { borderTopWidth: 1, borderTopColor: '#E9D9B9' },
  cell: { paddingHorizontal: 7, paddingVertical: 6, justifyContent: 'center' },
  cellBorder: { borderStartWidth: 1, borderStartColor: '#E9D9B9' },
  parts: { direction: 'ltr', flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  part: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: '#FFFDF6' },
  example: { gap: 2, paddingVertical: 4 },
  rule: { borderTopWidth: 1, borderTopColor: '#EFE2C6', paddingTop: 10 },
  incorrect: { textDecorationLine: 'line-through', color: C.wine },
  right: { color: C.green },
  guide: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bubble: { flex: 1, backgroundColor: '#FFFDF6', borderRadius: 18, borderWidth: 1, borderColor: C.line, padding: 12, gap: 4 },
});
