import { For, Show, createMemo, createSignal } from 'solid-js';
import type { Volume } from '../types';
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
  const total = () => props.volume.cards.length;
  const start = () => Math.floor((props.chapterIndex * total()) / props.volume.chapters.length);
  const end = () => Math.floor(((props.chapterIndex + 1) * total()) / props.volume.chapters.length);
  const cards = createMemo(() => props.volume.cards.slice(start(), end()));
  const shown = createMemo(() => cards().slice(0, limit()));
  const chapterTitle = () => props.volume.chapters[props.chapterIndex] || `${t(props.lang, 'chapter')} ${props.chapterIndex + 1}`;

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
          <p class="vol-one">{props.volume.one}</p>
          <p class="chapter-lead">Метафора тома — {props.volume.metaphor.toLowerCase()}. В этом прототипе глава показывает рабочую навигацию и отфильтрованную подборку статей тома; окончательное распределение статей по главам и вводные эссе — задача следующих итераций.</p>
        </header>

        <div class="chapter-nav">
          <button type="button" class="btn" disabled={props.chapterIndex <= 0} onClick={() => props.onOpenChapter(props.chapterIndex - 1)}>← {t(props.lang, 'chapterOf')} {props.chapterIndex}</button>
          <button type="button" class="btn" disabled={props.chapterIndex >= props.volume.chapters.length - 1} onClick={() => props.onOpenChapter(props.chapterIndex + 1)}>{t(props.lang, 'chapterOf')} {props.chapterIndex + 2} →</button>
        </div>

        <section class="section" aria-labelledby="chapter-articles-heading">
          <h2 id="chapter-articles-heading" class="section-title">{t(props.lang, 'catalog')} · {cards().length} {t(props.lang, 'articlesLabel')}</h2>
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
