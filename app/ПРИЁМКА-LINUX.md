# Отчёт подготовки Linux-версии «Атлас»

**Дата:** 2026-12-17  
**Основание:** ТЗ 1.0 `ТЗ-интерактивное-приложение.md`, `ПЛАН-РЕАЛИЗАЦИИ-ТЗ.md`, закрытие Windows-версии (`app/АКТ-ПРИЁМКИ-WINDOWS.md`).  
**Статус:** **не закрыта**. Linux-бинарник и пакеты AppImage/deb/rpm не собраны и не запускались: на текущей машине нет Linux-среды, а у репозитория нет remote и доступа к CI. Подготовлены release-workflow, smoke-тест и статическая проверка; они ещё не исполнялись в Linux.

## 1. Проверка окружения (2026-12-17)

- ОС: Windows 11; WSL не установлен (`wsl.exe` сообщает, что Windows Subsystem for Linux не установлена); прав администратора в сессии нет (группа администраторов deny-only).
- Нет Docker, Podman, QEMU, VirtualBox, VMware, Vagrant, Multipass; нет Linux-компиляторов (`x86_64-linux-gnu-gcc`, `zig`, `clang`).
- Rust установлен только с таргетом `x86_64-pc-windows-msvc`; Linux-таргета и WebKitGTK нет. Tauri на Windows в `tauri build --help` предлагает только `msi`/`nsis`, то есть Linux-бандлы на этой машине не собираются.
- `git remote -v` пуст; `gh` CLI и токены GitHub в окружении отсутствуют. GitHub API доступен (HTTP 200), но push/workflow/release без remote и прав невозможны.
- Итог: локальная сборка Linux-артефактов и запуск Linux CI сейчас недоступны. Windows-артефакты (`exe`, MSI, NSIS) не являются Linux-артефактами.

## 2. Что подготовлено в репозитории

- `.github/workflows/linux-release.yml` — Linux release workflow (`workflow_dispatch` и теги `v*`) на `ubuntu-latest`: установка WebKitGTK/AppIndicator/rsvg/patchelf, `xvfb`, `xdotool`, `x11-utils`, `file`; `npm ci`, `npm run check`, `cards-check` по 11 томам; `tauri build --bundles appimage deb rpm --ci`; подготовка `dist/linux/` и `SHA256SUMS.txt`; smoke-тест под Xvfb; загрузка артефактов и публикация release на теге. **Workflow ещё не запускался.**
- `tools/qa-linux-smoke.sh` — запуск собранного бинарника под `xvfb-run`, ожидание окна «Атлас» через `xdotool`/`xwininfo` до 60 с, проверка что процесс не упал, корректное закрытие; пишет `linux-smoke.log`. На Windows не запускался (нет `bash`/`xvfb-run`).
- `tools/check-linux-readiness.mjs` — статическая проверка репозитория; **пройдена 2026-12-17**: Tauri-конфигурация (`Atlas 0.1.0`, `ru.atlas.encyclopedia`), наличие иконок, Cargo/npm lockfile, данных и контент-пакета; в 21 проверенном файле исходников нет Windows-путей; workflow содержит WebKitGTK, bundle-сборку, SHA-256 и artifacts; smoke-скрипт содержит Xvfb/xdotool/xwininfo. Проверка явно не доказывает сборку или запуск.
- `app/src-tauri/tauri.conf.json` не менялся: `bundle.targets: "all"`, PNG-иконки для Linux присутствуют; в `app/src`, `app/scripts` и `app/src-tauri/src` Windows-специфичных путей не найдено.

## 3. Как выполнить сборку и закрыть Linux-этап

Нужен один из вариантов доступа:

1. **GitHub Actions (рекомендуется):** добавить remote с правами push/Actions, отправить ветку `main`, запустить workflow **Linux release** (`workflow_dispatch`) или создать тег `v*`. Ожидаемые артефакты: `Atlas_0.1.0_amd64.deb`, `atlas-0.1.0-1.x86_64.rpm`, `atlas_0.1.0_amd64.AppImage` (точные имена — по выводу Tauri), `SHA256SUMS.txt` и `linux-smoke.log`.
2. **Linux-хост или Linux-среда (WSL/Docker/VM):** установить `libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf xvfb xdotool x11-utils file`, затем выполнить:
   ```bash
   node tools/check-linux-readiness.mjs
   cd app && npm ci && npm run check
   npm run tauri -- build --bundles appimage deb rpm --ci
   cd .. && bash tools/qa-linux-smoke.sh app/src-tauri/target/release/atlas
   ```
   После сборки собрать `SHA256SUMS.txt` для файлов в `app/src-tauri/target/release/bundle/{appimage,deb,rpm}`.

**Критерии закрытия Linux-этапа:** зелёный Linux release workflow (или эквивалентный лог Linux-хоста); наличие AppImage, deb и rpm ненулевого размера с совпадающими SHA-256; пройденный smoke-тест под Xvfb; `npm run check`, `cards-check` и `check-linux-readiness.mjs` на Linux; ручная визуальная проверка на живом Linux-хосте (окно, навигация, статья, стенд) — без неё этап не закрывать.

## 4. Ограничения и что не проверено

- Фактическая сборка, установка и запуск на Linux не выполнены; Linux-артефактов в репозитории нет.
- Визуальная проверка окна, клавиатурный сценарий, замеры старта/памяти/FPS, офлайн-режим и ручной screen reader на Linux не выполнены.
- Smoke-тест под Xvfb доказывает запуск процесса и наличие окна, но не заменяет визуальную проверку человеком.
- Flatpak (ТЗ P3-05) — отдельная задача: штатный `tauri-cli` не собирает Flatpak, манифест/сборка не добавлены и требуют отдельного решения по объёму.
- Подпись пакетов, репозитории и автообновление для Linux в текущий объём не входят.
- Windows-версия остаётся закрытой и не изменялась.
