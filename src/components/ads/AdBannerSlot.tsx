import { StyleSheet, Text, View } from 'react-native';
import { FEATURES } from '@/config/features';
import { colors, radii, spacing } from '@/theme';

type Placement = 'home';

/**
 * Adaptive banner placement (docs/ADMOB_PLACEMENTS.md). The AdMob SDK and
 * UMP consent arrive in Phase 6 behind FEATURES.bannerAds. Until then this
 * renders nothing in release builds; dev builds outline the reserved slot so
 * the placement can be reviewed. The container collapses on no-fill.
 */
export function AdBannerSlot({ placement }: { placement: Placement }) {
  if (FEATURES.bannerAds) {
    // Phase 6: render the adaptive banner for this placement here.
    return null;
  }
  if (!__DEV__) return null;
  return (
    <View style={styles.devSlot} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Text style={styles.devText}>Ad · adaptive banner · {placement} (Phase 6)</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  devSlot: {
    height: 56,
    marginHorizontal: spacing.lg,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devText: { fontSize: 10, color: colors.textSecondary },
});
