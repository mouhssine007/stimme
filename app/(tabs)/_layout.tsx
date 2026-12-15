import {useAdLifecycle} from '@/components/ads/manager';
import { VoiceManager } from '@/features/fritz/VoiceManager';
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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FritzWelcomes } from '@/components/companion';
import { Icon } from '@/components/ui';
import { useLanguageStore } from '@/stores/languageStore';
import { colors, fontFamilies, radii } from '@/theme';

const TABS: { name: string; icon: LucideIcon }[] = [
  { name: 'home', icon: House },
  { name: 'learn', icon: MapIcon },
  { name: 'speak', icon: Mic },
  { name: 'listen', icon: Headphones },
  { name: 'stories', icon: LibraryBig },
  { name: 'profile', icon: CircleUserRound },
];

const IVORY_72 = 'rgba(255, 252, 245, 0.72)';
const IVORY_14 = 'rgba(255, 252, 245, 0.14)';

function TabIcon({ icon, focused }: { icon: LucideIcon; focused: boolean }) {
  return <Icon icon={icon} size="lg" color={focused ? '#FFDA80' : IVORY_72} />;
}

/** Deep forest-green bar with rounded top corners over the parchment page. */
function TabBarBackground() {
  return (
    <View style={styles.barBackdrop}>
      <View style={styles.barSurface} />
    </View>
  );
}

/** Six primary tabs (spec §9). React Navigation mirrors the order in RTL. */
export default function TabsLayout() {
  useAdLifecycle();
  const { t } = useTranslation();
  const isArabic = useLanguageStore((s) => s.language === 'ar');
  const insets = useSafeAreaInsets();
  return (
    <>
      <Tabs
        screenListeners={{ tabPress: () => VoiceManager.stop(), blur: () => VoiceManager.stop() }}
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.onPrimary,
          tabBarInactiveTintColor: IVORY_72,
          tabBarActiveBackgroundColor: IVORY_14,
          tabBarStyle: [styles.bar, { height: 74 + insets.bottom, paddingBottom: insets.bottom }],
          tabBarItemStyle: styles.item,
          tabBarBackground: TabBarBackground,
          tabBarLabelStyle: {
            fontFamily: isArabic ? fontFamilies.arabicMedium : fontFamilies.sansMedium,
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
            listeners={name==='learn'?({navigation,route})=>({
              tabPress:()=>{ if (route.params && 'lesson' in route.params && route.params.lesson) navigation.setParams({lesson:'',fromWeek:''}); },
            }):undefined}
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
  bar: {
    backgroundColor: 'transparent',
    borderTopWidth: 0,
    elevation: 0,
    paddingTop: 8,
    paddingHorizontal: 6,
  },
  item: { borderRadius: radii.pill, marginHorizontal: 2, marginBottom: 6, overflow: 'hidden', paddingTop: 6 },
  barBackdrop: { flex: 1, backgroundColor: colors.background },
  barSurface: { flex: 1, backgroundColor: colors.primary, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
});
