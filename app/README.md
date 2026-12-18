# Атлас · прототип приложения (этапы 0–1)

Рабочий веб-прототип вертикального среза на **SolidJS + TypeScript + Vite**. Нативная оболочка **Tauri 2** собирается из `src-tauri/`: сборка и запуск на Windows/Linux подтверждены; Android- и iOS-проекты инициализированы (`src-tauri/gen/android`, `src-tauri/gen/apple`), debug-сборки проверены в CI (см. `GATE0-ОТЧЁТ.md`, `МОБИЛЬНЫЕ-ПЛАТФОРМЫ.md`, `../.github/workflows/mobile.yml`).

## Команды

```powershell
cd app
npm install
npm run data       # собрать src/data/volumes.json и design/tokens/volumes.json из томов/прототипа
npm run en         # проверить полноту EN-контента и обновить отчёт content/EN-ПОКРЫТИЕ.md
npm run contrast   # проверить контраст токенов 11 томов (WCAG 2.2 AA)
npm run dev        # локальная разработка: http://localhost:5173
npm run build      # production-сборка в app/dist
npm run preview    # просмотр собранного прототипа
npm run check      # data + en + contrast + typecheck + build
npm run desktop:dev   # Tauri 2 + Vite dev-сервер
npm run desktop:build # release-сборка и установщики Tauri 2
npx tauri build --debug --no-bundle  # быстрая debug-сборка exe без установщика
node ../tools/qa-windows-keyboard.mjs # клавиатурный сценарий release exe (Windows)
node ../tools/check-linux-readiness.mjs  # статическая проверка готовности Linux-сборки (Windows/Linux)
bash ../tools/qa-linux-smoke.sh src-tauri/target/release/atlas  # smoke-тест Linux под xvfb-run (только Linux, из app/)
```

## Что уже есть в прототипе

- **Полка 11 томов** — обложки с уникальными палитрами и паттернами, статистика, прогресс чтения.
- **Карта тома** — главы с количеством статей (в главе — описание и ключевые статьи), маршруты с прогрессом чтения и кнопкой «Продолжить», стенд-сигнатура; для тома 11 всё строится из `11-демосцена/данные/пилот.json` (8 глав на 555 статей, 4 маршрута).
- **Каталог** — виртуализированная сетка (в DOM только видимое окно карточек, без кнопки «Показать ещё»), фильтр по названию/категории, «только готовые», заглушки не открываются.
- **Статья** — пять базовых полей, статус, источники с кликабельными ссылками URL, связи, закладка, «прочитано»; профильные блоки и артефакты с таблицей, подписью, источником, автором, лицензией и датой (заполнены для 10 образцов тома 11; для остальных карточек — подсказка стандарта); фокус удерживается внутри экрана статьи и возвращается на карточку-открыватель при закрытии.
- **Поиск** — офлайн-индекс по 5032 статьям (названия + тексты + метаданные), фильтры по тому, категории и статусу, счётчик совпадений, навигация ↑/↓/Enter, быстрый вызов `Ctrl/Cmd+K`.
- **Стенд «Окно демо»** — Canvas: плазма, туннель, звёзды; эффекты и подписи из метаданных, пауза/скорость, FPS, клавиатура, reduced motion, текстовая альтернатива и таблица состояния.
- **Настройки** — язык интерфейса RU/EN (переведённые статьи и метаданные — на английском, остальное — русский оригинал с пометкой RU), тема оформления (`Системная` / `Светлая` / `Тёмная`; сохраняется в `atlas-theme`, следует `prefers-color-scheme`), масштаб текста 100/115/130% (сохраняется), уменьшение движения, пометка «звук выключен», экспорт/импорт прогресса и настроек JSON, сброс, версия приложения и контента из `src/data/meta.json`.
- **Шрифты** — локальные Inter Variable, JetBrains Mono Variable и PT Serif (Fontsource, SIL OFL 1.1; лицензии — `public/licenses/`), собираются в бандл и работают офлайн; `font-display: swap`.
- **Данные** — `src/data/volumes.json`: 11 томов, 5032 статьи, 140 заполненных статей (100 в томах 01–10 и 40 в томе 11), EN-перевод 140/140 из `<том>/данные/en.json`; `src/data/meta.json` — версия контента и счётчики (включая `enArticles`); `<том>/данные/артефакты.json` — профильные блоки и артефакты образцов; `design/tokens/volumes.json` — токены томов (DTCG-подобные).
- **Доступность** — axe-core 4.14.1 (devDependency), аудит WCAG 2.2 A/AA на главной (тёмная и светлая тема), настройках, поиске, томе, статье и главе: 0 нарушений; отчёт и инструкция — `A11Y-АУДИТ.md`.
- **QA** — отчёт веб-проверки `QA-ОТЧЁТ.md`: локальные ресурсы без внешних запросов (8 ресурсов, все с preview), загрузка ≈ 87/116 мс (DOMContentLoaded/load), пройденные проверки и ограничения. Клавиатурный сценарий release exe автоматизирован: `node ../tools/qa-windows-keyboard.mjs` (24/24 проверки); ручной аудит NVDA 2026-12-17 и чек-лист — в `A11Y-АУДИТ.md`.

