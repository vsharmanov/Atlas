import { For, Show, createMemo } from 'solid-js';
import type { Article, ResolvedTheme, Volume } from '../types';
import type { Lang } from '../i18n';
import { t } from '../i18n';
import { articleTitle, localizedCategory, localizedChapter, volumeOne } from '../content';
import { themeStyle } from '../lib';
import ArticleCard from './ArticleCard';
import VirtualGrid from './VirtualGrid';

export default function ChapterView(props: {
  volume: Volume;
  chapterIndex: number;
  lang: Lang;
  read: Set<string>;
  bookmarks: Set<string>;
  activeArticleId?: string | null;
  theme: ResolvedTheme;
  onBack: () => void;
  onOpenChapter: (chapterIndex: number) => void;
  onOpenArticle: (articleId: string) => void;
}) {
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
  const chapterInfo = () => {
    const current = chapter();
    return current ? localizedChapter(props.volume, current, props.lang) : { title: '', summary: '' };
  };
  const chapterTitle = () => chapterInfo().title || `${t(props.lang, 'chapter')} ${props.chapterIndex + 1}`;

  return (
    <div class="volume-shell" style={themeStyle(props.volume, props.theme)}>
      <div class="wrap volume-wrap">
        <nav class="crumbs" aria-label={t(props.lang, 'navigation')}>
          <button type="button" class="link-btn" onClick={() => props.onBack()}>← {t(props.lang, 'backToVolume')}</button>
        </nav>

        <header class="chapter-hero">
          <div class="vol-hero-meta">
            <span class="mono">{t(props.lang, 'volumeUpper')} {props.volume.num}</span>
            <span class="dot">·</span>
            <span>{t(props.lang, 'chapterOf')} {props.chapterIndex + 1} {t(props.lang, 'of')} {props.volume.chapters.length}</span>
          </div>
          <h1>{chapterTitle()}</h1>
          <p class="chapter-lead">{chapterInfo().summary || volumeOne(props.volume, props.lang)}</p>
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
                    {articleTitle(card, props.lang)}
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
            when={cards().length > 0}
            fallback={<p class="empty">{t(props.lang, 'noResultsInVolume')}</p>}
          >
            <VirtualGrid
              items={cards()}
              resetKey={`chapter:${props.volume.num}|${props.chapterIndex}`}
              ariaLabel={t(props.lang, 'catalog')}
              renderItem={(card) => (
                <ArticleCard
                  article={card}
                  lang={props.lang}
                  categoryLabel={localizedCategory(props.volume, card.category, props.lang)}
                  read={props.read.has(card.id)}
                  bookmarked={props.bookmarks.has(card.id)}
                  active={props.activeArticleId === card.id}
                  onOpen={() => props.onOpenArticle(card.id)}
                />
              )}
            />
          </Show>
        </section>
      </div>
    </div>
  );
}
