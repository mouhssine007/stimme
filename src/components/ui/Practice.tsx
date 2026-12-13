import ChevronDown from 'lucide-react-native/icons/chevron-down';
import ChevronUp from 'lucide-react-native/icons/chevron-up';
import Headphones from 'lucide-react-native/icons/headphones';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';
import { Illustration } from './Illustration';
import { PremiumCard } from './PremiumCard';
import { Watercolor } from './Watercolor';

export function PracticeHeader({ title, subtitle, speak }: { title: string; subtitle: string; speak?: boolean }) {
  return (
    <View style={styles.header}>
      <View style={styles.scene}>
        <Watercolor scene={speak ? 'hills' : 'bridge'} />
      </View>
      {speak && <Illustration id="FR-03" style={styles.fox} contentFit="contain" />}
      <AppText variant="display" accessibilityRole="header" style={styles.title}>{title}</AppText>
      <AppText variant="small">{subtitle}</AppText>
    </View>
  );
}

type Props = {
  title: string;
  caption: string;
  scene?: 'meeting' | 'market' | 'cafe';
  children: ReactNode;
};

export function PracticeCard({ title, caption, scene, children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <PremiumCard style={styles.card}>
      <Pressable style={styles.row} accessibilityRole="button" accessibilityState={{ expanded: open }}
        onPress={() => setOpen(value => !value)}>
        {scene ? (
          <View style={styles.thumb}><Watercolor scene={scene} /></View>
        ) : (
          <View style={styles.badge}><Icon icon={Headphones} color={colors.surface} size="xl" /></View>
        )}
        <View style={styles.text}>
          <AppText variant="headline" style={styles.label}>{title}</AppText>
          <AppText variant="caption" style={styles.caption}>{caption}</AppText>
        </View>
        <View style={styles.arrow}>
          <Icon icon={open ? ChevronUp : ChevronDown} size="sm" color={colors.surface} />
        </View>
      </Pressable>
      {open && <View style={styles.details}>{children}</View>}
    </PremiumCard>
  );
}

const styles = StyleSheet.create({
  header: { marginHorizontal: -spacing.lg, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 144, overflow: 'hidden' },
  scene: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 134, overflow: 'hidden' },
  fox: { position: 'absolute', bottom: -26, end: -20, width: 185, height: 185 },
  title: { fontSize: 38, lineHeight: 46, color: colors.primary },
  card: { padding: 10, borderRadius: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 84 },
  thumb: { width: '31%', height: 84, borderRadius: 13, overflow: 'hidden' },
  text: { flex: 1, gap: 6 },
  label: { fontSize: 20, lineHeight: 24 },
  caption: { alignSelf: 'flex-start', backgroundColor: '#F6E8CD', borderRadius: 12, paddingHorizontal: 9, paddingVertical: 3 },
  badge: { width: 65, height: 65, borderRadius: 22, backgroundColor: '#742A32', alignItems: 'center', justifyContent: 'center' },
  arrow: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  details: { gap: 8, padding: 6 },
});
