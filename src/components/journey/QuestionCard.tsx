import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText, GermanText, PremiumCard, SecondaryButton, TextField } from '@/components/ui';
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
export function QuestionCard({ q, language, value, onChange, exam, submitted, onSubmit, onRetry }: {
  q: Question; language: Language; value?: string[]; onChange?: (response: string[]) => void;
  exam?: boolean; submitted?: boolean; onSubmit?: (response: string[], result: Verdict) => void; onRetry?: () => void;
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
  return <PremiumCard style={s.card}>
    {!!q.instructions && <AppText variant="caption" tone="secondary">{q.instructions[language]}</AppText>}
    <AppText variant="label" style={s.prompt}>{q.prompt[language]}</AppText>
    {!!q.de && <GermanText variant="headline" style={s.german}>{q.de}</GermanText>}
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
            <GermanText variant="body" style={[s.optionText, tint ? { color: tint, fontFamily: 'Manrope_700Bold' } : null]}>{option}</GermanText>
            {right && <AppText style={s.mark}>✓</AppText>}
          </Pressable>;
        })}
      </View> : <TextField label={(q.prompts?.[i] ? '' : ui.yourAnswer + (fields.length > 1 ? ' ' + (i + 1) : ''))
        || ui.yourAnswer} value={input[i] ?? ''} editable={!show} accessibilityLanguage="de-DE"
        autoCapitalize="none" autoCorrect={false} spellCheck={false}
        style={{ textAlign: 'left', writingDirection: 'ltr', fontFamily: 'Manrope_400Regular' }}
        onChangeText={text => change(fields.map((_, k) => k === i ? text : input[k] ?? ''))} />}
    </View>)}
    {show ? <View style={[s.feedback, valid ? s.good : s.bad]} accessibilityLiveRegion="polite">
      <AppText variant="label" style={{ color: valid ? '#244638' : '#863D40' }}>
        {valid ? '✓ ' + ui.correct : result === 'capitalization' ? ui.capitalization : ui.revise}
      </AppText>
      {!valid && <>
        <AppText variant="caption">{ui.correctAnswer}</AppText>
        <GermanText>{q.accepted.map(a => a.join(' / ')).join(' · ')}</GermanText>
      </>}
      <AppText>{q.explanation[language]}</AppText>
      {!exam && !submitted && !valid && <SecondaryButton label={ui.retry} onPress={() => {
        check(false); change([]); order([]); onRetry?.();
      }} />}
    </View> : !exam && <SecondaryButton label={ui.check} disabled={!input.length || input.some(v => !v.trim())}
      onPress={() => {
        check(true); onSubmit?.(input, result);
        FritzController.emit(valid ? 'answerCorrect' : 'answerIncorrect');
      }} />}
  </PremiumCard>;
}

const s = StyleSheet.create({
  card: { gap: 12, backgroundColor: '#FFF9EB', borderColor: '#D9C096', borderRadius: 20 },
  prompt: { color: '#244638', fontSize: 16, lineHeight: 24 },
  german: { color: '#1F2B25' },
  center: { alignItems: 'center' },
  answerLine: { gap: 8, padding: 12, borderRadius: 14, borderWidth: 1, borderStyle: 'dashed', borderColor: '#C9A86E', backgroundColor: '#FFFDF6' },
  slot: { gap: 6 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, direction: 'ltr' },
  column: { flexDirection: 'column' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, paddingHorizontal: 14, minHeight: 48,
    minWidth: 48, borderWidth: 1, borderColor: '#CDB080', borderRadius: 24, backgroundColor: '#FFFDF6' },
  wide: { alignSelf: 'stretch' },
  selected: { backgroundColor: '#F1E4C4', borderColor: '#967341' },
  right: { backgroundColor: '#E4EEDC', borderColor: '#244638' },
  wrong: { backgroundColor: '#F6E1DF', borderColor: '#863D40' },
  used: { opacity: 0.4 },
  dot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: '#967341' },
  dotOn: { backgroundColor: '#244638', borderColor: '#244638' },
  optionText: { flexShrink: 1 },
  mark: { color: '#244638', fontSize: 18 },
  feedback: { gap: 6, padding: 12, borderRadius: 16, borderWidth: 1 },
  good: { backgroundColor: '#EAF2E3', borderColor: '#9DB78F' },
  bad: { backgroundColor: '#F8EAE6', borderColor: '#D6A49F' },
});
