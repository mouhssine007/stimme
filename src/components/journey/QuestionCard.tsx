import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, GermanText, PremiumCard, SecondaryButton, TextField } from '@/components/ui';
import { WineButton } from './ModuleKit';
import { verdict, type Verdict } from '@/features/curriculum/engine';
import { FritzController } from '@/features/fritz/FritzController';
import type { Question } from '@/schemas/learning';
import { Track } from './AudioTools';
import { ModuleArt } from './ModuleArt';
import { engineLabels, type Language } from './engineLabels';

/** One colour per article everywhere in the app (vocabulary, exercises, review). */
export const articleColors: Record<string, string> = { der: '#245678', die: '#863D40', das: '#244638' };

/**
 * Generic renderer for every exercise type in `exerciseTypes`. Layout is
 * chosen from the data (options, prompts, images), never from a lesson.
 * - options present: chips (radio, checkbox for `multiple`, token bank for *Order)
 * - otherwise: one LTR text field per accepted slot (blanks, dictation, translation …)
 */
export function QuestionCard({ q, language, value, onChange, exam, submitted, onSubmit, onRetry, flat }: {
  q: Question; language: Language; value?: string[]; onChange?: (response: string[]) => void;
  exam?: boolean; submitted?: boolean; onSubmit?: (response: string[], result: Verdict) => void; onRetry?: () => void;
  /** Render without its own card (inside a Sheet). */ flat?: boolean;
}) {
  const [response, update] = useState<string[]>([]);
  const [checked, check] = useState(false);
  const [tokens, order] = useState<number[]>([]);
  const input = value ?? response;
  function change(next: string[]) { update(next); onChange?.(next); }
  const show = submitted || (!exam && checked);
  const ui = engineLabels[language];
  const ordering = q.type.endsWith('Order');
  const multi = q.type === 'multiple';
  const result = verdict(q, input);
  const valid = result === 'correct';
  const fields = multi || ordering ? [q.accepted[0]] : q.accepted;
  const correctSet = new Set(q.accepted.flat());
  const Wrap = flat ? View : PremiumCard;
  return <Wrap style={flat ? s.flat : s.card}>
    {!!q.instructions && <AppText variant="caption" tone="secondary">{q.instructions[language]}</AppText>}
    <AppText variant="label" style={s.prompt}>{q.prompt[language]}</AppText>
    {!!q.de && <GermanText variant="headline" center style={s.german}>{q.de}</GermanText>}
    {q.illustration && <View style={s.center}><ModuleArt name={q.illustration} width={160} height={100} /></View>}
    {q.audio && <Track path={q.audio} />}
    {ordering && <View style={s.answerLine}>
      <GermanText style={s.german}>{input[0] || '…'}</GermanText>
      {!show && !!tokens.length && <SecondaryButton label={ui.reset} onPress={() => { order([]); change([]); }} />}
    </View>}
    {fields.map((_, i) => <View key={i} style={s.slot}>
      {q.images?.[i] && <ModuleArt name={q.images[i]!} width={120} height={88} />}
      {q.prompts?.[i] && <GermanText variant="label">{q.prompts[i]}</GermanText>}
      {q.options ? <View style={[s.options, (q.type === 'single' || q.type === 'boolean') && s.column]}>
        {q.options.map((option, j) => {
          const selected = ordering ? tokens.includes(j) : multi ? input.includes(option) : input[i] === option;
          const right = show && !ordering && (multi ? correctSet.has(option) : q.accepted[i]?.includes(option));
          const wrong = show && selected && !right && !ordering;
          const tint = q.type === 'article' ? articleColors[option.toLocaleLowerCase('de')] : undefined;
          return <Pressable key={j} accessibilityRole={ordering ? 'button' : multi ? 'checkbox' : 'radio'}
            accessibilityLabel={option} accessibilityLanguage="de-DE"
            disabled={show || (ordering && selected)} accessibilityState={{ checked: selected, disabled: show }}
            style={[s.option, (q.type === 'single' || q.type === 'boolean') && s.wide, selected && s.selected,
              right && s.right, wrong && s.wrong, ordering && selected && s.used, tint ? { borderColor: tint } : null]}
            onPress={() => {
              if (ordering) {
                const next = [...tokens, j];
                order(next);
                change([next.map(k => q.options![k]).join(' ')]);
              } else if (multi) change(selected ? input.filter(v => v !== option) : [...input, option]);
              else change(fields.map((_, k) => k === i ? option : input[k] ?? ''));
            }}>
            <View style={[s.dot, selected && s.dotOn, tint ? { borderColor: tint } : null]} />
            {q.optionImages?.[j] && <ModuleArt name={q.optionImages[j]} width={88} height={96} />}
            <GermanText variant="body" style={[s.optionText, tint ? { color: tint, fontFamily: 'Manrope_600SemiBold' } : null]}>{option}</GermanText>
            {right && <View style={s.markDot}><AppText style={s.mark}>✓</AppText></View>}
          </Pressable>;
        })}
      </View> : <TextField label={(q.prompts?.[i] ? '' : ui.yourAnswer + (fields.length > 1 ? ' ' + (i + 1) : ''))
        || ui.yourAnswer} value={input[i] ?? ''} editable={!show} accessibilityLanguage="de-DE"
        autoCapitalize="none" autoCorrect={false} spellCheck={false}
        style={{ textAlign: 'left', writingDirection: 'ltr', fontFamily: 'Manrope_400Regular' }}
        onChangeText={text => change(fields.map((_, k) => k === i ? text : input[k] ?? ''))} />}
    </View>)}
    {show ? <View style={[s.feedback, valid ? s.good : s.bad]} accessibilityLiveRegion="polite">
      <View style={s.fbHead}>
        <View style={[s.fbIcon, { backgroundColor: valid ? '#244638' : '#863D40' }]}>
          <AppText style={{ color: '#FFF9EE' }}>{valid ? '✓' : '!'}</AppText>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          {valid && <GermanText variant="label" style={{ color: '#244638' }}>Richtig!</GermanText>}
          <AppText variant="label" style={{ color: valid ? '#244638' : '#863D40' }}>
            {valid ? ui.correct : result === 'capitalization' ? ui.capitalization : ui.revise}
          </AppText>
        </View>
      </View>
      {!valid && <>
        <AppText variant="caption">{ui.correctAnswer}</AppText>
        <GermanText variant="label">{q.accepted.map(a => a.join(' / ')).join(' · ')}</GermanText>
      </>}
      <AppText>{q.explanation[language]}</AppText>
      {!exam && !submitted && !valid && <WineButton tone="cream" label={ui.retry} onPress={() => {
        check(false); change([]); order([]); onRetry?.();
      }} />}
    </View> : !exam && <WineButton label={ui.check} disabled={!input.length || input.some(v => !v.trim())}
      onPress={() => {
        check(true); onSubmit?.(input, result);
        FritzController.emit(valid ? 'answerCorrect' : 'answerIncorrect');
      }} />}
  </Wrap>;
}

