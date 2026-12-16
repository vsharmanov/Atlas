import { For, Show, createMemo, createSignal, onMount } from 'solid-js';
import type { Volume } from '../types';
import type { Lang } from '../i18n';
import { t } from '../i18n';
import { statusClass } from '../lib';

export default function SearchOverlay(props: {
  volumes: Volume[];
  lang: Lang;
  onClose: () => void;
  onOpenArticle: (volumeIndex: number, articleId: string) => void;
}) {
  const [q, setQ] = createSignal('');
  const [volFilter, setVolFilter] = createSignal('');
  let inputRef: HTMLInputElement | undefined;
  onMount(() => inputRef?.focus());

  const results = createMemo(() => {
    const query = q().trim().toLowerCase();
    if (query.length < 2) return [];
    const tokens = query.split(/\s+/).filter(Boolean);
    const out: { vi: number; card: Volume['cards'][number]; score: number }[] = [];
    for (let vi = 0; vi < props.volumes.length; vi++) {
      const volume = props.volumes[vi];
      if (volFilter() && volume.num !== volFilter()) continue;
      for (const card of volume.cards) {
        const title = card.title.toLowerCase();
        const haystack = `${title} ${card.what} ${card.who} ${card.hook} ${card.why}`.toLowerCase();
        if (!tokens.every((tok) => haystack.includes(tok))) continue;
        let score = 0;
        if (title === query) score += 100;
        else if (title.startsWith(query)) score += 60;
        else if (title.includes(query)) score += 30;
        for (const tok of tokens) {
          if (title.startsWith(tok)) score += 15;
          else if (title.includes(tok)) score += 8;
        }
        if (card.status !== 'stub') score += 5;
        out.push({ vi, card, score });
      }
    }
    out.sort((a, b) => b.score - a.score || a.card.title.localeCompare(b.card.title, 'ru'));
    return out.slice(0, 80);
  });

  const statusText = (status: string) => t(props.lang, status === 'verified' ? 'verified' : status === 'estimate' ? 'estimate' : status === 'disputed' ? 'disputed' : 'stub');

  return (
    <div class="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}>
      <section class="modal search-modal" role="dialog" aria-modal="true" aria-labelledby="search-modal-title">
        <div class="modal-head">
          <h2 id="search-modal-title">{t(props.lang, 'searchTitle')}</h2>
          <button type="button" class="btn" onClick={() => props.onClose()} aria-label={t(props.lang, 'close')}>✕</button>
        </div>
        <div class="search-controls">
          <input
            ref={inputRef}
            type="search"
            class="search-input"
            value={q()}
            onInput={(e) => setQ(e.currentTarget.value)}
            placeholder={t(props.lang, 'searchPlaceholder')}
            aria-label={t(props.lang, 'searchTitle')}
            autocomplete="off"
          />
          <select
            class="search-select"
            value={volFilter()}
            onChange={(e) => setVolFilter(e.currentTarget.value)}
            aria-label={t(props.lang, 'allVolumes')}
          >
            <option value="">{t(props.lang, 'allVolumes')}</option>
            <For each={props.volumes}>
              {(v) => <option value={v.num}>{v.num} · {v.title}</option>}
            </For>
          </select>
        </div>
        <Show when={q().trim().length >= 2} fallback={<p class="modal-hint">Введите минимум 2 символа для поиска по названиям и готовым статьям. <kbd>Ctrl / Cmd + K</kbd> — открыть поиск.</p>}>
          <p class="modal-hint">{results().length} {t(props.lang, 'results')}</p>
          <Show when={results().length > 0} fallback={<p class="empty">{t(props.lang, 'searchEmpty')}</p>}>
            <div class="search-results" role="list">
              <For each={results()}>
                {(r) => (
                  <button
                    type="button"
                    class="search-result"
                    role="listitem"
                    disabled={r.card.status === 'stub'}
                    onClick={() => props.onOpenArticle(r.vi, r.card.id)}
                  >
                    <span class="search-result-top">
                      <span class="mono">Том {props.volumes[r.vi].num}</span>
                      <span>{r.card.category}</span>
                      <span class={statusClass(r.card.status)}>{statusText(r.card.status)}</span>
                    </span>
                    <b>{r.card.title}</b>
                    <Show when={r.card.status !== 'stub'}>
                      <small>{r.card.hook || r.card.what}</small>
                    </Show>
                  </button>
                )}
              </For>
            </div>
          </Show>
        </Show>
      </section>
    </div>
  );
}
