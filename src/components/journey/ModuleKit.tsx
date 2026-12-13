import type { LucideIcon } from 'lucide-react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Lightbulb from 'lucide-react-native/icons/lightbulb';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { AppText, GermanText, Icon } from '@/components/ui';
import { engineLabels, type Language } from './engineLabels';

/** Shared pieces of the module screens (approved reference sheet, 2026-12-13). */
export const C = {
  parchment: '#F5F0E4', paper: '#FFF9EB', paperDeep: '#F6EBD3', green: '#244638', wine: '#863D40',
  gold: '#967341', goldSoft: '#B08A4A', line: '#DCC69C', ink: '#1F2B25', muted: '#6E6658',
};

/** Ivory card with a soft gold border, as in the reference. */
export function Sheet({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  return <View style={[k.sheet, style]}>{children}</View>;
}

/** Cream header band at the top of a card ("Comprehension", "Beispiel", "Wortschatz"). */
export function Band({ children, german }: { children?: ReactNode; german?: string }) {
  return <View style={k.band}>
    {german ? <GermanText variant="label" style={k.bandText}>{german}</GermanText> : null}
    {children ? <AppText variant="label" style={k.bandText}>{children}</AppText> : null}
  </View>;
}

/** Burgundy full-width action (Check, Submit, Start, Listen & Repeat). */
export function WineButton({ label, onPress, icon, disabled, loading, tone = 'wine' }: {
  label: string; onPress: () => void; icon?: LucideIcon; disabled?: boolean; loading?: boolean;
  tone?: 'wine' | 'green' | 'cream';
}) {
  const bg = tone === 'green' ? C.green : tone === 'cream' ? '#F7EBD0' : C.wine;
  const fg = tone === 'cream' ? C.green : '#FFF9EE';
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled, busy: !!loading }}
    disabled={disabled || loading} onPress={onPress}
    style={({ pressed }) => [k.wine, { backgroundColor: bg }, tone === 'cream' && k.creamBorder,
      (disabled || pressed) && { opacity: disabled ? 0.45 : 0.85 }]}>
    {loading ? <ActivityIndicator color={fg} /> : <>
      {icon && <Icon icon={icon} size="md" color={fg} />}
      <AppText variant="label" style={[k.wineText, { color: fg }]} numberOfLines={2}>{label}</AppText>
    </>}
  </Pressable>;
}

/** Round icon button (audio, play, pager arrows). */
export function RoundButton({ icon, label, onPress, color = C.green, size = 52, disabled, directional }: {
  icon: LucideIcon; label: string; onPress: () => void; color?: string; size?: number; disabled?: boolean; directional?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={6}
    style={({ pressed }) => [k.round, { width: size, height: size, borderRadius: size / 2, backgroundColor: color },
      (disabled || pressed) && { opacity: disabled ? 0.3 : 0.85 }]}>
    <Icon icon={icon} size={size > 50 ? 'lg' : 'md'} color="#FFF9EE" directional={directional} />
  </Pressable>;
}

/** Previous / next burgundy arrows that sit on the sides of a card. */
export function SideArrows({ language, onPrevious, onNext }: {
  language: Language; onPrevious?: () => void; onNext?: () => void;
}) {
  const ui = engineLabels[language];
  return <View style={k.arrows} pointerEvents="box-none">
    <RoundButton icon={ChevronLeft} directional label={ui.previous} size={40} color={C.wine}
      disabled={!onPrevious} onPress={() => onPrevious?.()} />
    <RoundButton icon={ChevronRight} directional label={ui.next} size={40} color={C.wine}
      disabled={!onNext} onPress={() => onNext?.()} />
  </View>;
}

/** "Wichtig" / "Tip" box with the gold badge. */
export function TipBox({ title, german, children }: { title: string; german?: string; children: ReactNode }) {
  return <View style={k.tip}>
    <View style={k.tipHead}>
      <View style={k.badge}><Icon icon={Lightbulb} size="sm" color="#FFF9EE" /></View>
      {german ? <GermanText variant="label" style={k.tipGerman}>{german}</GermanText> : null}
      <AppText variant="label" style={k.tipTitle}>{german ? `(${title})` : title}</AppText>
    </View>
    {children}
  </View>;
}

/** Numbered step (pronunciation instructions). */
export function Step({ n, children }: { n: number; children: ReactNode }) {
  return <View style={k.step}>
    <View style={k.stepDot}><AppText variant="label" style={{ color: C.ink }}>{n}</AppText></View>
    <View style={{ flex: 1, gap: 2 }}>{children}</View>
  </View>;
}

const k = StyleSheet.create({
  sheet: { backgroundColor: C.paper, borderRadius: 22, borderWidth: 1, borderColor: C.line, padding: 14, gap: 12,
    shadowColor: '#7A5A2A', shadowOpacity: 0.08, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 1 },
  band: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, backgroundColor: C.paperDeep,
    marginHorizontal: -14, marginTop: -14, paddingHorizontal: 14, paddingVertical: 10, borderTopLeftRadius: 22, borderTopRightRadius: 22 },
  bandText: { color: C.green, fontSize: 16 },
  wine: { minHeight: 54, borderRadius: 27, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    paddingHorizontal: 20, flex: 1 },
  creamBorder: { borderWidth: 1, borderColor: C.line },
  wineText: { fontSize: 16, textAlign: 'center' },
  round: { alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: '#FFF9EB',
    shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 3 },
  arrows: { position: 'absolute', start: -20, end: -20, top: '42%', flexDirection: 'row', justifyContent: 'space-between' },
  tip: { backgroundColor: '#FBF1DC', borderRadius: 18, borderWidth: 1, borderColor: '#E2C995', padding: 14, gap: 8 },
  tipHead: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  badge: { width: 26, height: 26, borderRadius: 13, backgroundColor: C.gold, alignItems: 'center', justifyContent: 'center' },
  tipGerman: { color: C.wine, fontSize: 17 },
  tipTitle: { color: C.wine },
  step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 4 },
  stepDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#EBD7AE', alignItems: 'center', justifyContent: 'center' },
});
