import Check from 'lucide-react-native/icons/check';
import ClipboardCheck from 'lucide-react-native/icons/clipboard-check';
import Lock from 'lucide-react-native/icons/lock';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Icon } from '@/components/ui';
import type { JourneyDay } from '@/features/curriculum/journey';
import { colors, fontFamilies } from '@/theme';

export const NODE_SIZE = 46;
export const ASSESSMENT_NODE_SIZE = 56;

type Props = { day: JourneyDay; onPress: (day: JourneyDay) => void; style?: ViewStyle };

/**
 * One checkpoint on the map. States are distinguishable without color:
 * check (completed), number on burgundy with gold ring (available),
 * lock (locked), dashed outline (not yet published). Assessments use a
 * larger node with a clipboard mark.
 */
export function DayNode({ day, onPress, style }: Props) {
  const { t } = useTranslation();
  const size = day.kind === 'assessment' ? ASSESSMENT_NODE_SIZE : NODE_SIZE;
  const label = t('learn.nodeA11y', { day: day.day, state: t(`learn.state.${day.state}`) });

  let content;
  if (day.state === 'completed') content = <Icon icon={Check} size="md" color={colors.onPrimary} />;
  else if (day.state === 'locked') content = <Icon icon={Lock} size="md" color={colors.accentGold} />;
  else if (day.kind === 'assessment')
    content = (
      <Icon
        icon={ClipboardCheck}
        size="lg"
        color={day.state === 'available' ? colors.onPrimary : colors.textSecondary}
      />
    );
  else
    content = (
      <Text style={[styles.number, day.state === 'available' ? styles.numberOn : styles.numberMuted]}>
        {day.day}
      </Text>
    );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: day.state === 'unpublished' }}
      onPress={() => onPress(day)}
      hitSlop={6}
      style={({ pressed }) => [
        styles.node,
        { width: size, height: size, borderRadius: size / 2 },
        stateStyle[day.state],
        day.current && styles.current,
        pressed && styles.pressed,
        style,
      ]}
    >
      <View style={styles.inner}>{content}</View>
    </Pressable>
  );
}

const stateStyle = StyleSheet.create({
  completed: { backgroundColor: colors.primary, borderColor: colors.accentGold, borderWidth: 2 },
  available: { backgroundColor: colors.burgundy, borderColor: colors.accentGold, borderWidth: 3 },
  locked: { backgroundColor: colors.surface, borderColor: colors.accentGold, borderWidth: 2 },
  unpublished: {
    backgroundColor: colors.background,
    borderColor: colors.textSecondary,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
});

const styles = StyleSheet.create({
  node: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: colors.navy,
    shadowOpacity: 0.18,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  inner: { alignItems: 'center', justifyContent: 'center' },
  current: { transform: [{ scale: 1.12 }] },
  pressed: { opacity: 0.85 },
  number: { fontFamily: fontFamilies.serifBold, fontSize: 20, lineHeight: 24, writingDirection: 'ltr' },
  numberOn: { color: colors.onPrimary },
  numberMuted: { color: colors.textSecondary },
});