const s = StyleSheet.create({
  card: { gap: 12, backgroundColor: '#FFF9EB', borderColor: '#DCC69C', borderRadius: 22 },
  flat: { gap: 12, paddingVertical: 4 },
  prompt: { color: '#1F2B25', fontSize: 17, lineHeight: 25 },
  german: { color: '#1F2B25', paddingVertical: 6 },
  center: { alignItems: 'center' },
  answerLine: { gap: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: '#C9A86E', backgroundColor: '#FFFDF6' },
  slot: { gap: 8 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, direction: 'ltr' },
  column: { flexDirection: 'column' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, paddingHorizontal: 16, minHeight: 52,
    minWidth: 52, borderWidth: 1, borderColor: '#E0CCA4', borderRadius: 26, backgroundColor: '#FBF3E2' },
  wide: { alignSelf: 'stretch' },
  selected: { backgroundColor: '#EFE6CC', borderColor: '#967341' },
  right: { backgroundColor: '#E8EEDC', borderColor: '#9DB78F' },
  wrong: { backgroundColor: '#F6E1DF', borderColor: '#863D40' },
  used: { opacity: 0.4 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: '#967341', backgroundColor: '#FFFDF6' },
  dotOn: { borderColor: '#244638', borderWidth: 6 },
  optionText: { flex: 1, fontSize: 18 },
  markDot: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#244638', alignItems: 'center', justifyContent: 'center' },
  mark: { color: '#FFF9EE', fontSize: 16 },
  feedback: { gap: 8, padding: 14, borderRadius: 20, borderWidth: 1 },
  fbHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fbIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  good: { backgroundColor: '#E3EFD6', borderColor: '#A9C79A' },
  bad: { backgroundColor: '#F8EAE6', borderColor: '#D6A49F' },
});
