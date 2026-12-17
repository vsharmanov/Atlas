# Отчёт сборки и проверки Linux-версии «Атлас»

**Дата:** 2026-12-17  
**Основание:** ТЗ 1.0 `ТЗ-интерактивное-приложение.md`, `ПЛАН-РЕАЛИЗАЦИИ-ТЗ.md`, закрытие Windows-версии (`app/АКТ-ПРИЁМКИ-WINDOWS.md`).  
**Статус:** **техническая сборка и CI-проверка пройдены; приёмка Linux не закрыта** — требуется визуальная проверка на живом Linux-хосте владельцем.

## 1. Выполненная сборка

- Репозиторий: `https://github.com/vsharmanov/Atlas.git`, ветка `main`, коммит `c8f419a3fb67328ed3e536a40fbfb4b431d89eda` (`c8f419a`; в истории до переписывания — `626e147`).
- Workflow: `.github/workflows/linux-release.yml`, запуск `workflow_dispatch` через GitHub API.
- Run: `50024853162` — **успешно** (`completed / success`), все обязательные шаги job «Linux bundle and smoke test» успешны; шаг публикации Release на теге пропущен (`skipped`), так как запуск ручной.
- URL: https://github.com/vsharmanov/Atlas/actions/runs/50024853162
- На `ubuntu-latest` выполнены: установка WebKitGTK/AppIndicator/rsvg/patchelf/Xvfb/xdotool/x11-utils, `npm ci`, `node tools/check-linux-readiness.mjs`, `npm run check`, `cards-check` по 11 томам, `npm run tauri -- build --ci --bundles appimage deb rpm`, формирование `SHA256SUMS.txt`, smoke-тест под Xvfb, загрузка artifacts.

## 2. Артефакты Linux

| Файл | Размер, байт | SHA-256 |
|---|---:|---|
| `Atlas_0.1.0_amd64.AppImage` | 87 230 968 | `bff7812ef5b4bb093a8713d97b0b3433a8f5572d6596b3822271e43985050ee3` |
| `Atlas_0.1.0_amd64.deb` | 3 831 562 | `ddb9c40d8684d6ceb843eb68c0794465b1bafad8cb9598b4fc16870e17557217` |
| `Atlas-0.1.0-1.x86_64.rpm` | 3 837 594 | `58035b90ef9c468ac71c3ed7571123b375698c0d4b0a4790ba19dfdbd6077bd5` |

- Локальные копии и `SHA256SUMS.txt` находятся в `release/linux/` (каталог добавлен в `.gitignore`, в Git не коммитятся); SHA-256 локальных копий совпали с `SHA256SUMS.txt` пакета.
- В GitHub Actions доступны artifacts: `atlas-linux-626e14750cf6c077b1888d0dcf78cc7892463b9e` (zip 94 210 938 байт) и `atlas-linux-smoke-626e14750cf6c077b1888d0dcf78cc7892463b9e` (`linux-smoke.log`); имена artifacts сохранили SHA прежней истории до переписывания.
- Шаг публикации GitHub Release на теге пропущен (`skipped`): запуск был ручным (`workflow_dispatch`), тег не создавался.

## 3. Smoke-тест под Xvfb

- `tools/qa-linux-smoke.sh` запустил собранный `app/src-tauri/target/release/atlas` под `xvfb-run`, дождался окна «Атлас» и закрыл приложение.
- `linux-smoke.log`: `Окно приложения найдено: 4194308`; присутствует предупреждение AT-SPI `dbind-WARNING` об отсутствии accessibility bus в Xvfb (не ошибка запуска приложения).
- Это подтверждает запуск процесса и создание окна в Linux CI, но **не заменяет** визуальную проверку и ручной сценарий на живом Linux.

## 4. Что не проверено и ограничения

- Визуальная проверка окна, навигации, каталога, статьи и интерактивного стенда на живом Linux-хосте человеком не выполнена.
- Установка и запуск `.deb` / `.rpm` / AppImage на реальном дистрибутиве, клавиатурный сценарий, скриншоты, замеры старта/памяти/FPS, офлайн-режим и ручной screen reader на Linux не выполнены.
- Flatpak (ТЗ P3-05) — отдельная задача: штатный `tauri-cli` не собирает Flatpak; манифест и сборка не добавлены, требуется отдельное решение по объёму.
- Подпись Linux-пакетов, репозитории и автообновление в текущий объём не входят.
- GitHub Actions artifacts имеют ограниченный срок хранения; для долгосрочной публикации нужен GitHub Release (например, по тегу `v*`) или иной канал.
- Windows-версия остаётся закрытой и не изменялась.

## 5. Что нужно для закрытия Linux-приёмки

1. Владельцу открыть Linux-хост или виртуальную машину и проверить `Atlas_0.1.0_amd64.AppImage` (или установить `.deb` / `.rpm`): окно, навигация, открытие статьи и стенда, клавиатурный фокус, закрытие окна.
2. При необходимости выполнить публикацию Linux-артефактов через тег `v*` (шаг workflow «Publish Linux release assets on tag») или отдельный GitHub Release.
3. После визуальной проверки и решения владельца оформить итоговый акт приёмки Linux; до этого Linux-этап считается технически выполненным, но не принятым.
