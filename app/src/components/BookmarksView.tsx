import { For, Show, createMemo } from 'solid-js';
import type { Article, Volume } from '../types';
import type { Lang, UiKey } from '../i18n';
import { t } from '../i18n';
import { articleFallback, articleTitle, localizedCategory, volumeTitle } from '../content';
import { statusClass } from '../lib';

interface BookmarkEntry {
  vi: number;
  card: Article;
}

export default function BookmarksView(props: {
  volumes: Volume[];
  bookmarks: Set<string>;
  lang: Lang;
  activeArticleId?: string | null;
  onOpenArticle: (volIndex: number, articleId: string) => void;
  onRemoveBookmark: (articleId: string) => void;
}) {
  const entries = createMemo<BookmarkEntry[]>(() => {
    const out: BookmarkEntry[] = [];
    for (let vi = 0; vi < props.volumes.length; vi++) {
      for (const card of props.volumes[vi].cards) {
        if (props.bookmarks.has(card.id) && card.status !== 'stub') out.push({ vi, card });
      }
    }
    return out;
  });

  const statusText = (status: string) => t(props.lang, (status === 'verified' ? 'verified' : status === 'estimate' ? 'estimate' : status === 'disputed' ? 'disputed' : 'stub') as UiKey);

  return (
    <div class="volume-shell bookmarks-shell">
      <div class="wrap volume-wrap">
        <header class="vol-hero bookmarks-hero">
          <div class="vol-hero-meta">
            <span class="mono">{t(props.lang, 'bookmarksTitle')}</span>
          </div>
          <h1>{t(props.lang, 'bookmarksTitle')}</h1>
          <p class="vol-one">{t(props.lang, 'bookmarksCount').replace('{n}', String(entries().length))}</p>
        </header>

        <Show
          when={entries().length > 0}
          fallback={<p class="empty bookmarks-empty">{t(props.lang, 'bookmarksEmpty')}</p>}
        >
          <ul class="bookmarks-list">
            <For each={entries()}>
              {(entry) => (
                <li class="bookmark-row" classList={{ active: props.activeArticleId === entry.card.id }}>
                  <button
                    type="button"
                    class="bookmark-open"
                    classList={{ active: props.activeArticleId === entry.card.id }}
                    aria-current={props.activeArticleId === entry.card.id ? 'true' : undefined}
                    data-article-id={entry.card.id}
                    onClick={() => props.onOpenArticle(entry.vi, entry.card.id)}
                  >
                    <span class="bookmark-volume mono">
                      {t(props.lang, 'volumeLabel')} {props.volumes[entry.vi].num} · {volumeTitle(props.volumes[entry.vi], props.lang)}
                    </span>
                    <span class="bookmark-title">
                      {articleTitle(entry.card, props.lang)}
                      <Show when={articleFallback(entry.card, props.lang)}>
                        {' '}<span class="lang-chip" title={t(props.lang, 'ruOriginal')} aria-label={t(props.lang, 'ruOriginal')}>{t(props.lang, 'ruChip')}</span>
                      </Show>
                    </span>
                    <span class="bookmark-meta">
                      <span>{localizedCategory(props.volumes[entry.vi], entry.card.category, props.lang)}</span>
                      <span class={statusClass(entry.card.status)}>{statusText(entry.card.status)}</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    class="bookmark-remove"
                    aria-label={t(props.lang, 'bookmarkRemove')}
                    title={t(props.lang, 'bookmarkRemove')}
                    onClick={() => props.onRemoveBookmark(entry.card.id)}
                  >
                    ✕
                  </button>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </div>
    </div>
  );
}