## Структура

```
app/
  scripts/build-data.mjs      сборка данных и токенов из томов/прототипа
  scripts/contrast-check.mjs  проверка контраста токенов
  src/
    App.tsx                   оболочка, состояние, навигация, прогресс
    components/               Shelf, VolumeView, ChapterView, ArticleReader, VirtualGrid,
                              DemoStand, SearchOverlay, SettingsModal, ArticleCard
    data/volumes.json         сгенерированные данные для приложения
    data/meta.json            версия приложения/контента и счётчики
    styles.css                адаптивные стили, светлая/тёмная тема оболочки, темы томов, reduced motion
  public/licenses/            тексты лицензий OFL 1.1 для локальных шрифтов
  src-tauri/                  Tauri 2 (Cargo + tauri.conf.json + capabilities + icons)
    Cargo.lock                зафиксированные версии Rust-зависимостей
    icons/                    сгенерированные иконки приложения (PNG/ICO/ICNS, Android/iOS)
  GATE0-ОТЧЁТ.md              отчёт этапа 0 и матрица платформ
  A11Y-АУДИТ.md               отчёт axe-core-аудита доступности
  QA-ОТЧЁТ.md                 отчёт QA веб-прототипа
  ПРИЁМКА-LINUX.md            отчёт проверки Linux-версии (CI/smoke/статус «проверено»)
```

## Ограничения этапов 0–1

