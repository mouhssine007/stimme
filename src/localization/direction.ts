/**
 * Centralized language and layout-direction management (spec section 12).
 *
 * The interface language is persisted in expo-sqlite's synchronous key-value
 * store so it is known before the first render, which is required to apply
 * RTL without a visible flip. React Native applies RTL changes only after a
 * reload, so switching between LTR and RTL languages restarts the JS bundle.
 */
import { reloadAppAsync } from 'expo';
import Storage from 'expo-sqlite/kv-store';
import { I18nManager } from 'react-native';
import type { InterfaceLanguage } from '@/repositories/types';
import { DEFAULT_LANGUAGE, isRTL, isSupportedLanguage } from './languages';

const LANGUAGE_KEY = 'interfaceLanguage';

export function readPersistedLanguage(): InterfaceLanguage {
  try {
    const stored = Storage.getItemSync(LANGUAGE_KEY);
    return isSupportedLanguage(stored) ? stored : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

/** Make the native layout direction match the language. Returns true if a reload is needed. */
export function applyLayoutDirection(language: InterfaceLanguage): boolean {
  const wantRTL = isRTL(language);
  I18nManager.allowRTL(wantRTL);
  I18nManager.swapLeftAndRightInRTL(true);
  if (I18nManager.isRTL !== wantRTL) {
    I18nManager.forceRTL(wantRTL);
    return true;
  }
  return false;
}

export function persistLanguage(language: InterfaceLanguage) {
  Storage.setItemSync(LANGUAGE_KEY, language);
}

/** Persist, then reload only if the layout direction actually changes. */
export async function switchLanguage(language: InterfaceLanguage): Promise<'reloading' | 'applied'> {
  persistLanguage(language);
  if (applyLayoutDirection(language)) {
    await reloadAppAsync('Interface direction changed');
    return 'reloading';
  }
  return 'applied';
}
