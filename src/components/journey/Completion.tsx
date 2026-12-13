import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { AnimatedFritz } from '@/components/companion';
import { AppText } from '@/components/ui';
import { engineLabels, type Language } from './engineLabels';

export type CompletionKind = 'section' | 'lesson' | 'review' | 'weekly' | 'mastery' | 'milestone';
const titles = {
  section: 'sectionDone', lesson: 'lessonDone', review: 'reviewDone',
  weekly: 'weeklyDone', mastery: 'masteryDone', milestone: 'milestone',
} as const;

/** One result line. `value` must be a recorded fact (never an estimate). */
export type ResultLine = { label: string; value: string; tone?: 'good' | 'muted' | 'warn' };

/**
 * Shared premium completion card for sections, lessons, reviews, weekly
 * assessments and the A1 milestone. It only shows the lines it is given.
 */
export function CompletionCard({ kind, language, subtitle, lines = [], children, encouraging }: {
  kind: CompletionKind; language: Language; subtitle?: string; lines?: ResultLine[];
  children?: ReactNode; encouraging?: boolean;
}) {
  const ui = engineLabels[language];
  return <View style={s.card} accessibilityLiveRegion="polite">
    <View style={s.ribbon} />
    <AnimatedFritz size={kind === 'section' ? 96 : 128} restPose={encouraging ? 'encouraging' : 'celebrating'} />
    <AppText variant="display" center accessibilityRole="header" style={s.title}>{ui[titles[kind]]}</AppText>
    {!!subtitle && <AppText center tone="secondary">{subtitle}</AppText>}
    {kind === 'milestone' && <AppText center>{ui.milestoneBody}</AppText>}
    {lines.length > 0 && <View style={s.table}>
      {lines.map((line, i) => <View key={i} style={[s.line, i > 0 && s.divider]}>
        <AppText variant="label" style={s.flex}>{line.label}</AppText>
        <AppText variant="label" style={[line.tone === 'good' && s.good, line.tone === 'warn' && s.warn,
          line.tone === 'muted' && s.muted]}>{line.value}</AppText>
      </View>)}
    </View>}
    {children}
  </View>;
}

const s = StyleSheet.create({
  card: { backgroundColor: '#FFF9EB', borderWidth: 1, borderColor: '#C9A86E', borderRadius: 24, padding: 18, gap: 12,
    alignItems: 'center', overflow: 'hidden' },
  ribbon: { position: 'absolute', top: 0, start: 0, end: 0, height: 6, backgroundColor: '#967341' },
  title: { color: '#244638', fontSize: 26, lineHeight: 34 },
  table: { alignSelf: 'stretch', borderRadius: 16, borderWidth: 1, borderColor: '#E3D0AC', backgroundColor: '#FFFDF6' },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, paddingVertical: 11 },
  divider: { borderTopWidth: 1, borderTopColor: '#EFE2C6' },
  flex: { flex: 1 },
  good: { color: '#244638' },
  warn: { color: '#863D40' },
  muted: { color: '#6E6658' },
});
