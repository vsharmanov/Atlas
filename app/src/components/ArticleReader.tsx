import { For, Show, createSignal, onCleanup, onMount } from 'solid-js';
import type { Artifact, Article, ResolvedTheme, TableRow, Volume } from '../types';
import type { Lang, UiKey } from '../i18n';
import { t } from '../i18n';
import { articleTitle, localizeArticle, volumeArtifactHint, volumeTitle } from '../content';
import { statusClass, themeStyle } from '../lib';

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/[«»"'`.,:;!?()[\]{}—–-]/g, ' ').replace(/\s+/g, ' ').trim();

const ARTIFACT_TYPES: Record<string, UiKey> = {
  photo: 'artifactPhoto',
  bios: 'artifactBios',
  scheme: 'artifactScheme',
  table: 'artifactTable',
  code: 'artifactCode',
  chart: 'artifactChart',
  document: 'artifactDocument'
};

function DataTable(props: { rows: TableRow[] }) {
  return (
    <table class="data-table">
      <tbody>
        <For each={props.rows}>
          {(row) => (
            <tr>
              <th scope="row">{row.label}</th>
              <td>{row.value}</td>
            </tr>
          )}
        </For>
      </tbody>
    </table>
  );
}

export default function ArticleReader(props: {
  article: Article;
  volume: Volume;
  lang: Lang;
  theme: ResolvedTheme;
  docked?: boolean;
  bookmarked: boolean;
  canGoBack: boolean;
  onBack: () => void;
  onClose: () => void;
  onToggleBookmark: () => void;
  onOpenArticle: (articleId: string) => void;
}) {
  let closeBtn: HTMLButtonElement | undefined;
  let readerRef: HTMLElement | undefined;
  let copyTimer: number | undefined;
  const [copyNotice, setCopyNotice] = createSignal('');
  const view = () => localizeArticle(props.article, props.volume, props.lang);
  onMount(() => closeBtn?.focus());
  onCleanup(() => { if (copyTimer) window.clearTimeout(copyTimer); });

  const focusList = () => {
    const active = document.querySelector<HTMLElement>('main .article-card.active, main .bookmark-open.active');
    if (active) {
      active.focus();
      return;
    }
    const fallback = document.querySelector<HTMLElement>('main .article-card:not(:disabled), main .bookmark-open');
    fallback?.focus();
  };

  const citationText = () =>
    `«${view().title}» — ${volumeTitle(props.volume, props.lang)}, ${t(props.lang, 'volumeLabel').toLowerCase()} ${props.volume.num}. ${t(props.lang, 'brand')}.`;
  const linkText = () => `atlas://article/${props.volume.num}/${encodeURIComponent(props.article.id)}`;

  const nativeShare = () => (window as unknown as { AtlasNative?: { share?: (text: string) => void } }).AtlasNative;
  const canShare = () => typeof navigator.share === 'function' || typeof nativeShare()?.share === 'function';

  const shareArticle = async () => {
    const text = `${citationText()}\n${linkText()}`;
    const bridge = nativeShare();
    if (bridge && typeof bridge.share === 'function') {
      try {
        bridge.share(text);
        return;
      } catch {
        /* fall through */
      }
    }
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: props.article.title, text });
        setCopyNotice(t(props.lang, 'shared'));
        if (copyTimer) window.clearTimeout(copyTimer);
        copyTimer = window.setTimeout(() => setCopyNotice(''), 2500);
        return;
      } catch (err) {
        if ((err as DOMException | undefined)?.name === 'AbortError') return;
      }
    }
    await copyText(text, 'copiedLink');
  };

  const copyText = async (text: string, okKey: UiKey) => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      }
    } catch {
      ok = false;
    }
    if (!ok) {
      try {
        const area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        ok = document.execCommand('copy');
        area.remove();
      } catch {
        ok = false;
      }
    }
    setCopyNotice(t(props.lang, ok ? okKey : 'copyFailed'));
    if (copyTimer) window.clearTimeout(copyTimer);
    copyTimer = window.setTimeout(() => setCopyNotice(''), 2500);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (props.docked || e.key !== 'Tab' || !readerRef) return;
    const focusable = Array.from(
      readerRef.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.hasAttribute('hidden') && el.getClientRects().length > 0);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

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

  const artifactTypeLabel = (artifact: Artifact) => {
    const key = ARTIFACT_TYPES[artifact.type];
    return key ? t(props.lang, key) : artifact.type;
  };

  const blocks = () => view().blocks;
  const artifacts = () => view().artifacts;
  const hasExtended = () => blocks().length > 0 || artifacts().length > 0;

  return (
    <div
      class="reader-backdrop"
      classList={{ docked: !!props.docked }}
      onClick={(e) => { if (!props.docked && e.target === e.currentTarget) props.onClose(); }}
    >
      <article ref={readerRef} class="reader" role="dialog" aria-modal={props.docked ? undefined : 'true'} aria-labelledby="reader-title" style={themeStyle(props.volume, props.theme)} onKeyDown={onKeyDown}>
        <div class="reader-bar">
          <button ref={closeBtn} type="button" class="btn" onClick={() => props.onClose()}>← {t(props.lang, 'backToVolume')}</button>
          <Show when={props.docked}>
            <button type="button" class="btn" onClick={() => focusList()}>{t(props.lang, 'toList')}</button>
          </Show>
          <Show when={props.canGoBack}>
            <button type="button" class="btn" onClick={() => props.onBack()}>↩ {t(props.lang, 'backArticle')}</button>
          </Show>
          <span class="reader-context">{t(props.lang, 'volumeLabel')} {props.volume.num} · {view().category}</span>
          <div class="reader-actions">
            <button type="button" class="btn" aria-pressed={props.bookmarked} onClick={() => props.onToggleBookmark()}>
              {props.bookmarked ? `★ ${t(props.lang, 'bookmarked')}` : `☆ ${t(props.lang, 'bookmark')}`}
            </button>
            <button type="button" class="btn" onClick={() => props.onClose()} aria-label={t(props.lang, 'close')}>✕</button>
          </div>
        </div>
        <div class="reader-inner">
          <Show when={view().fallback}>
            <p class="lang-note" role="note">
              <span class="lang-chip">{t(props.lang, 'ruChip')}</span>
              <span>{t(props.lang, 'articleFallbackNote')}</span>
            </p>
          </Show>
          <div class="reader-kicker">
            <span class={statusClass(props.article.status)}>{statusText()}</span>
            <span>{t(props.lang, 'volumeLabel')} {props.volume.num} · {view().category}</span>
            <Show when={props.article.type}>
              <span class="reader-type">{t(props.lang, 'typeLabel')}: {props.article.type}</span>
            </Show>
          </div>
          <h2 id="reader-title">{view().title}</h2>
          <p class="hook-label">{t(props.lang, 'hook')}</p>
          <p class="lede">{view().hook}</p>
          <dl class="reader-dl">
            <div><dt>{t(props.lang, 'what')}</dt><dd>{view().what}</dd></div>
            <div><dt>{t(props.lang, 'who')}</dt><dd>{view().who}</dd></div>
            <div><dt>{t(props.lang, 'why')}</dt><dd>{view().why}</dd></div>
          </dl>

          <Show when={view().links.length > 0}>
            <section class="reader-section">
              <h3>{t(props.lang, 'links')}</h3>
              <div class="chips">
                <For each={view().links}>
                  {(link) => {
                    const target = resolveLink(link.source);
                    return (
                      <button
                        type="button"
                        class="chip"
                        disabled={!target || target.status === 'stub'}
                        title={target ? articleTitle(target, props.lang) : t(props.lang, 'relatedMissing')}
                        onClick={() => { if (target && target.status !== 'stub') props.onOpenArticle(target.id); }}
                      >
                        {link.label}
                      </button>
                    );
                  }}
                </For>
              </div>
            </section>
          </Show>

          <Show
            when={hasExtended()}
            fallback={
              <section class="artifact-block" aria-labelledby="artifacts-heading">
                <h3 id="artifacts-heading">{t(props.lang, 'artifacts')}</h3>
                <p class="artifact-hint">{volumeArtifactHint(props.volume, props.lang)}</p>
                <p class="artifact-note">{t(props.lang, 'artifactsNote')}</p>
              </section>
            }
          >
            <Show when={blocks().length > 0}>
              <section class="reader-section profile-blocks" aria-labelledby="blocks-heading">
                <h3 id="blocks-heading">{t(props.lang, 'profileBlocks')}</h3>
                <For each={blocks()}>
                  {(block) => (
                    <article class="content-block">
                      <h4>{block.title}</h4>
                      <Show when={block.content}>
                        <p class="block-content">{block.content}</p>
                      </Show>
                      <Show when={block.table && block.table.length > 0}>
                        <DataTable rows={block.table!} />
                      </Show>
                    </article>
                  )}
                </For>
              </section>
            </Show>

            <Show when={artifacts().length > 0}>
              <section class="reader-section artifacts-section" aria-labelledby="artifacts-heading">
                <h3 id="artifacts-heading">{t(props.lang, 'artifacts')}</h3>
                <div class="artifact-list">
                  <For each={artifacts()}>
                    {(artifact) => (
                      <figure class="artifact-item" classList={{ unverified: !artifact.allowed }}>
                        <div class="artifact-head">
                          <span class="artifact-type">{artifactTypeLabel(artifact)}</span>
                          <Show when={!artifact.allowed}>
                            <span class="status status-disputed">{t(props.lang, 'artifactUnverified')}</span>
                          </Show>
                        </div>
                        <figcaption class="artifact-caption">{artifact.caption}</figcaption>
                        <Show when={artifact.rows && artifact.rows.length > 0}>
                          <DataTable rows={artifact.rows!} />
                        </Show>
                        <Show when={artifact.content}>
                          <p class="artifact-content">{artifact.content}</p>
                        </Show>
                        <Show when={artifact.file}>
                          <p class="artifact-file"><b>{t(props.lang, 'artifactFile')}:</b> {artifact.file}</p>
                        </Show>
                        <Show when={artifact.url}>
                          <p class="artifact-file"><a href={artifact.url} target="_blank" rel="noreferrer">{artifact.url}</a></p>
                        </Show>
                        <dl class="artifact-meta">
                          <div><dt>{t(props.lang, 'artifactSource')}</dt><dd>{artifact.source}</dd></div>
                          <div><dt>{t(props.lang, 'artifactAuthor')}</dt><dd>{artifact.author}</dd></div>
                          <div><dt>{t(props.lang, 'artifactLicense')}</dt><dd>{artifact.license}</dd></div>
                          <Show when={artifact.obtained}>
                            <div><dt>{t(props.lang, 'artifactObtained')}</dt><dd>{artifact.obtained}</dd></div>
                          </Show>
                        </dl>
                      </figure>
                    )}
                  </For>
                </div>
              </section>
            </Show>
          </Show>

          <section class="reader-section sources">
            <h3>{t(props.lang, 'sources')}</h3>
            <ul>
              <For each={view().sources}>
                {(source) => (
                  <li>
                    <Show when={source.url} fallback={source.text}>
                      <a href={source.url} target="_blank" rel="noreferrer">{source.text}</a>
                    </Show>{' '}
                    <small>({source.kind === 'primary' ? t(props.lang, 'sourcePrimary') : t(props.lang, 'sourceSecondary')})</small>
                  </li>
                )}
              </For>
            </ul>
          </section>

          <div class="reader-footer">
            <div class="reader-share-actions">
              <button type="button" class="btn" onClick={() => copyText(citationText(), 'copiedCitation')}>{t(props.lang, 'copyCitation')}</button>
              <button type="button" class="btn" onClick={() => copyText(linkText(), 'copiedLink')}>{t(props.lang, 'copyLink')}</button>
              <Show when={canShare()}>
                <button type="button" class="btn" onClick={() => { void shareArticle(); }}>{t(props.lang, 'share')}</button>
              </Show>
              <span class="copy-status" role="status" aria-live="polite">{copyNotice()}</span>
            </div>
            <button type="button" class="btn primary" onClick={() => props.onClose()}>← {t(props.lang, 'backToVolume')}</button>
          </div>
        </div>
      </article>
    </div>
  );
}
