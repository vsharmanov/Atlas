import { ErrorBoundary } from 'solid-js';
import { render } from 'solid-js/web';
import App from './App';
import type { Lang } from './i18n';
import { t } from './i18n';
import '@fontsource-variable/inter/standard.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import '@fontsource/pt-serif/cyrillic-400.css';
import '@fontsource/pt-serif/cyrillic-700.css';
import '@fontsource/pt-serif/latin-400.css';
import '@fontsource/pt-serif/latin-700.css';
import './styles.css';
import { registerServiceWorker } from './pwa';

registerServiceWorker();

const errorLang = (): Lang => {
  try {
    return localStorage.getItem('atlas-lang') === 'en' ? 'en' : 'ru';
  } catch {
    return 'ru';
  }
};

render(
  () => (
    <ErrorBoundary
      fallback={(_, reset) => {
        const lang = errorLang();
        return (
          <main class="service-screen" role="alert">
            <div class="service-card">
              <p class="eyebrow">{t(lang, 'brand')}</p>
              <h1>{t(lang, 'errorTitle')}</h1>
              <p>{t(lang, 'errorBody')}</p>
              <button type="button" class="btn primary" onClick={() => reset()}>{t(lang, 'retry')}</button>
            </div>
          </main>
        );
      }}
    >
      <App />
    </ErrorBoundary>
  ),
  document.getElementById('root')!
);
