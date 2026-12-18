import { For, Show, createEffect, createMemo, createSignal, onMount } from 'solid-js';
import type { Volume } from '../types';
import type { Lang } from '../i18n';
import { t } from '../i18n';
import { articleFallback, articleField, articleTitle, categoryLabelFor, localizedCategory, volumeTitle } from '../content';
import { statusClass } from '../lib';

interface IndexEntry {
  vi: number;
  card: Volume['cards'][number];
  titleRu: string;
  titleEn: string;
  haystack: string;
}

interface SearchResult {
  vi: number;
  card: Volume['cards'][number];
  score: number;
}

export default function SearchOverlay(props: {
  volumes: Volume[];
  lang: Lang;
  onClose: () => void;
  onOpenArticle: (volumeIndex: number, articleId: string) => void;
}) {
  const [q, setQ] = createSignal('');
  const [volFilter, setVolFilter] = createSignal('');
  const [catFilter, setCatFilter] = createSignal('');
  const [statusFilter, setStatusFilter] = createSignal('');
  const [activeIndex, setActiveIndex] = createSignal(0);
  let inputRef: HTMLInputElement | undefined;
  let modalRef: HTMLElement | undefined;
  const itemRefs: (HTMLButtonElement | undefined)[] = [];
  onMount(() => inputRef?.focus());

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== 'Tab' || !modalRef) return;
    const focusable = Array.from(
      modalRef.querySelectorAll<HTMLElement>(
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

  const index = createMemo<IndexEntry[]>(() => {
    const out: IndexEntry[] = [];
    for (let vi = 0; vi < props.volumes.length; vi++) {
      const volume = props.volumes[vi];
      for (const card of volume.cards) {
        const titleRu = card.title.toLowerCase();
        const titleEn = card.en?.title ? card.en.title.toLowerCase() : '';
        const ru = `${titleRu} ${card.category} ${card.group} ${card.what} ${card.who} ${card.hook} ${card.why}`.toLowerCase();
        const categoryEn = volume.en?.categories?.[card.category] || '';
        const en = card.en
          ? `${titleEn} ${categoryEn} ${card.en.what} ${card.en.who} ${card.en.hook} ${card.en.why}`.toLowerCase()
          : categoryEn.toLowerCase();
        out.push({ vi, card, titleRu, titleEn, haystack: `${ru} ${en}` });
      }
    }
    return out;
  });

  const categories = createMemo(() => {
    const seen = new Set<string>();
    for (const volume of props.volumes) {
      for (const card of volume.cards) seen.add(card.category);
    }
    const locale = props.lang === 'ru' ? 'ru' : 'en';
    return [...seen].sort((a, b) => categoryLabelFor(a, props.volumes, props.lang).localeCompare(categoryLabelFor(b, props.volumes, props.lang), locale));
  });

  const matches = createMemo(() => {
    const query = q().trim().toLowerCase();
    if (query.length < 2) return [];
    const tokens = query.split(/\s+/).filter(Boolean);
    const isEn = props.lang === 'en';
    const out: SearchResult[] = [];
    for (const entry of index()) {
      if (volFilter() && props.volumes[entry.vi].num !== volFilter()) continue;
      if (catFilter() && entry.card.category !== catFilter()) continue;
      if (statusFilter() && entry.card.status !== statusFilter()) continue;
      if (!tokens.every((tok) => entry.haystack.includes(tok))) continue;
      const title = isEn && entry.titleEn ? entry.titleEn : entry.titleRu;
      let score = 0;
      if (title === query) score += 100;
      else if (title.startsWith(query)) score += 60;
      else if (title.includes(query)) score += 30;
      for (const tok of tokens) {
        if (title.startsWith(tok)) score += 15;
        else if (title.includes(tok)) score += 8;
      }
      if (isEn) score += entry.titleEn ? 6 : -3;
      if (entry.card.status !== 'stub') score += 5;
      out.push({ vi: entry.vi, card: entry.card, score });
    }
    const locale = isEn ? 'en' : 'ru';
    out.sort((a, b) => b.score - a.score || articleTitle(a.card, props.lang).localeCompare(articleTitle(b.card, props.lang), locale));
    return out;
  });

  const results = createMemo(() => matches().slice(0, 80));
  const totalMatches = () => matches().length;
  const activeId = () => (results().length > 0 ? `search-result-${activeIndex()}` : undefined);

  createEffect(() => {
    q();
    volFilter();
    catFilter();
    statusFilter();
    setActiveIndex(0);
  });

  const moveActive = (delta: number) => {
    const list = results();
    if (!list.length) return;
    let next = activeIndex();
    for (let step = 0; step < list.length; step++) {
      next = (next + delta + list.length) % list.length;
      if (list[next].card.status !== 'stub') {
        setActiveIndex(next);
        itemRefs[next]?.scrollIntoView({ block: 'nearest' });
        return;
      }
    }
  };

  const openResult = (resultIndex: number) => {
    const result = results()[resultIndex];
    if (!result || result.card.status === 'stub') return;
    props.onOpenArticle(result.vi, result.card.id);
  };

  const onInputKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveActive(1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveActive(-1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const current = results()[activeIndex()];
      if (current && current.card.status !== 'stub') {
        openResult(activeIndex());
      } else {
        const firstAvailable = results().findIndex((r) => r.card.status !== 'stub');
        if (firstAvailable >= 0) openResult(firstAvailable);
      }
    }
  };

  const statusText = (status: string) => t(props.lang, status === 'verified' ? 'verified' : status === 'estimate' ? 'estimate' : status === 'disputed' ? 'disputed' : 'stub');

  return (
    <div class="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}>
      <section ref={modalRef} class="modal search-modal" role="dialog" aria-modal="true" aria-labelledby="search-modal-title" onKeyDown={onKeyDown}>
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
            onKeyDown={onInputKeyDown}
            placeholder={t(props.lang, 'searchPlaceholder')}
            aria-label={t(props.lang, 'searchTitle')}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={q().trim().length >= 2 && results().length > 0}
            aria-controls="search-results"
            aria-activedescendant={activeId()}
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
              {(v) => <option value={v.num}>{v.num} · {volumeTitle(v, props.lang)}</option>}
            </For>
          </select>
          <select
            class="search-select"
            value={catFilter()}
            onChange={(e) => setCatFilter(e.currentTarget.value)}
            aria-label={t(props.lang, 'searchCategory')}
          >
            <option value="">{t(props.lang, 'searchAllCategories')}</option>
            <For each={categories()}>
              {(category) => <option value={category}>{categoryLabelFor(category, props.volumes, props.lang)}</option>}
            </For>
          </select>
          <select
            class="search-select"
            value={statusFilter()}
            onChange={(e) => setStatusFilter(e.currentTarget.value)}
            aria-label={t(props.lang, 'searchStatus')}
          >
            <option value="">{t(props.lang, 'searchAllStatuses')}</option>
            <option value="verified">{t(props.lang, 'verified')}</option>
            <option value="estimate">{t(props.lang, 'estimate')}</option>
            <option value="disputed">{t(props.lang, 'disputed')}</option>
            <option value="stub">{t(props.lang, 'stub')}</option>
          </select>
        </div>
        <Show
          when={q().trim().length >= 2}
          fallback={<p class="modal-hint">{t(props.lang, 'searchHelp')}</p>}
        >
          <p class="modal-hint">
            {results().length < totalMatches() ? `${results().length} / ` : ''}{totalMatches()} {t(props.lang, 'results')}
            {totalMatches() > 0 ? ` · ${t(props.lang, 'searchKeysHint')}` : ''}
          </p>
          <Show when={results().length > 0} fallback={<p class="empty">{t(props.lang, 'searchEmpty')}</p>}>
            <div class="search-results" id="search-results" role="listbox" aria-label={t(props.lang, 'searchTitle')}>
              <For each={results()}>
                {(r, i) => (
                  <button
                    ref={(el) => { itemRefs[i()] = el; }}
                    type="button"
                    id={`search-result-${i()}`}
                    class="search-result"
                    classList={{ active: activeIndex() === i() }}
                    role="option"
                    aria-selected={activeIndex() === i()}
                    tabindex="-1"
                    disabled={r.card.status === 'stub'}
                    onMouseEnter={() => { if (r.card.status !== 'stub') setActiveIndex(i()); }}
                    onClick={() => openResult(i())}
                  >
                    <span class="search-result-top">
                      <span class="mono">{t(props.lang, 'volumeLabel')} {props.volumes[r.vi].num}</span>
                      <span>{localizedCategory(props.volumes[r.vi], r.card.category, props.lang)}</span>
                      <span class={statusClass(r.card.status)}>{statusText(r.card.status)}</span>
                    </span>
                    <b>
                      {articleTitle(r.card, props.lang)}
                      <Show when={articleFallback(r.card, props.lang)}>
                        {' '}<span class="lang-chip" title={t(props.lang, 'ruOriginal')} aria-label={t(props.lang, 'ruOriginal')}>{t(props.lang, 'ruChip')}</span>
                      </Show>
                    </b>
                    <Show when={r.card.status !== 'stub'}>
                      <small>{articleField(r.card, 'hook', props.lang) || articleField(r.card, 'what', props.lang)}</small>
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
