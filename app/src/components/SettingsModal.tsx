import { For, Show, onMount } from 'solid-js';
import type { Lang } from '../i18n';
import type { TextScale, ThemeMode } from '../types';
import { t } from '../i18n';

const SCALE_OPTIONS: TextScale[] = [100, 115, 130];
const THEME_OPTIONS: ThemeMode[] = ['system', 'light', 'dark'];

export default function SettingsModal(props: {
  lang: Lang;
  setLang: (lang: Lang) => void;
  reduceMotion: boolean;
  setReduceMotion: (value: boolean) => void;
  textScale: TextScale;
  setTextScale: (value: TextScale) => void;
  themeMode: ThemeMode;
  setThemeMode: (value: ThemeMode) => void;
  contentVersion: string;
  appVersion: string;
  articleCount: number;
  filledCount: number;
  enArticleCount: number;
  artifactCount: number;
  readCount: number;
  bookmarkCount: number;
  contentPackActive: boolean;
  contentNotice: string;
  onImportContentPack: (file: File) => void;
  onRollbackContent: () => void;
  onReset: () => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onClose: () => void;
}) {
  let closeBtn: HTMLButtonElement | undefined;
  let fileInput: HTMLInputElement | undefined;
  let packInput: HTMLInputElement | undefined;
  let modalRef: HTMLElement | undefined;
  onMount(() => closeBtn?.focus());

  const scaleLabel = (value: TextScale) => {
    if (value === 100) return t(props.lang, 'scale100');
    if (value === 115) return t(props.lang, 'scale115');
    return t(props.lang, 'scale130');
  };

  const themeLabel = (value: ThemeMode) =>
    t(props.lang, value === 'system' ? 'themeSystem' : value === 'light' ? 'themeLight' : 'themeDark');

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

  return (
    <div class="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}>
      <section ref={modalRef} class="modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title" onKeyDown={onKeyDown}>
        <div class="modal-head">
          <h2 id="settings-title">{t(props.lang, 'settingsTitle')}</h2>
          <button ref={closeBtn} type="button" class="btn" onClick={() => props.onClose()} aria-label={t(props.lang, 'close')}>✕</button>
        </div>

        <div class="settings-group">
          <h3>{t(props.lang, 'language')}</h3>
          <div class="segmented" role="group" aria-label={t(props.lang, 'language')}>
            <button type="button" class="btn" classList={{ on: props.lang === 'ru' }} aria-pressed={props.lang === 'ru'} onClick={() => props.setLang('ru')}>RU</button>
            <button type="button" class="btn" classList={{ on: props.lang === 'en' }} aria-pressed={props.lang === 'en'} onClick={() => props.setLang('en')}>EN</button>
          </div>
          <p class="hint">{t(props.lang, 'languageNote')}</p>
          <p class="hint">
            {t(props.lang, 'enCoverageNote')
              .replace('{translated}', String(props.enArticleCount))
              .replace('{filled}', String(props.filledCount))}
          </p>
        </div>

        <div class="settings-group">
          <h3>{t(props.lang, 'themeSetting')}</h3>
          <div class="segmented" role="group" aria-label={t(props.lang, 'themeSetting')}>
            <For each={THEME_OPTIONS}>
              {(value) => (
                <button
                  type="button"
                  class="btn"
                  classList={{ on: props.themeMode === value }}
                  aria-pressed={props.themeMode === value}
                  onClick={() => props.setThemeMode(value)}
                >
                  {themeLabel(value)}
                </button>
              )}
            </For>
          </div>
          <p class="hint">{t(props.lang, 'themeNote')}</p>
        </div>

        <div class="settings-group">
          <h3>{t(props.lang, 'textScale')}</h3>
          <div class="segmented" role="group" aria-label={t(props.lang, 'textScale')}>
            <For each={SCALE_OPTIONS}>
              {(value) => (
                <button
                  type="button"
                  class="btn"
                  classList={{ on: props.textScale === value }}
                  aria-pressed={props.textScale === value}
                  onClick={() => props.setTextScale(value)}
                >
                  {scaleLabel(value)}
                </button>
              )}
            </For>
          </div>
        </div>

        <div class="settings-group">
          <label class="checkbox-label">
            <input type="checkbox" checked={props.reduceMotion} onChange={(e) => props.setReduceMotion(e.currentTarget.checked)} />
            <span>{t(props.lang, 'reduceMotion')}</span>
          </label>
          <p class="hint">{t(props.lang, 'soundOff')}</p>
        </div>

        <div class="settings-group">
          <h3>{t(props.lang, 'progress')}</h3>
          <p class="settings-stats">{t(props.lang, 'readLabel')}: <b>{props.readCount}</b> · {t(props.lang, 'bookmarked')}: <b>{props.bookmarkCount}</b></p>
          <div class="buttons">
            <button type="button" class="btn" onClick={() => props.onExport()}>{t(props.lang, 'exportProgress')}</button>
            <button type="button" class="btn" onClick={() => fileInput?.click()}>{t(props.lang, 'importProgress')}</button>
            <button type="button" class="btn danger" onClick={() => props.onReset()}>{t(props.lang, 'resetProgress')}</button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              if (file) props.onImportFile(file);
              e.currentTarget.value = '';
            }}
          />
        </div>

        <div class="settings-group">
          <h3>{t(props.lang, 'contentUpdateTitle')}</h3>
          <p class="settings-stats">{props.contentPackActive ? t(props.lang, 'contentPackActive') : t(props.lang, 'contentPackBundled')}</p>
          <div class="buttons">
            <button type="button" class="btn" onClick={() => packInput?.click()}>{t(props.lang, 'importContentPack')}</button>
            <button type="button" class="btn" onClick={() => props.onRollbackContent()} disabled={!props.contentPackActive}>{t(props.lang, 'rollbackContentPack')}</button>
          </div>
          <p class="hint">{t(props.lang, 'contentPackHint')}</p>
          <Show when={props.contentNotice}>
            <p class="hint" role="status" aria-live="polite">{props.contentNotice}</p>
          </Show>
          <input
            ref={packInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              if (file) props.onImportContentPack(file);
              e.currentTarget.value = '';
            }}
          />
        </div>

        <div class="settings-about">
          <p><b>{t(props.lang, 'about')}</b> · v{props.appVersion}</p>
          <p class="hint">
            {t(props.lang, 'contentVersion')}: {props.contentVersion} · {props.articleCount.toLocaleString(props.lang === 'ru' ? 'ru-RU' : 'en-US')} {t(props.lang, 'articlesLabel')} · {props.filledCount} {t(props.lang, 'readyCount')} · {props.artifactCount} {t(props.lang, 'articlesWithArtifacts')}
          </p>
        </div>
      </section>
    </div>
  );
}
