import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans/wght.css';
import '@fontsource-variable/newsreader/wght-italic.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import './_index.scss';
import App from './App';
import { LanguageProvider } from './i18n/LanguageProvider';
import { startAnalytics } from './utils/analytics';

startAnalytics();

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

createRoot(rootElement).render(
  <LanguageProvider>
    <App />
  </LanguageProvider>,
);
