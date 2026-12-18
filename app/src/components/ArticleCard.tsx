import { Show } from 'solid-js';
import type { Article } from '../types';
import type { Lang } from '../i18n';
import { t } from '../i18n';
import { statusClass } from '../lib';

export default function ArticleCard(props: {
  article: Article;
  lang: Lang;
  read: boolean;
  bookmarked: boolean;
  active?: boolean;
  onOpen: () => void;
}) {
  const isStub = () => props.article.status === 'stub';
  return (
    <button
      type="button"
      class="article-card"
      classList={{ stub: isStub(), read: props.read, active: !!props.active }}
      disabled={isStub()}
      data-article-id={props.article.id}
      aria-current={props.active ? 'true' : undefined}
      onClick={() => props.onOpen()}
      aria-label={`${props.article.title}${isStub() ? ' — ' + t(props.lang, 'stub') : ''}`}
    >
      <span class="card-top">
        <span class="catlabel">{props.article.category}</span>
        <Show when={props.read && !isStub()}>
          <span class="read-mark">{t(props.lang, 'readLabel')}</span>
        </Show>
      </span>
      <h4>{props.article.title}</h4>
      <Show
        when={!isStub()}
        fallback={<p class="stub-note">{t(props.lang, 'stub')}: {t(props.lang, 'stubNote')}</p>}
      >
        <p>{props.article.hook || props.article.what}</p>
      </Show>
      <span class="card-footer">
        <span class={statusClass(props.article.status)}>
          {t(props.lang, props.article.status === 'verified' ? 'verified' : props.article.status === 'estimate' ? 'estimate' : props.article.status === 'disputed' ? 'disputed' : 'stub')}
        </span>
        <Show when={props.bookmarked}>
          <span class="bookmark-mark" aria-label={t(props.lang, 'bookmarked')}>★</span>
        </Show>
      </span>
    </button>
  );
}
