import { useTranslation } from 'react-i18next';
import type { ViewStyle } from 'react-native';
import type { IllustrationId } from '@/assets/illustrations';
import { Illustration } from '@/components/ui/Illustration';

export type FritzState = 'welcome' | 'studying' | 'listening' | 'speaking' | 'celebrating' | 'encouraging';

/** Fritz states map to ASSET_MANIFEST FR-01..06. */
const FRITZ_ID: Record<FritzState, IllustrationId> = {
  welcome: 'FR-01',
  studying: 'FR-02',
  listening: 'FR-03',
  speaking: 'FR-04',
  celebrating: 'FR-05',
  encouraging: 'FR-06',
};

type Props = { state: FritzState; size?: number; style?: ViewStyle };

/**
 * Fritz, the illustrated fox companion. Renders the delivered watercolor
 * state, or a same-size placeholder slot until the art is delivered.
 */
export function FritzMascot({ state, size = 96, style }: Props) {
  const { t } = useTranslation();
  return (
    <Illustration
      id={FRITZ_ID[state]}
      style={{ width: size, height: size, ...style }}
      contentFit="contain"
      accessibilityLabel={t('fritz.a11y')}
    />
  );
}
