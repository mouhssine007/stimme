import Check from 'lucide-react-native/icons/check';
import ClipboardCheck from 'lucide-react-native/icons/clipboard-check';
import { StyleSheet, View } from 'react-native';
import { AppText, Icon } from '@/components/ui';
import type { JourneyDay } from '@/features/curriculum/journey';
import { colors } from '@/theme';

export function DayNode({ day }: { day: JourneyDay }) {
  const done = day.state === 'completed';
  const exam = day.kind === 'assessment';
  const active = done || day.current;
  return (
    <View style={[styles.node, active && styles.active, exam && styles.exam]}>
      {done || exam ? (
        <Icon icon={done ? Check : ClipboardCheck} size="sm" color={colors.surface} />
      ) : (
        <AppText variant="headline" style={[styles.number, active && styles.light]}>{day.day}</AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  node: {
    width: 37, height: 37, borderRadius: 19, borderWidth: 1.5, borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center', borderColor: colors.primary, backgroundColor: '#FFF9EB',
  },
  active: { backgroundColor: '#19532F', borderStyle: 'solid', borderColor: '#CA9028' },
  exam: { backgroundColor: '#AE721A', borderStyle: 'solid', borderColor: '#E5B652', width: 41, height: 41, borderRadius: 21 },
  number: { fontFamily: 'BodoniModa_700Bold', fontSize: 20, lineHeight: 26, color: colors.primary },
  light: { color: colors.surface },
});
