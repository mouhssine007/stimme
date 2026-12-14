import type { ReactElement } from 'react';
import { View } from 'react-native';
import { AppText } from '@/components/ui';
import { useTranslation } from 'react-i18next';

type Placement = 'home' | 'home-native' | 'home-bottom';

/** Only mount a filled creative. Consent, loading and density policy belong to the future ad provider. */
export function AdBannerSlot({ creative }: { placement: Placement; creative?: ReactElement }) {
  const { t } = useTranslation();
  if (!creative) return null;
  return (
    <View style={{ marginVertical: 24, marginHorizontal: 16, gap: 6 }}>
      <AppText variant="caption" tone="secondary">
        {t('home.advertisement')}
      </AppText>
      {creative}
    </View>
  );
}
