import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { FritzController, useFritzController } from '@/features/fritz/FritzController';
import type { FritzEvent } from '@/features/fritz/reactions';
import { colors, radii, spacing } from '@/theme';
import { AnimatedFritz } from './AnimatedFritz';

const EVENTS: FritzEvent[] = [
  'welcomeFirst',
  'welcomeBack',
  'lessonStart',
  'listeningStart',
  'speakingPrompt',
  'answerCorrect',
  'answerIncorrect',
  'lessonComplete',
  'assessmentComplete',
];

/**
 * Development only: fires the same events the lesson, quiz, listening,
 * speaking and assessment flows will emit, to check poses, motion and voice
 * on a device before those flows exist. Never rendered in release builds.
 */
export function FritzDevPanel() {
  const last = useFritzController((s) => s.current);
  if (!__DEV__) return null;
  return (
    <View style={styles.panel}>
      <AppText variant="label">Fritz test (dev only)</AppText>
      <AnimatedFritz restPose="studying" size={150} style={styles.fritz} />
      <AppText variant="caption" tone="secondary">
        {last ? `${last.event} → ${last.pose} / ${last.motion}` : 'idle'}
      </AppText>
      <View style={styles.grid}>
        {EVENTS.map((e) => (
          <Pressable key={e} onPress={() => FritzController.emit(e)} style={styles.chip} accessibilityRole="button">
            <AppText variant="caption">{e}</AppText>
          </Pressable>
        ))}
        <Pressable onPress={() => FritzController.reset()} style={styles.chip} accessibilityRole="button">
          <AppText variant="caption">reset</AppText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.textSecondary,
  },
  fritz: { alignSelf: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
