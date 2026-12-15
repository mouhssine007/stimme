import ar from '../src/localization/ar/common.json';
import en from '../src/localization/en/common.json';
import fs from 'node:fs';
import path from 'node:path';

const keys = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

describe('localization coverage', () => {
  it('Arabic has exactly the English keys', () => {
    // Arabic adds CLDR plural forms (zero, one, two, few, many) next to the shared base key.
    const base = keys(ar).filter((k) => !/_(zero|one|two|few|many|other)$/.test(k) || keys(en).includes(k));
    expect(base.sort()).toEqual(keys(en).sort());
  });
  it('no empty Arabic strings', () => {
    const flat = (o: object): string[] => Object.values(o).flatMap((v) => (typeof v === 'object' ? flat(v) : [v]));
    expect(flat(ar).every((s) => typeof s === 'string' && s.trim().length > 0)).toBe(true);
  });
  it('interpolation variables match between languages', () => {
    const vars = (s: string) => (s.match(/{{\w+}}/g) ?? []).sort().join();
    const get = (o: object, path: string) => path.split('.').reduce<any>((x, k) => x[k], o);
    for (const k of keys(en)) expect(vars(get(ar, k))).toBe(vars(get(en, k)));
  });
});

const lookup = (o: object, key: string) => key.split('.').reduce<any>((x, k) => x[k], o);
const ARABIC = /[؀-ۿ]/;

describe('Arabic terminology (approved glossary)', () => {
  const glossary: Record<string, string> = {
    'learn.section.vocabulary': 'المفردات', 'learn.section.grammar': 'القواعد', 'learn.section.pronunciation': 'النطق',
    'learn.section.listening': 'الاستماع', 'learn.section.reading': 'القراءة', 'learn.section.speaking': 'المحادثة',
    'learn.section.writing': 'الكتابة', 'home.shadowCard': 'المحاكاة الصوتية', 'home.podcastCard': 'بودكاست',
    'tabs.stories': 'القصص', 'browse.cards': 'البطاقات التعليمية', 'learn.section.recall': 'التكرار المتباعد',
    'profile.statsTitle': 'تقدّم التعلّم', 'home.dailyGoal': 'الهدف اليومي', 'home.continueTitle': 'متابعة التعلّم',
    'home.assessmentTitle': 'التقييم الأسبوعي', 'ads.watch': 'شاهد إعلانًا لفتح المحتوى',
  };
  for (const [key, value] of Object.entries(glossary)) {
    it(key + ' uses the approved term', () => expect(lookup(ar, key)).toBe(value));
  }
  it('uses the approved terms in the library labels', () => {
    const { libraryLabels } = require('../src/components/journey/libraryLabels');
    expect(libraryLabels.ar.shadowing).toBe('المحاكاة الصوتية');
    expect(libraryLabels.ar.flashcards).toBe('البطاقات التعليمية');
    expect(Object.keys(libraryLabels.ar).sort()).toEqual(Object.keys(libraryLabels.en).sort());
  });
});

describe('interface strings', () => {
  it('every Arabic string contains Arabic script unless it is a brand or a pure placeholder', () => {
    const flat = (o: object, prefix = ''): [string, string][] =>
      Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, prefix + k + '.') : [[prefix + k, String(v)] as [string, string]]));
    const bad = flat(ar).filter(([, v]) => !ARABIC.test(v) && /[A-Za-z]{3,}/.test(v)).map(([k]) => k);
    expect(bad).toEqual(['app.name']);
  });
  it('no hardcoded English labels in screens (accessibility labels and placeholders)', () => {
    const files: string[] = [];
    const walk = (dir: string) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) walk(p); else if (p.endsWith('.tsx')) files.push(p);
    });
    walk(path.join(__dirname, '../src'));
    walk(path.join(__dirname, '../app'));
    const allowed = ['STIMME · Learn & Speak German', 'Fritz'];
    const found = files.flatMap((f) =>
      [...fs.readFileSync(f, 'utf8').matchAll(/(?:accessibilityLabel|placeholder|label|title)="([A-Za-z][^"]*)"/g)]
        .map((m) => m[1]!).filter((x) => !allowed.includes(x)));
    expect(found).toEqual([]);
  });
});

describe('published educational content has Arabic translations', () => {
  const roots = ['content/bootstrap'].map((r) => path.join(__dirname, '..', r));
  const pairs: { file: string; loc: string; en: string; ar: string }[] = [];
  const walk = (dir: string) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (p.endsWith('.json')) collect(JSON.parse(fs.readFileSync(p, 'utf8')), p, '');
  });
  const collect = (v: unknown, file: string, loc: string): void => {
    if (Array.isArray(v)) return v.forEach((x, i) => collect(x, file, loc + '[' + i + ']'));
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      if (typeof o.en === 'string' && typeof o.ar === 'string') pairs.push({ file, loc, en: o.en, ar: o.ar });
      for (const k in o) collect(o[k], file, loc + '.' + k);
    }
  };
  roots.forEach(walk);
  it('finds the bundled lesson pairs', () => expect(pairs.length).toBeGreaterThan(100));
  it('no empty or copied-English Arabic translations', () => {
    const bad = pairs.filter((p) => !p.ar.trim() || (p.ar.trim() === p.en.trim() && p.en.length > 2)).map((p) => p.loc);
    expect(bad).toEqual([]);
  });
  it('Arabic explanations use Arabic script', () => {
    const bad = pairs.filter((p) => p.ar.length > 12 && !ARABIC.test(p.ar)).map((p) => p.loc);
    expect(bad).toEqual([]);
  });
});

describe('Arabic plurals and interpolation at runtime', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { initI18n } = require('../src/localization/i18n');
  const i18n = initI18n('ar');
  const t = (key: string, count: number) => i18n.t(key, { count, lng: 'ar' });
  it('uses the correct Arabic number agreement for minutes', () => {
    expect(t('learn.minutes', 1)).toBe('دقيقة واحدة');
    expect(t('learn.minutes', 2)).toBe('دقيقتان');
    expect(t('learn.minutes', 5)).toBe('5 دقائق');
    expect(t('learn.minutes', 15)).toBe('15 دقيقة');
  });
  it('uses the correct agreement for due cards', () => {
    expect(t('home.reviewDue', 3)).toBe('3 بطاقات مستحقة اليوم');
    expect(t('home.reviewDue', 12)).toBe('12 بطاقة مستحقة اليوم');
  });
  it('English keeps the plain form and interpolates', () => {
    expect(i18n.t('learn.minutes', { count: 5, lng: 'en' })).toBe('5 min');
    expect(i18n.t('home.dayOf', { day: 3, total: 70, lng: 'ar' })).toBe('اليوم 3 من 70');
  });
});
