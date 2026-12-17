import { For, Show, createMemo, createSignal } from 'solid-js';
import type { Article, Volume } from '../types';
import type { Lang } from '../i18n';
import { t } from '../i18n';
import { themeStyle } from '../lib';
import ArticleCard from './ArticleCard';

export default function ChapterView(props: {
  volume: Volume;
  chapterIndex: number;
  lang: Lang;
  read: Set<string>;
  bookmarks: Set<string>;
  onBack: () => void;
  onOpenChapter: (chapterIndex: number) => void;
  onOpenArticle: (articleId: string) => void;
}) {
  const [limit, setLimit] = createSignal(60);
  const chapter = () => props.volume.chapters[props.chapterIndex];
  const cards = createMemo(() => {
    const current = chapter();
    if (!current) return [];
    const ids = new Set(current.articleIds);
    return props.volume.cards.filter((card) => ids.has(card.id));
  });
  const keyCards = createMemo(() => {
    const current = chapter();
    if (!current) return [];
    const byId = new Map(props.volume.cards.map((c) => [c.id, c]));
    return current.keyArticles.map((id) => byId.get(id)).filter((c): c is Article => Boolean(c));
  });
  const shown = createMemo(() => cards().slice(0, limit()));
  const chapterTitle = () => chapter()?.title || `${t(props.lang, 'chapter')} ${props.chapterIndex + 1}`;

  return (
    <div class="volume-shell" style={themeStyle(props.volume)}>
      <div class="wrap volume-wrap">
        <nav class="crumbs" aria-label="Навигация">
          <button type="button" class="link-btn" onClick={() => props.onBack()}>← {t(props.lang, 'backToVolume')}</button>
        </nav>

        <header class="chapter-hero">
          <div class="vol-hero-meta">
            <span class="mono">ТОМ {props.volume.num}</span>
            <span class="dot">·</span>
            <span>{t(props.lang, 'chapterOf')} {props.chapterIndex + 1} {t(props.lang, 'of')} {props.volume.chapters.length}</span>
          </div>
          <h1>{chapterTitle()}</h1>
          <p class="chapter-lead">{chapter()?.summary || props.volume.one}</p>
        </header>

        <div class="chapter-nav">
          <button type="button" class="btn" disabled={props.chapterIndex <= 0} onClick={() => props.onOpenChapter(props.chapterIndex - 1)}>← {t(props.lang, 'chapterOf')} {props.chapterIndex}</button>
          <button type="button" class="btn" disabled={props.chapterIndex >= props.volume.chapters.length - 1} onClick={() => props.onOpenChapter(props.chapterIndex + 1)}>{t(props.lang, 'chapterOf')} {props.chapterIndex + 2} →</button>
        </div>

        <Show when={keyCards().length > 0}>
          <section class="section" aria-labelledby="chapter-key-heading">
            <h2 id="chapter-key-heading" class="section-title">{t(props.lang, 'keyArticles')}</h2>
            <div class="chips key-articles">
              <For each={keyCards()}>
                {(card) => (
                  <button
                    type="button"
                    class="chip"
                    disabled={card.status === 'stub'}
                    title={card.status === 'stub' ? t(props.lang, 'stub') : card.title}
                    onClick={() => props.onOpenArticle(card.id)}
                  >
                    {card.title}
                    {card.status === 'stub' ? ` · ${t(props.lang, 'stub')}` : ''}
                  </button>
                )}
              </For>
            </div>
          </section>
        </Show>

        <section class="section" aria-labelledby="chapter-articles-heading">
          <h2 id="chapter-articles-heading" class="section-title">{t(props.lang, 'catalog')} · {cards().length} {t(props.lang, 'articlesLabel')}</h2>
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
          <Show when={shown().length < cards().length}>
            <div class="more-row">
              <button type="button" class="btn" onClick={() => setLimit(limit() + 60)}>{t(props.lang, 'more')} ({cards().length - shown().length})</button>
            </div>
          </Show>
        </section>
      </div>
    </div>
  );
}
