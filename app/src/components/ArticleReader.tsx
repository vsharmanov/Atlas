import { For, Show, onMount } from 'solid-js';
import type { Article, Volume } from '../types';
import type { Lang } from '../i18n';
import { t } from '../i18n';
import { statusClass, themeStyle } from '../lib';

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[«»"'`.,:;!?()[\]{}—–-]/g, ' ').replace(/\s+/g, ' ').trim();

export default function ArticleReader(props: {
  article: Article;
  volume: Volume;
  lang: Lang;
  bookmarked: boolean;
  onClose: () => void;
  onToggleBookmark: () => void;
  onOpenArticle: (articleId: string) => void;
}) {
  let closeBtn: HTMLButtonElement | undefined;
  onMount(() => closeBtn?.focus());

  const resolveLink = (link: string) => {
    const target = norm(link);
    return props.volume.cards.find((card) => {
      const title = norm(card.title);
      return title && (target === title || target.includes(title) || title.includes(target));
    });
  };

  const statusText = () => {
    const s = props.article.status;
    return t(props.lang, s === 'verified' ? 'verified' : s === 'estimate' ? 'estimate' : s === 'disputed' ? 'disputed' : 'stub');
  };

  return (
    <div class="reader-backdrop" onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}>
      <article class="reader" role="dialog" aria-modal="true" aria-labelledby="reader-title" style={themeStyle(props.volume)}>
        <div class="reader-bar">
          <button ref={closeBtn} type="button" class="btn" onClick={() => props.onClose()}>← {t(props.lang, 'backToVolume')}</button>
          <span class="reader-context">Том {props.volume.num} · {props.article.category}</span>
          <div class="reader-actions">
            <button type="button" class="btn" aria-pressed={props.bookmarked} onClick={() => props.onToggleBookmark()}>
              {props.bookmarked ? `★ ${t(props.lang, 'bookmarked')}` : `☆ ${t(props.lang, 'bookmark')}`}
            </button>
            <button type="button" class="btn" onClick={() => props.onClose()} aria-label={t(props.lang, 'close')}>✕</button>
          </div>
        </div>
        <div class="reader-inner">
          <div class="reader-kicker">
            <span class={statusClass(props.article.status)}>{statusText()}</span>
            <span>Том {props.volume.num} · {props.article.category}</span>
          </div>
          <h2 id="reader-title">{props.article.title}</h2>
          <p class="hook-label">{t(props.lang, 'hook')}</p>
          <p class="lede">{props.article.hook}</p>
          <dl class="reader-dl">
            <div><dt>{t(props.lang, 'what')}</dt><dd>{props.article.what}</dd></div>
            <div><dt>{t(props.lang, 'who')}</dt><dd>{props.article.who}</dd></div>
            <div><dt>{t(props.lang, 'why')}</dt><dd>{props.article.why}</dd></div>
          </dl>

          <Show when={props.article.links.length > 0}>
            <section class="reader-section">
              <h3>{t(props.lang, 'links')}</h3>
              <div class="chips">
                <For each={props.article.links}>
                  {(link) => {
                    const target = resolveLink(link);
                    return (
                      <button
                        type="button"
                        class="chip"
                        disabled={!target || target.status === 'stub'}
                        title={target ? target.title : 'карточка ещё не добавлена'}
                        onClick={() => { if (target && target.status !== 'stub') props.onOpenArticle(target.id); }}
                      >
                        {link}
                      </button>
                    );
                  }}
                </For>
              </div>
            </section>
          </Show>

          <section class="artifact-block" aria-labelledby="artifacts-heading">
            <h3 id="artifacts-heading">{t(props.lang, 'artifacts')}</h3>
            <p class="artifact-hint">{props.volume.artifactHint}</p>
            <p class="artifact-note">{t(props.lang, 'artifactsNote')}</p>
          </section>

          <section class="reader-section sources">
            <h3>{t(props.lang, 'sources')}</h3>
            <ul>
              <For each={props.article.sources}>
                {(source) => (
                  <li>
                    {source.text} <small>({source.kind === 'primary' ? 'первичный' : 'вторичный'})</small>
                  </li>
                )}
              </For>
            </ul>
          </section>

          <div class="reader-footer">
            <button type="button" class="btn primary" onClick={() => props.onClose()}>← {t(props.lang, 'backToVolume')}</button>
          </div>
        </div>
      </article>
    </div>
  );
}
