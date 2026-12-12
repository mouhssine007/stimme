import { create } from 'zustand';
import i18n from '@/localization/i18n';
import { isRTL } from '@/localization/languages';
import { switchLanguage } from '@/localization/direction';
import type { InterfaceLanguage } from '@/repositories/types';

type LanguageState = {
  language: InterfaceLanguage;
  isRTL: boolean;
  hydrate: (language: InterfaceLanguage) => void;
  /** Single entry point used by onboarding, Home and Settings. */
  setLanguage: (language: InterfaceLanguage) => Promise<void>;
};

export const useLanguageStore = create<LanguageState>((set, get) => ({
  language: 'en',
  isRTL: false,
  hydrate: (language) => set({ language, isRTL: isRTL(language) }),
  setLanguage: async (language) => {
    if (language === get().language) return;
    await i18n.changeLanguage(language);
    set({ language, isRTL: isRTL(language) });
    await switchLanguage(language);
  },
}));
