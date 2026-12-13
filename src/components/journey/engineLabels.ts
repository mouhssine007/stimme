import en from '@/localization/en/common.json';
import ar from '@/localization/ar/common.json';

export const engineLabels: Record<'en' | 'ar', typeof en.engine> = { en: en.engine, ar: ar.engine };
export type Language = keyof typeof engineLabels;
export type Label = keyof typeof en.engine;
