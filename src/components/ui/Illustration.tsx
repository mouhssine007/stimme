import { Image, type ImageContentPosition } from 'expo-image';
import { useId } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { ILLUSTRATIONS, type IllustrationId } from '@/assets/illustrations';
import { colors } from '@/theme';

type Props = {
  id: IllustrationId;
  style?: ViewStyle;
  /** Scene images fill their slot; characters keep their full figure. */
  contentFit?: 'cover' | 'contain';
  /** Focal point for cover crops, e.g. { left: '75%', top: '40%' }. */
  contentPosition?: ImageContentPosition;
  /** Decorative art is hidden from screen readers unless labelled. */
  accessibilityLabel?: string;
};

/**
 * One illustrated slot from ASSET_MANIFEST. Shows the delivered art, or a
 * placeholder that keeps the exact slot size and placement so the layout is
 * already final. Dev builds label the placeholder with the asset to deliver.
 */
export function Illustration({ id, style, contentFit, contentPosition, accessibilityLabel }: Props) {
  const entry = ILLUSTRATIONS[id];
  const a11y = accessibilityLabel
    ? { accessible: true, accessibilityRole: 'image' as const, accessibilityLabel }
    : { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' as const };

  if (entry.source) {
    return (
      <View style={[styles.slot, style]} {...a11y}>
        <Image
          source={entry.source}
          style={StyleSheet.absoluteFill}
          contentFit={contentFit ?? (entry.kind === 'scene' ? 'cover' : 'contain')}
          contentPosition={contentPosition}
          transition={150}
        />
      </View>
    );
  }

  return (
    <View style={[styles.slot, style]} {...a11y}>
      {entry.kind === 'scene' ? <SceneWash /> : <CharacterWash />}
      {__DEV__ ? (
        <View style={styles.tag} pointerEvents="none">
          <Text style={styles.tagText} numberOfLines={2}>
            {id} · {entry.file} · {entry.master}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

/** Soft parchment-to-sage wash standing in for a watercolor scene. */
function SceneWash() {
  const gid = useId();
  return (
    <Svg style={StyleSheet.absoluteFill} preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id={`${gid}s`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={colors.background} />
          <Stop offset="0.55" stopColor={colors.sage} />
          <Stop offset="1" stopColor={colors.sage} stopOpacity={0.55} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill={`url(#${gid}s)`} />
    </Svg>
  );
}

/** Soft oval wash at the character's footprint (no generated artwork). */
function CharacterWash() {
  const gid = useId();
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
      <Defs>
        <RadialGradient id={`${gid}c`} cx="50" cy="55" r="48" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={colors.accentGold} stopOpacity={0.28} />
          <Stop offset="1" stopColor={colors.accentGold} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx="50" cy="55" rx="46" ry="44" fill={`url(#${gid}c)`} />
    </Svg>
  );
}

const styles = StyleSheet.create({
  slot: { overflow: 'hidden' },
  tag: {
    position: 'absolute',
    left: 6,
    right: 6,
    bottom: 6,
    alignItems: 'center',
  },
  tagText: {
    fontSize: 9,
    lineHeight: 12,
    color: colors.textSecondary,
    backgroundColor: 'rgba(255, 252, 245, 0.8)',
    paddingHorizontal: 4,
    borderRadius: 4,
    textAlign: 'center',
  },
});
