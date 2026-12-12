import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';
import arCommon from './ar/common.json';
import enCommon from './en/common.json';
import { DEFAULT_LANGUAGE } from './languages';
import type { InterfaceLanguage } from '@/repositories/types';

const i18n = createInstance();

export const resources = {
  en: { common: enCommon },
  ar: { common: arCommon },
} as const;

export function initI18n(language: InterfaceLanguage) {
  if (!i18n.isInitialized) {
    void i18n.use(initReactI18next).init({
      resources,
      lng: language,
      fallbackLng: DEFAULT_LANGUAGE,
      defaultNS: 'common',
      ns: ['common'],
      interpolation: { escapeValue: false },
      returnNull: false,
      initAsync: false,
    });
  }
  return i18n;
}

export default i18n;
