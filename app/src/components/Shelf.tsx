import { For } from 'solid-js';
import type { ResolvedTheme, Volume } from '../types';
import type { Lang } from '../i18n';
import { t } from '../i18n';
import { volumeSubtitle, volumeTitle } from '../content';
import { themeStyle } from '../lib';

export default function Shelf(props: {
  volumes: Volume[];
  read: Set<string>;
  lang: Lang;
  theme: ResolvedTheme;
  onOpen: (index: number) => void;
}) {
  const total = () => props.volumes.reduce((sum, v) => sum + v.cards.length, 0);
  const filled = () => props.volumes.reduce((sum, v) => sum + v.cards.filter((c) => c.status !== 'stub').length, 0);
  const locale = () => (props.lang === 'ru' ? 'ru-RU' : 'en-US');
  const readCount = (v: Volume) => v.cards.filter((c) => c.status !== 'stub' && props.read.has(c.id)).length;
  return (
    <div class="home">
      <section class="hero">
        <div class="wrap">
          <p class="eyebrow">{t(props.lang, 'brandSub')}</p>
          <h1>{t(props.lang, 'shelfTitle')}</h1>
          <p class="hero-lead">{t(props.lang, 'shelfLead')}</p>
          <div class="stats" role="list">
            <div role="listitem"><b>{props.volumes.length}</b><span>{t(props.lang, 'volumes')}</span></div>
            <div role="listitem"><b>{total().toLocaleString(locale())}</b><span>{t(props.lang, 'catalogCount')}</span></div>
            <div role="listitem"><b>{filled()}</b><span>{t(props.lang, 'readyCount')}</span></div>
            <div role="listitem"><b>2</b><span>{t(props.lang, 'languages')}</span></div>
          </div>
        </div>
      </section>
      <section class="wrap shelf-section" aria-label={t(props.lang, 'volumes')}>
        <div class="shelf-grid">
          <For each={props.volumes}>
            {(v, i) => (
              <button
                type="button"
                class={`cover num-${v.num}`}
                style={themeStyle(v, props.theme)}
                onClick={() => props.onOpen(i())}
                aria-label={`${t(props.lang, 'open')}: ${volumeTitle(v, props.lang)} — ${volumeSubtitle(v, props.lang)}`}
              >
                <span class="cover-num">{t(props.lang, 'volumeUpper')} {v.num}</span>
                <span class="cover-body">
                  <span class="cover-title">{volumeTitle(v, props.lang)}</span>
                  <span class="cover-sub">{volumeSubtitle(v, props.lang)}</span>
                </span>
                <span class="cover-meta">
                  <span>{v.total} {t(props.lang, 'articlesLabel')} · {v.filled} {t(props.lang, 'readyCount')}</span>
                  <span class="pill">{t(props.lang, 'open')} →</span>
                </span>
                {readCount(v) > 0 && <span class="cover-read">{readCount(v)} {t(props.lang, 'readLabel')}</span>}
              </button>
            )}
          </For>
        </div>
      </section>
      <footer class="home-footer">
        <div class="wrap">
          {t(props.lang, 'brand')} · {t(props.lang, 'footerCatalog')} · {total().toLocaleString(locale())} {t(props.lang, 'articlesLabel')} · {filled()} {t(props.lang, 'footerSamples')}
        </div>
      </footer>
    </div>
  );
}
