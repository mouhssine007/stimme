import Check from 'lucide-react-native/icons/check';
import ClipboardCheck from 'lucide-react-native/icons/clipboard-check';
import Lock from 'lucide-react-native/icons/lock';
import { StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/ui';
import type { JourneyDay } from '@/features/curriculum/journey';
import { colors, fontFamilies } from '@/theme';

export const NODE_SIZE = 40;

/** Opaque gold tint (accentGold over surface), so the dotted path never shows through. */
const GOLD_TINT = '#EFE4CC';

/**
 * Checkpoint circle, drawn in code with Lucide icons (no image assets):
 * completed = green + check, available = burgundy, in progress = gold frame,
 * locked = lock in a gold circle, not yet published = dashed outline,
 * weekly assessment = clipboard. Each state has its own shape cue, not only a color.
 */
export function DayNode({ day }: { day: JourneyDay }) {
  const look = day.state === 'available' && day.inProgress ? 'inProgress' : day.state;

  let content;
  if (day.state === 'completed') content = <Icon icon={Check} size="md" color={colors.onPrimary} />;
  else if (day.state === 'locked') content = <Icon icon={Lock} size="sm" color={colors.textPrimary} />;
  else if (day.kind === 'assessment') content = <Icon icon={ClipboardCheck} size="md" color={tint[look]} />;
  else content = <Text style={[styles.number, { color: tint[look] }]}>{day.day}</Text>;

  return <View style={[styles.node, looks[look], day.current && styles.current]}>{content}</View>;
}

const tint = {
  completed: colors.onPrimary,
  available: colors.onPrimary,
  inProgress: colors.burgundy,
  locked: colors.textPrimary,
  unpublished: colors.textSecondary,
} as const;

const looks = StyleSheet.create({
  completed: { backgroundColor: colors.primary, borderColor: colors.accentGold, borderWidth: 1.5 },
  available: { backgroundColor: colors.burgundy, borderColor: colors.burgundy, borderWidth: 1.5 },
  inProgress: { backgroundColor: colors.surface, borderColor: colors.accentGold, borderWidth: 3 },
  locked: { backgroundColor: GOLD_TINT, borderColor: colors.accentGold, borderWidth: 1.5 },
  unpublished: {
    backgroundColor: colors.background,
    borderColor: colors.textSecondary,
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
});

const styles = StyleSheet.create({
  node: {
    width: NODE_SIZE,
    height: NODE_SIZE,
    borderRadius: NODE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  current: {
    shadowColor: colors.burgundy,
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  number: { fontFamily: fontFamilies.sansSemiBold, fontSize: 15, lineHeight: 20, writingDirection: 'ltr' },
});
