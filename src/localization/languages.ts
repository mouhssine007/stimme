import type { InterfaceLanguage } from '@/repositories/types';

export const SUPPORTED_LANGUAGES: readonly InterfaceLanguage[] = ['en', 'ar'] as const;
export const DEFAULT_LANGUAGE: InterfaceLanguage = 'en';

export const isRTL = (lang: InterfaceLanguage) => lang === 'ar';

export const isSupportedLanguage = (v: unknown): v is InterfaceLanguage =>
  typeof v === 'string' && (SUPPORTED_LANGUAGES as readonly string[]).includes(v);
