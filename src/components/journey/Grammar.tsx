import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { AnimatedFritz } from '@/components/companion';
import { AppText, GermanText, PremiumCard } from '@/components/ui';
import { Segments } from './ModuleFrame';
import { engineLabels } from './engineLabels';
import { Reveal } from './PracticeActivities';
import { QuestionCard } from './QuestionCard';
import type { StudyProps } from './Study';

const tones = ['#244638', '#863D40', '#705120'];

function GermanTable({ rows }: { rows: string[][] }) {
  const { width } = useWindowDimensions();
  const count = Math.max(1, ...rows.map(row => row.length));
  const column = Math.max(108, Math.min(208, (width - 68) / count));
  return <View style={s.table}>
    <ScrollView horizontal style={{ direction: 'ltr' }} contentContainerStyle={{ direction: 'ltr' }}>
      <View style={{ direction: 'ltr' }}>
        {rows.map((row,i) => <View key={i} style={[s.line, i % 2 === 1 && s.tinted]}>
          {row.map((cell,j) => <View key={j} style={[s.cell, { width: column }]}>
            <GermanText variant="body" style={{ color: tones[j % tones.length], fontFamily: 'Manrope_600SemiBold' }}>{cell}</GermanText>
          </View>)}
        </View>)}
      </View>
    </ScrollView>
  </View>;
}

export function Grammar({ lesson, language }: StudyProps) {
  const g = lesson.grammar;
  const ui = engineLabels[language];
  const blocks = lesson.learning?.blocks ?? [];
  const examples = blocks.flatMap(b => b.examples ?? []);
  const practice = lesson.learning?.practice?.filter(q => ['article','conjugation','correction'].includes(q.type)) ?? [];
  return <Segments language={language} options={['explanation','examples','practice'] as const}>
    {tab => {
      if (tab === 'examples') return <>
        {(examples.length ? examples : g.examples).map((item,i) => <Reveal key={i} item={item} language={language} />)}
        {g.pronouns.map((item,i) => <Reveal key={i} item={item} language={language} />)}
        {!examples.length && !g.examples.length && !g.pronouns.length && <AppText>{ui.unavailable}</AppText>}
      </>;
      if (tab === 'practice') {
        if (practice.length) return practice.map(q => <QuestionCard key={q.id} q={q} language={language} />);
        if (!lesson.exercises.correction.length) return <AppText>{ui.unavailable}</AppText>;
        return lesson.exercises.correction.map((q,i) => <QuestionCard key={i} language={language} q={{
          id: String(i), type: 'correction', prompt: lesson.exercises.instructions.correction, de: q.incorrect,
          accepted: [[q.answer]], explanation: q.feedback, caseSensitive: true, ignorePunctuation: true, skill: 'language',
        }} />);
      }
      return <>
        <PremiumCard style={s.card}>
          <AppText variant="headline" style={s.heading}>{ui.explanation}</AppText>
          <AppText>{g.explanation[language]}</AppText>
          {!blocks.length && !!Object.keys(g.sein).length && <>
            <AppText variant="headline" style={s.heading}>{ui.conjugation}</AppText>
            <GermanTable rows={Object.entries(g.sein)} />
          </>}
        </PremiumCard>
        {blocks.map((block,i) => <PremiumCard key={i} style={s.card}>
          {block.type === 'guidance' && <AnimatedFritz size={88} restPose="encouraging" />}
          <AppText variant="headline" style={s.heading}>{block.title[language]}</AppText>
          {block.body && <AppText>{block.body[language]}</AppText>}
          {block.rows && <GermanTable rows={block.rows} />}
          {block.parts && <View style={[s.line, { flexWrap: 'wrap', gap: 8 }]}>
            {block.parts.map((part,j) => <GermanText key={j} style={{ color: tones[j % tones.length] }}>{part}</GermanText>)}
          </View>}
          {block.incorrect && <GermanText style={s.incorrect}>{block.incorrect}</GermanText>}
          {block.examples?.map((item,j) => <Reveal key={j} item={item} language={language} />)}
        </PremiumCard>)}
        <PremiumCard style={s.tip}>
          <AppText variant="label" style={s.tipTitle}>{ui.tip}</AppText>
          <AppText>{g.patternNote[language]}</AppText>
          <AppText>{g.register[language]}</AppText>
        </PremiumCard>
      </>;
    }}
  </Segments>;
}

const s = StyleSheet.create({
  card: { backgroundColor: '#FFF9EB', borderColor: '#D9C096', borderRadius: 20, gap: 12 },
  heading: { color: '#244638', fontSize: 21, lineHeight: 28 },
  table: { direction: 'ltr', borderRadius: 14, borderWidth: 1, borderColor: '#CFB487', overflow: 'hidden' },
  line: { direction: 'ltr', flexDirection: 'row', backgroundColor: '#FFF9ED' },
  cell: { padding: 10, borderEndWidth: 1, borderColor: '#E9D9B9' },
  tinted: { backgroundColor: '#F8ECD4' },
  incorrect: { textDecorationLine: 'line-through', color: '#863D40' },
  tip: { backgroundColor: '#FBEBCF', borderColor: '#CAA267', borderRadius: 18 },
  tipTitle: { color: '#863D40' },
});
