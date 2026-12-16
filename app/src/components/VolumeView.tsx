import { For, Show, createMemo, createSignal } from 'solid-js';
import type { Volume } from '../types';
import type { Lang } from '../i18n';
import { t } from '../i18n';
import { themeStyle } from '../lib';
import ArticleCard from './ArticleCard';
import DemoStand from './DemoStand';

export default function VolumeView(props: {
  volume: Volume;
  lang: Lang;
  read: Set<string>;
  bookmarks: Set<string>;
  reduceMotion: boolean;
  onBack: () => void;
  onOpenChapter: (chapterIndex: number) => void;
  onOpenArticle: (articleId: string) => void;
}) {
  const [category, setCategory] = createSignal('');
  const [query, setQuery] = createSignal('');
  const [onlyReady, setOnlyReady] = createSignal(false);
  const [limit, setLimit] = createSignal(60);

  const categories = createMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const card of props.volume.cards) {
      if (!seen.has(card.category)) { seen.add(card.category); out.push(card.category); }
    }
    return out;
  });

  const filtered = createMemo(() => {
    const q = query().trim().toLowerCase();
    return props.volume.cards.filter((card) => {
      if (category() && card.category !== category()) return false;
      if (onlyReady() && card.status === 'stub') return false;
      if (q && !`${card.title} ${card.what} ${card.who} ${card.hook} ${card.why}`.toLowerCase().includes(q)) return false;
      return true;
    });
  });
  const shown = createMemo(() => filtered().slice(0, limit()));
  const findCard = (id: string) => props.volume.cards.find((c) => c.id === id);

  const startRoute = (steps: string[]) => {
    for (const id of steps) {
      const card = findCard(id);
      if (card && card.status !== 'stub') { props.onOpenArticle(id); return; }
    }
  };

  return (
    <div class="volume-shell" style={themeStyle(props.volume)}>
      <div class="wrap volume-wrap">
        <nav class="crumbs" aria-label="Навигация">
          <button type="button" class="link-btn" onClick={() => props.onBack()}>← {t(props.lang, 'backToShelf')}</button>
        </nav>

        <header class="vol-hero">
          <div class="vol-hero-meta">
            <span class="mono">ТОМ {props.volume.num}</span>
            <span class="dot">·</span>
            <span>{props.volume.subtitle}</span>
          </div>
          <h1>{props.volume.title}</h1>
          <p class="vol-one">{props.volume.one}</p>
          <div class="vol-tags">
            <span class="tag">{props.volume.total} {t(props.lang, 'articlesLabel')}</span>
            <span class="tag">{props.volume.filled} {t(props.lang, 'readyCount')}</span>
            <span class="tag">{t(props.lang, 'theme')}: {props.volume.metaphor}</span>
            <span class="tag">{t(props.lang, 'standSignature')}: {props.volume.stand}</span>
          </div>
        </header>

        <section class="section" aria-labelledby="stand-heading">
          <h2 id="stand-heading" class="section-title">{t(props.lang, 'standSignature')}</h2>
          <Show
            when={props.volume.num === '11'}
            fallback={
              <div class="stand-card stand-placeholder">
                <h3>{props.volume.stand}</h3>
                <p><b>Метафора тома:</b> {props.volume.metaphor.toLowerCase()}.</p>
                <p>{t(props.lang, 'standNote')}</p>
              </div>
            }
          >
            <DemoStand lang={props.lang} reduceMotion={props.reduceMotion} />
          </Show>
        </section>

        <section class="section" aria-labelledby="map-heading">
          <h2 id="map-heading" class="section-title">{t(props.lang, 'volumeMap')}</h2>
          <div class="chapter-grid">
            <For each={props.volume.chapters}>
              {(chapter, i) => (
                <button type="button" class="chapter-card" onClick={() => props.onOpenChapter(i())}>
                  <span class="chapter-num">{String(i() + 1).padStart(2, '0')}</span>
                  <span class="chapter-name">{chapter}</span>
                  <span class="chapter-arrow" aria-hidden="true">→</span>
                </button>
              )}
            </For>
          </div>
        </section>

        <section class="section" aria-labelledby="routes-heading">
          <h2 id="routes-heading" class="section-title">{t(props.lang, 'routes')}</h2>
          <div class="routes-grid">
            <For each={props.volume.routes}>
              {(route) => (
                <article class="route-card">
                  <h3>{route.title}</h3>
                  <p class="route-meta">{route.steps.length} {t(props.lang, 'routeSteps').toLowerCase()}</p>
                  <div class="route-steps">
                    <For each={route.steps}>
                      {(stepId, i) => {
                        const card = findCard(stepId);
                        return (
                          <Show when={card}>
                            {(c) => (
                              <button
                                type="button"
                                class="route-step"
                                disabled={c().status === 'stub'}
                                onClick={() => props.onOpenArticle(c().id)}
                              >
                                <span class="route-step-num">{i() + 1}</span>
                                <span>{c().title}</span>
                              </button>
                            )}
                          </Show>
                        );
                      }}
                    </For>
                  </div>
                  <button type="button" class="btn primary" onClick={() => startRoute(route.steps)} disabled={!route.steps.some((id) => { const c = findCard(id); return c && c.status !== 'stub'; })}>
                    {t(props.lang, 'startRoute')} →
                  </button>
                </article>
              )}
            </For>
          </div>
        </section>

        <section class="section" aria-labelledby="catalog-heading">
          <h2 id="catalog-heading" class="section-title">{t(props.lang, 'catalog')}</h2>
          <div class="toolbar">
            <input
              type="search"
              class="filter-input"
              value={query()}
              onInput={(e) => { setQuery(e.currentTarget.value); setLimit(60); }}
              placeholder={t(props.lang, 'filterPlaceholder')}
              aria-label={t(props.lang, 'filterPlaceholder')}
            />
            <label class="checkbox-label">
              <input type="checkbox" checked={onlyReady()} onChange={(e) => { setOnlyReady(e.currentTarget.checked); setLimit(60); }} />
              <span>{t(props.lang, 'onlyReady')}</span>
            </label>
            <span class="count">Показано {shown().length} из {filtered().length} · всего {props.volume.cards.length}</span>
          </div>
          <div class="cats" role="group" aria-label="Категории">
            <button type="button" class="cat" classList={{ on: category() === '' }} aria-pressed={category() === ''} onClick={() => { setCategory(''); setLimit(60); }}>{t(props.lang, 'all')}</button>
            <For each={categories()}>
              {(cat) => (
                <button type="button" class="cat" classList={{ on: category() === cat }} aria-pressed={category() === cat} onClick={() => { setCategory(cat); setLimit(60); }}>{cat}</button>
              )}
            </For>
          </div>
          <Show
            when={shown().length > 0}
            fallback={<p class="empty">{t(props.lang, 'noResultsInVolume')}</p>}
          >
            <div class="article-grid">
              <For each={shown()}>
                {(card) => (
                  <ArticleCard
                    article={card}
                    lang={props.lang}
                    read={props.read.has(card.id)}
                    bookmarked={props.bookmarks.has(card.id)}
                    onOpen={() => props.onOpenArticle(card.id)}
                  />
                )}
              </For>
            </div>
          </Show>
          <Show when={shown().length < filtered().length}>
            <div class="more-row">
              <button type="button" class="btn" onClick={() => setLimit(limit() + 60)}>{t(props.lang, 'more')} ({filtered().length - shown().length})</button>
            </div>
          </Show>
        </section>
      </div>
    </div>
  );
}
