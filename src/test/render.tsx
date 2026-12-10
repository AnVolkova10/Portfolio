import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { LanguageProvider } from '../i18n/LanguageProvider';
import { SideProvider } from '../side/SideProvider';
import type { Locale } from '../types/project';

/** Renders a piece of the page inside what the whole page gives it. */
export const renderOnPage = (ui: ReactElement, locale: Locale = 'en') => {
  window.localStorage.setItem('portfolio-locale', locale);

  return render(
    <LanguageProvider>
      <SideProvider>{ui}</SideProvider>
    </LanguageProvider>,
  );
};
