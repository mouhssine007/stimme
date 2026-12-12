import { Image, type ImageSource } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { colors, fontFamilies } from '@/theme';
import { AppText } from '@/components/ui/AppText';

export type FritzState = 'welcome' | 'studying' | 'listening' | 'speaking' | 'celebrating' | 'encouraging';

/**
 * Production art per state (ASSET_MANIFEST FR-01..06). Empty until the
 * illustrations are delivered; then add e.g.
 *   welcome: require('../../../assets/illustrations/fritz/fritz-welcome.webp')
 */
const FRITZ_ART: Partial<Record<FritzState, ImageSource>> = {};

type Props = { state: FritzState; size?: number };

/**
 * Fritz, the learning companion. Until the watercolor states exist this
 * renders a token-based monogram medallion (no generated fox artwork).
 */
export function FritzMascot({ state, size = 96 }: Props) {
  const { t } = useTranslation();
  const art = FRITZ_ART[state];
  if (art) {
    return (
      <Image
        source={art}
        style={{ width: size, height: size }}
        contentFit="contain"
        accessibilityLabel={t('fritz.a11y')}
      />
    );
  }
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('fritz.a11y')}
      style={[styles.medallion, { width: size, height: size, borderRadius: size / 2 }]}
    >
      <View style={[styles.inner, { borderRadius: size / 2 - 4 }]}>
        <AppText
          style={{ fontFamily: fontFamilies.serifBold, fontSize: size * 0.42, lineHeight: size * 0.5, color: colors.surface }}
        >
          F
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  medallion: { padding: 3, backgroundColor: colors.accentGold },
  inner: { flex: 1, backgroundColor: colors.burgundy, alignItems: 'center', justifyContent: 'center' },
});
