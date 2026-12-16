import { onMount } from 'solid-js';
import type { Lang } from '../i18n';
import { t } from '../i18n';

export default function SettingsModal(props: {
  lang: Lang;
  setLang: (lang: Lang) => void;
  reduceMotion: boolean;
  setReduceMotion: (value: boolean) => void;
  readCount: number;
  bookmarkCount: number;
  onReset: () => void;
  onExport: () => void;
  onImportFile: (file: File) => void;
  onClose: () => void;
}) {
  let closeBtn: HTMLButtonElement | undefined;
  let fileInput: HTMLInputElement | undefined;
  onMount(() => closeBtn?.focus());

  return (
    <div class="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) props.onClose(); }}>
      <section class="modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settings-title">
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
        </div>

        <div class="settings-group">
          <label class="checkbox-label">
            <input type="checkbox" checked={props.reduceMotion} onChange={(e) => props.setReduceMotion(e.currentTarget.checked)} />
            <span>{t(props.lang, 'reduceMotion')}</span>
          </label>
        </div>

        <div class="settings-group">
          <h3>{t(props.lang, 'progress')}</h3>
          <p class="settings-stats">Прочитано: <b>{props.readCount}</b> · {t(props.lang, 'bookmarked')}: <b>{props.bookmarkCount}</b></p>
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

        <div class="settings-about">
          <p><b>{t(props.lang, 'about')}</b></p>
          <p class="hint">SolidJS + Vite · офлайн-данные · 11 томов · 5032 статьи · 110 готовых образцов. Профильные артефакты — по СТАНДАРТ-КАРТОЧКИ.md.</p>
        </div>
      </section>
    </div>
  );
}
