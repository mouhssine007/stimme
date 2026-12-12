import ar from '../src/localization/ar/common.json';
import en from '../src/localization/en/common.json';

const keys = (o: object, prefix = ''): string[] =>
  Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' && v ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`]));

describe('localization coverage', () => {
  it('Arabic has exactly the English keys', () => {
    expect(keys(ar).sort()).toEqual(keys(en).sort());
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