- Нативная сборка Tauri 2 подтверждена на Windows: debug и release `atlas.exe`; release-сборка `npm run desktop:build` создала MSI `Atlas_0.1.0_x64_en-US.msi` и NSIS `Atlas_0.1.0_x64-setup.exe` в `src-tauri/target/release/bundle/`; release exe запущен и проверен (окно «Атлас» отвечает). Приоритет владельца (2026-12-17): сначала полностью Windows-приложение (финальный релиз по `../ПЛАН-ФИНАЛЬНОГО-WINDOWS-РЕЛИЗА.md`; MSI/NSIS, установка/удаление и ручное обновление входят в Windows-релиз), затем Linux-приложение, затем мобильное приложение (Android/iOS); Linux проверен и закрыт по решению владельца со статусом «проверено» (2026-12-17), визуальные ручные проверки отложены до завершения реализации проекта (подробно — `ПРИЁМКА-LINUX.md`, `GATE0-ОТЧЁТ.md`, `QA-ОТЧЁТ.md`).
- Для пилотного тома 11 главы, маршруты и стенд строятся из `11-демосцена/данные/пилот.json`; для остальных 10 томов главы и маршруты пока используют временный каркас до этапа 3.
- Профильные блоки и артефакты заполнены для 10 образцов пилотного тома 11 (`11-демосцена/данные/артефакты.json`); остальные 100 образцов и 10 томов — задача редактуры по `СТАНДАРТ-КАРТОЧКИ.md`.
- Ссылки на источники в карточках и статьях обязательны по стандарту и контракту данных (`sources[].url`); все 110 образцов заполнены URL, `cards-check` проверяет наличие двух разных http(s)-ссылок, экран статьи выводит их кликабельными; сетевую доступность ссылок проверяет `tools/check-source-links.mjs` в еженедельном CI-job `source-links` (и локально/вручную), с учётом сайтов, блокирующих ботов.
- P1-07: тема оформления (системная/светлая/тёмная) реализована; светлая и тёмная палитры 11 томов генерируются в `scripts/build-data.mjs` и проверяются `scripts/contrast-check.mjs`; масштаб текста 100/115/130% реализован через CSS zoom; звук отмечен выключенным.
- CI: `.github/workflows/ci.yml` проверяет web/content, `cards-check` по 11 томам, собирает Tauri 2 debug на Windows/Linux/macOS и проверяет автора/коммиттера коммитов; `.github/workflows/linux-release.yml` собирает AppImage/deb/rpm, smoke под Xvfb, SHA-256 и artifacts; `.github/workflows/windows-release.yml` собирает Windows MSI/NSIS, SHA-256, NSIS smoke и artifacts (push в main, теги `v*`, `workflow_dispatch`). Тяжёлые сборки используют `Swatinem/rust-cache@v2` (`workspaces: app/src-tauri -> target`); в CI job `changes` пропускает Tauri-сборку, если все изменённые файлы — `*.md`; Windows release не запускается на docs-only push в `main` (`paths-ignore: '**/*.md'`), теги `v*` и `workflow_dispatch` сохранены. Вместе с релизом Windows на GitHub публикуются релизы других платформ (решение владельца, 2026-12-18): по тегу `v*` выпускается единый GitHub Release со сборками Windows (MSI/NSIS), Linux (AppImage/deb/rpm), Android (AAB) и iOS (IPA) и их контрольными суммами; шаги `Publish … on tag` есть в `windows-release.yml`, `linux-release.yml` и `mobile.yml`, Android/iOS-ассеты добавляются в тот же релиз после настройки секретов подписи. Полноту ассетов выпущенного релиза проверяет workflow `.github/workflows/release-check.yml` (автоматически на push тега `v*` с ожиданием ассетов до 30 минут; вручную — Actions → Release check → Run workflow с входами `tag`, `allow_incomplete`, `wait_seconds`) и скрипт `node ../tools/check-release-assets.mjs --tag vX.Y.Z [--wait 1800 --interval 15]`; `--allow-incomplete` допускает старые релизы без Android/iOS.
- Мобильные платформы (2026-12-17): Android-проект Tauri инициализирован в `src-tauri/gen/android` (`minSdk = 29`, `targetSdk = 37`, `applicationId = ru.atlas.encyclopedia`), iOS-проект — в `src-tauri/gen/apple` (`iOS 16.0`, `ru.atlas.encyclopedia`); в `tauri.conf.json` заданы `bundle.android.minSdkVersion = 29` и `bundle.iOS.minimumSystemVersion = "16.0"`. `.github/workflows/mobile.yml`: Android debug APK arm64+x86_64 на `ubuntu-latest` (Java 17, Android SDK/NDK; smoke в Android-эмуляторе API 34 x86_64 через `tools/qa-android-emulator.sh`) и iOS simulator debug build arm64 на `macos-latest` (XcodeGen; smoke в iPhone simulator; запуск по `workflow_dispatch` и тегам `v*`). Mobile run `50059633392` успешно собрал оба артефакта; smoke-тесты пройдены: iOS simulator run `50076926346` (процесс `ru.atlas.encyclopedia` жив, артефакт `atlas-ios-smoke-…` 566 925 байт) и Android emulator run `50083761122` (APK 246 951 722 байта установлен, `MainActivity` запущена, smoke-артефакт 54 919 байт). Подробно — `МОБИЛЬНЫЕ-ПЛАТФОРМЫ.md`. Добавлены npm-скрипты `android:init`/`android:build`/`ios:init`/`ios:build`. Локально Android SDK/NDK и Xcode отсутствуют: Android-проект сгенерирован с временными NDK-заглушками, запуск проверяется в CI.
- Процесс (2026-12-17): GitHub-репозиторий `vsharmanov/Atlas` используется как хранилище (локальная работа + push); Windows собирается локально (`npm run desktop:build`) и в GitHub Actions с установщиками MSI/NSIS; все локальные и GitHub-коммиты оформляются на `vsharmanov <v.v.sharmanov@gmail.com>` (локальный git config и `GIT_*` в workflow). Windows release run `50031546220` и CI run `50031546163` (коммит `8bc44e8`) завершены успешно; MSI/NSIS собраны, NSIS smoke пройден, SHA-256 совпали. Последние проверки для коммита `7ee9071`: CI run `50035181890` и Windows release run `50035181828` завершены успешно, job `commit-author` подтвердил автора/коммиттера.
- Linux (2026-12-17): workflow `.github/workflows/linux-release.yml` выполнен на `ubuntu-latest` (run `50024853162`) — собраны `Atlas_0.1.0_amd64.AppImage`, `Atlas_0.1.0_amd64.deb`, `Atlas-0.1.0-1.x86_64.rpm`, SHA-256 проверены, smoke-тест под Xvfb нашёл окно приложения; локальные копии — в `release/linux/` (в `.gitignore`), подробно — `ПРИЁМКА-LINUX.md`. Linux-этап проверен и закрыт по решению владельца со статусом «проверено»; визуальные ручные проверки (окно, навигация, установка пакетов, клавиатура, screen reader, замеры) владелец выполнит после завершения реализации проекта.
- EN-контент: интерфейс, метаданные 11 томов и 140 заполненных статей переведены на английский (слой `<том>/данные/en.json`, отчёт `../content/EN-ПОКРЫТИЕ.md`); 4 892 заглушки и внутренние тексты SignatureStand показываются в EN-режиме на русском с пометкой RU/примечанием; редакторская вычитка RU/EN проведена 2026-12-18 (`../content/ВЫЧИТКА-RU-EN.md`), проверка — `npm run en` (`../tools/en-coverage.mjs`, включая факт-паритет чисел/дат/годов RU→EN).
- Доступность: axe-core-аудит пройден (0 нарушений на 7 сценариях, `A11Y-АУДИТ.md`); веб-проверка `QA-ОТЧЁТ.md` подтвердила отсутствие внешних запросов и загрузку с локального preview. В release exe проверены экраны UI Automation (главная — 33 элемента, настройки — 72, поиск — 39, том 11 — 135), закрытие настроек по Escape, автоматизированный клавиатурный сценарий (24/24 через WebView2 CDP, `../tools/qa-windows-keyboard.mjs`), запуск стенда, расширенные замеры (FPS 145–162 кадров/с; суммарная память WebView2 370–381 МБ в покое и 423–432 МБ на стенде) и закрытие окна во время демо; в коде нет сетевых API, у `atlas.exe` 0 TCP-соединений, у дочернего WebView2 остаются фоновые соединения к Microsoft IP. Офлайн-эмуляция WebView2 работает; по решению владельца (2026-12-17) строгий офлайн-тест исключён из текущей приёмки (прежних проверок достаточно, строгий тест — вручную позже). Ручной аудит NVDA выполнен 2026-12-17 с портативным NVDA 2026.3.2 (skip-link, настройки, поиск, статья, стенд, reduced motion и чтение Canvas-альтернативы в browse-режиме; подробно — `A11Y-АУДИТ.md`), расширенные замеры на текущем Windows-устройстве сняты; блок W1 финального Windows-релиза завершён (CSP, локализация RU/EN, служебный экран ошибки, история переходов, копирование цитаты/ссылки, сортировка и прокрутка, 24/24 и axe 0); следующий блок — W2 (авторские данные и 10 стендов-сигнатур), затем W3–W4; Linux и мобильные платформы — после Windows-версии.
