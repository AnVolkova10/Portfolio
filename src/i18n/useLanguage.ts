import { createContext, useContext } from 'react';
import type { Locale } from '../types/project';
import type { SiteMessages } from './messages';

export interface LanguageContextValue {
  locale: Locale;
  messages: SiteMessages;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
}

export const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined,
);

export const useLanguage = (): LanguageContextValue => {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider.');
  }

  return context;
};
