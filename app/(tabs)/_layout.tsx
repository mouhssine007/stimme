import CircleUserRound from 'lucide-react-native/icons/circle-user-round';
import Headphones from 'lucide-react-native/icons/headphones';
import House from 'lucide-react-native/icons/house';
import LibraryBig from 'lucide-react-native/icons/library-big';
import type { LucideIcon } from 'lucide-react-native';
import MapIcon from 'lucide-react-native/icons/map';
import Mic from 'lucide-react-native/icons/mic';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { FritzWelcomes } from '@/components/companion';
import { Icon } from '@/components/ui';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, fontFamilies, radii } from '@/theme';

const TABS: { name: string; icon: LucideIcon }[] = [
  { name: 'home', icon: House },
  { name: 'learn', icon: MapIcon },
  { name: 'speak', icon: Mic },
  { name: 'listen', icon: Headphones },
  { name: 'library', icon: LibraryBig },
  { name: 'profile', icon: CircleUserRound },
];

function TabIcon({ icon, focused }: { icon: LucideIcon; focused: boolean }) {
  return (
    <View style={[styles.pill, focused && styles.pillActive]}>
      <Icon icon={icon} size="md" color={focused ? colors.primary : colors.textSecondary} />
    </View>
  );
}

/** Six primary tabs (spec §9). React Navigation mirrors the order in RTL. */
export default function TabsLayout() {
  const { t } = useTranslation();
  const isArabic = useLanguageStore((s) => s.language === 'ar');
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarStyle: styles.bar,
          tabBarLabelStyle: {
            fontFamily: isArabic ? fontFamilies.arabicSemiBold : fontFamilies.sansMedium,
            fontSize: 11,
          },
          tabBarAllowFontScaling: false,
          sceneStyle: { backgroundColor: colors.background },
        }}
      >
        {TABS.map(({ name, icon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title: t(`tabs.${name}`),
              tabBarIcon: ({ focused }) => <TabIcon icon={icon} focused={focused} />,
            }}
          />
        ))}
      </Tabs>
      <FritzWelcomes />
    </>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.surface, borderTopColor: colors.border, borderTopWidth: 1 },
  pill: { width: 44, height: 28, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
  pillActive: { backgroundColor: colors.sage },
});
