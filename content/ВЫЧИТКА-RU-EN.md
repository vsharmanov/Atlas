# Вычитка RU/EN · «Атлас»

**Дата:** 2026-12-18  
**Объём:** 140 заполненных статей (10 в каждом из томов 01–10 и 40 в томе 11) в обоих языках (RU и EN).  
**Статус:** все 140 статей проверены в RU и EN; замечания исправлены в исходниках; автоматические проверки пройдены.

## Правило (решение владельца)

> Статьи должны быть полными — максимум информации в сжатом виде. Это касается обоих языков (RU и EN). Информация должна быть достоверной и проверенной.

Правило закреплено в `СТАНДАРТ-КАРТОЧКИ.md` (разделы 1, 4, 8, 9) и `state.md` (принятые решения): статьи должны быть полными — максимум информации в сжатом виде, без потери фактов; одинаково для RU и EN; каждое утверждение опирается на источник или честно помечается оценкой/спорным/непроверенным; EN-версия обязана факт-в-факт соответствовать RU (числа, даты, имена, единицы, связи, состав артефактов).

## Как проводилась вычитка

Автоматическая сверка факт-паритета чисел/дат/годов RU→EN (tools/en-coverage.mjs), затем пакетная редакторская вычитка RU и EN по томам с исправлением исходников (карточки-образцы.md, данные/артефакты.json, данные/en.json), пересборкой данные/карточки.json и проверкой cards-check; часть B тома 11 вычитана лидером; после правок — npm run check (data + en + contrast + typecheck + build).

## Итоги по томам

| Том | Проверено статей | Правок RU | Правок EN | Исправленных замечаний | Непроверенных фактов |
|---|---:|---:|---:|---:|---:|
| 01 01-обратная-совместимость | 10 | 4 | 4 | 4 | 5 |
| 02 02-диспетчер | 10 | 2 | 2 | 2 | 5 |
| 03 03-парадигма | 10 | 7 | 7 | 5 | 4 |
| 04 04-тизер | 10 | 8 | 10 | 8 | 4 |
| 05 05-трилемма | 10 | 9 | 7 | 7 | 4 |
| 06 06-пакет | 10 | 5 | 5 | 5 | 4 |
| 07 07-транзакция | 10 | 13 | 11 | 13 | 3 |
| 08 08-градиент | 10 | 8 | 4 | 8 | 4 |
| 09 09-эксплойт | 10 | 6 | 5 | 5 | 8 |
| 10 10-битый-бит | 10 | 5 | 3 | 4 | 5 |
| 11 11-демосцена | 40 | 75 | 78 | 21 | 8 |
| **Итого** | **140** | **142** | **136** | **82** | **54** |

Примечание: `ruEdits` / `enEdits` — число исправленных позиций (полей/значений) по отчётам вычитчиков; пересборка `данные/карточки.json` не считается. Полные детали по каждому замечанию — в `content/vyichitka.json`.

## Исправления по томам

### Том 01 · 01-обратная-совместимость

- **pc-altair-8800** (RU+EN; who; artifacts[0].rows (Цена/Price, Год/Year); blocks[0].content): Цена набора указана $397 (смешение со старой/ошибочной цифрой), хотя в цитируемых источниках набор стоит $439; год 1975 не уточнён (журнал Popular Electronics вышел 19 декабря 1974); в блоке не хватало данных о продажах. → Набор — $439 (RU+EN, в поле и таблице); год уточнён: «Январь 1975 (номер Popular Electronics вышел 19 декабря 1974)» / «1975 (анонс — 19 декабря 1974)»; в блок добавлено «Всего было продано около 25 000 машин.» / «About 25,000 units were sold in total.» _Основание: Wikipedia «Altair 8800» (URL из sources[1]): Introductory price Kit $439, Assembled $621; Released December 19, 1974; Units sold 25,000; ru.wikipedia «Altair 8800» ($439/$621); Computing History (computinghistory.org.uk/det/572)._
- **pc-apple-ii** (RU+EN; links (Связано с)): Ссылка «дискета 5,25″» разрывалась сборщиком на «дискета 5» и «25″» (запятая как десятичный разделитель), в EN из-за этого присутствовал лишний пункт «25″» — нарушение паритета связей. → RU: «дискета 5¼″» (без запятой); EN: удалён лишний пункт «25″», осталось «5.25″ floppy disk». Стало 3 связи в обоих языках. _Основание: Фактическая ошибка сборки карточек и дублирующий элемент в данных/карточки.json и данные/en.json (сверка RU↔EN)._
- **pc-commodore-64** (RU+EN; what; who; статус в карточки-образцы.md (Связано с — см. выше)): «Самый продаваемый однокорпусный компьютер» / «single-case computer» — неточный перевод: речь о самой продаваемой модели компьютера; дата указана без месяца; статус в MD («около 12,5 млн») расходился с оценкой в таблице «12,5–17 млн». → RU: «Самый продаваемый компьютер одной модели в истории», «Август 1982, Commodore, цена $595», статус «Оценка: тираж около 12,5–17 млн.»; EN: «The best-selling single computer model in history», «August 1982, Commodore, price $595». _Основание: Wikipedia «Commodore 64» (URL из sources[0]): August 1982, introductory price US$595, units sold 12.5–17 million; Guinness World Records (best-selling single computer model, 12.5–17 million estimates)._
- **pc-compaq-portable** (RU+EN; hook (Интересный факт)): Утверждение «именно это доказало, что клонировать IBM законно» — юридически избыточно и не подтверждено цитируемыми источниками. → RU: «…и это показало, что совместимый клон можно создать, не копируя код IBM»; EN: «…and this showed that a compatible clone could be built without copying IBM's code». _Основание: Формулировка в блоке профиля той же карточки («можно проектировать легально, не копируя код BIOS») и Wikipedia «Compaq Portable» (clean-room reverse engineering BIOS); факт снижен до подтверждаемого без юридического утверждения._

### Том 02 · 02-диспетчер

- **os-cp-m** (RU+EN; artifacts[0].rows (Наследие/Legacy)): CP/M названа «прототипом MS-DOS» / «prototype of MS-DOS» — MS-DOS не является прототипом CP/M; правильнее идейный образец (MS-DOS унаследовал API/структуру CP/M через 86-DOS). → RU: «идейный образец MS-DOS»; EN: «conceptual model for MS-DOS». _Основание: Wikipedia «CP/M» (URL из sources[1]); Wikipedia «86-DOS»/«MS-DOS» (CP/M-совместимая модель команд и API)._
- **os-menuetos** (RU+EN; links (Связано с)): Ссылка «дискета 1,44 МБ» разрывалась сборщиком на «дискета 1» и «44 МБ», в EN присутствовал лишний пункт «44 MB» — нарушение паритета связей. → RU: «дискета 1440 КБ» (без запятой); EN: удалён лишний пункт «44 MB», осталось «1.44 MB floppy disk». Стало 3 связи в обоих языках. _Основание: Фактическая ошибка сборки карточек (разделитель-запятая) и сверка RU↔EN данных; 1,44 МБ = 1440 КБ._

### Том 03 · 03-парадигма

- **pl-plankalkyul** (RU+EN; who (md); blocks[0].content; artifacts[0].rows[1].value): Не указана первая публикация языка в 1948 году: в RU-версии и EN-версии говорилось только о полной публикации 1972 года. → Добавлено «первая публикация — 1948, полная — 1972» (RU) и «first published in 1948 and fully in 1972» (EN) в поле «Когда и кто», блок и строку таблицы «Даты»; блок уточнён: впервые опубликован в 1948, полная публикация — в 1972-м. _Основание: Wikipedia «Plankalkül»: First appeared 1948 (concept first published); republished with commentary in 1972 (источник карточки)._
- **pl-algol-60** (RU+EN; hook): BNF ошибочно назван «языком, который описал сам себя математически» / «a language that described itself mathematically»: BNF — формальная метанотация грамматики, которой описан синтаксис ALGOL 60. → Переформулировано: «Он подарил миру BNF — формальную запись грамматики, которой язык впервые описал собственный синтаксис» / «It gave the world BNF — a formal notation for grammar — which the language used to describe its own syntax». _Основание: Отчёт ALGOL 60 (CACM, 1960): синтаксис языка задан металингвистическими формулами (BNF); источник карточки._
- **pl-apl** (RU+EN; artifacts[0].rows[5].label): J, K и BQN названы «Современники» / «Contemporaries», хотя это более поздние языки-наследники нотации APL (J — 1990, K — 1993, BQN — 2020). → Метка строки изменена на «Наследники» (RU) и «Successors» (EN). _Основание: Хронология APL-семейства: J (1990), K (1993), BQN (2020); они развивают идеи APL, а не современны ему._
- **pl-simula-67** (RU+EN; artifacts[0].rows[5].value): В строке «Влияние» указана сама Simula («Smalltalk, C++, Simula») — самовлияние языка на себя. → Значение заменено на «Smalltalk, C++, BETA» (RU и EN). _Основание: Википедия «Симула»: язык повлиял на BETA, CLU, Eiffel, Emerald, Pascal, Smalltalk, C++._
- **pl-intercal** (RU+EN; blocks[0].content): Грамматическая ошибка: «появился в C-INTERCAL 1990-х» (RU) и «appeared in C-INTERCAL of the 1990s» (EN). → Исправлено на «появился в C-INTERCAL в 1990-х» и «appeared in C-INTERCAL in the 1990s». _Основание: Нормы русского и английского языка; факт появления COME FROM в C-INTERCAL (1990) подтверждён спецификацией INTERCAL и esolangs.org._

### Том 04 · 04-тизер

- **gm-pong** (RU+EN; hook (md); blocks[0].content): Неверно указана причина поломки прототипа: «сломался механизм сдачи» / «the coin-return mechanism had broken»; в источнике — монетный механизм переполнился монетами (четвертаками). → Исправлено: RU «автомат перестал работать: монетный механизм переполнился монетами, а не игра сломалась»; EN «the machine stopped working: the coin mechanism had overflowed with coins, not the game»; синхронно уточнён блок, убрано «якобы»/«was said to». _Основание: Wikipedia «Pong» (раздел Development and history): Alcorn discovered that the problem was due to the coin mechanism overflowing with quarters; источник карточки._
- **gm-pong** (EN; artifacts[0].rows[4].value): Неестественная конструкция «the bar Andy Capp's Tavern». → Заменено на «Andy Capp's Tavern bar». _Основание: Стилистическая правка EN; факт тот же (бар Andy Capp's Tavern)._
- **gm-e-t** (RU; Статус (карточки-образцы.md → status в карточки.json)): Статус «Цифры — консенсус исследователей, документов Atari нет» не был формально отмечен как оценка: build-cards.mjs ставил verified, хотя цифры тиража и продаж — оценки без документов Atari. → Статус изменён на «Оценка: цифры — консенсус исследователей, документов Atari нет.»; после пересборки status=estimate. _Основание: Правило честного статуса (verified/estimate/disputed); ru.wikipedia и Wikipedia указывают 1–1,5 млн проданных из 5 млн тиража как оценки исследователей._
- **gm-e-t** (RU+EN; blocks[0].content): Двусмысленность «Игра вышла к фильму Спилберга за пять недель» / «Released to tie in with Spielberg's film in five weeks»: можно понять, что игра вышла за пять недель до фильма, а речь о пяти неделях разработки. → RU: «Сделанная за пять недель игра к фильму Спилберга не оправдала ожиданий…»; EN: «Made in five weeks to tie in with Spielberg's film, the game fell short of expectations…». _Основание: Факт: разработка заняла около 5 недель, релиз — декабрь 1982; Wikipedia «Atari video game burial» и «E.T. the Extra-Terrestrial»._
- **gm-super-mario-bros** (EN; blocks[0].content): Грамматическая ошибка: «works as hidden tutorial» (пропущен неопределённый артикль). → Исправлено на «works as a hidden tutorial». _Основание: Нормы английского языка._
- **gm-minecraft** (RU+EN; artifacts[0].rows[6].value): Устаревший тираж: «более 300 млн копий (2023)» / «over 300 million copies (2023)»; по источнику и официальным данным Microsoft продано более 425 млн копий (сентябрь 2026). → Обновлено: «более 425 млн копий (2026)» / «over 425 million copies (2026)». _Основание: Wikipedia «Minecraft»: having sold over 425 million copies worldwide; Xbox CEO Asha Sharma на Minecraft Live 26.09.2026 (425 млн+), ранее 300 млн в октябре 2023._
- **gm-no-man-s-sky** (RU+EN; hook (md); blocks[0].content; artifacts[0].rows[4].value): Неточность: обновление NEXT (2018) описано как добавившее «строительство», хотя строительство баз появилось раньше (Foundation, 2016), а NEXT добавил полноценный мультиплеер и расширенное строительство баз. → Уточнено в RU и EN: «полноценную совместную игру и расширило строительство баз» / «full multiplayer and expanded base building»; строка таблицы — «2018: мультиплеер и расширенное строительство баз» / «2018: multiplayer and expanded base building». _Основание: Официальная страница No Man's Sky «Next Update»: Update 1.5 NEXT introduces a full multiplayer experience, near-unlimited base building; TechRadar и PlayStation.Blog: new multiplayer functionality, improved base building._
- **gm-no-man-s-sky** (EN; why): Неестественная конструкция «The best-known example that a failed launch can be fixed». → Исправлено на «The best-known example of a failed launch being fixed». _Основание: Стилистическая правка EN; смысл и факты сохранены._

### Том 05 · 05-трилемма

- **cn-magnavox-odyssey** (RU+EN; who): Указан только год «1972», хотя источник подтверждает месяц запуска — сентябрь 1972. → RU: «Сентябрь 1972, Magnavox, Ральф Бер.»; EN: «September 1972, Magnavox, Ralph Baer.» _Основание: Wikipedia «Magnavox Odyssey» и обзоры: запуск в сентябре 1972, цена $99.95, тираж около 350 тыс._
- **cn-playstation** (RU; Статус (md)): В карточки-образцы.md статус «Цифры комиссии — по вторичным источникам.» не соответствует данным (status=verified) и не относится к содержанию статьи. → «Проверено.» _Основание: данные/карточки.json имеет status=verified; факты статьи (даты, цены, продажи 102,49 млн) подтверждены SIE и Wikipedia._
- **cn-playstation-2** (RU+EN; hook): «самый дешёвый DVD-проигрыватель на рынке» — более сильное утверждение, чем подтверждает источник (Wikipedia: priced comparably to standalone DVD players); блок статьи говорит «один из самых доступных». → RU: «один из самых доступных DVD-проигрывателей на рынке»; EN: «one of the most affordable DVD players on the market». _Основание: Wikipedia «PlayStation 2», раздел Reception/Legacy; согласование с профильным блоком._
- **cn-playstation-2** (RU+EN; block.content, artifact.rows[7].value (Продажи)): Привязка «160 млн (Sony, 2012)» некорректна: Sony прекратила публиковать продажи в 2012 году на уровне ~155 млн; 160 млн подтверждено Sony в 2024 году (Jim Ryan, февраль 2024; сайт 30-летия PlayStation, ноябрь 2024). «более 160 млн» заменено на точное 160 млн. → RU: «160 млн (Sony, 2024)», в блоке «обеспечили 160 млн проданных консолей»; EN: «160 million (Sony, 2024)», «delivered 160 million consoles sold». _Основание: Wikipedia «PlayStation 2» (Sales/History: 160 million; подтверждение 2024 года)._
- **cn-xbox-360** (RU+EN; artifact.caption): Подпись обещает «онлайн», но в таблице нет строки об Xbox Live/онлайн-сервисе. → RU: «Паспорт консоли: даты, железо, цены и брак.»; EN: «Console fact sheet: dates, hardware, prices and failures.» _Основание: Фактический состав строк таблицы._
- **cn-xbox-360** (RU; Статус (md)): «Оценки аналитиков, не данные Microsoft.» — статус не оформлен каноническим значением «Оценка», хотя в данных status=estimate. → «Оценка (данные аналитиков, не Microsoft).» _Основание: Требование статусов и status=estimate в данных._
- **cn-wii** (RU+EN; hook, artifact.caption): Количественная оценка «в десять раз слабее» подана как факт без маркера оценки; подпись таблицы упоминает «цену», но строки цены в таблице нет; EN-фраза о семьях была грамматически шероховатой. → RU hook: «По оценкам, она была примерно в десять раз слабее…»; EN hook: «By most estimates, it was roughly ten times weaker… because it was bought by families that had not been interested in games before»; RU caption: «…дата, железо, управление и продажи.»; EN caption: «…date, hardware, controls and sales.» _Основание: Состав строк таблицы (цены нет); оценка производительности не измерялась; Nintendo IR подтверждает только продажи._

### Том 06 · 06-пакет

- **net-arpanet-imp** (RU+EN; artifact.caption): Подпись «платформа, даты, функции и первые адреса» обещает «первые адреса», которых в таблице нет. → RU: «Паспорт узла: платформа, даты, функции и узлы.»; EN: «Node fact sheet: platform, dates, functions and nodes.» _Основание: Фактический состав строк таблицы._
- **net-http-1-1** (RU+EN; who): «1997, RFC 2068/2616» объединяет RFC 2068 (январь 1997) и RFC 2616 (июнь 1999), создавая впечатление, что RFC 2616 вышел в 1997. → RU: «1997 (RFC 2068; RFC 2616 — 1999), рабочая группа IETF.»; EN: «1997 (RFC 2068; RFC 2616 — 1999), IETF working group.» _Основание: RFC 2068 (Jan 1997), RFC 2616 (Jun 1999), таблица карточки уже различает эти даты._
- **net-http-1-1** (RU+EN; artifact.rows[5].value (Конвейер/Pipelining)): «pipelining без гарантии порядка ответов» — фактическая ошибка: RFC 9112 §9.3.2 требует отправлять ответы в том же порядке, в каком получены запросы (именно это создаёт HOL-блокировку). → RU: «pipelining с ответами в порядке запросов (приводит к HOL-блокировке)»; EN: «pipelining with responses in request order (causes HOL blocking)». _Основание: RFC 9112 §9.3.2: «MUST send the corresponding responses in the same order that the requests were received»._
- **net-http-1-1** (RU+EN; artifact.caption): Подпись «версии, соединения и заголовки» упоминает «заголовки», которых в таблице нет. → RU: «Паспорт протокола: версии, соединения и преемники.»; EN: «Protocol fact sheet: versions, connections and successors.» _Основание: Фактический состав строк таблицы (есть строка «Преемники»)._
- **net-bgp** (RU+EN; who): «1989, стандарт RFC 4271 (BGP-4 — 1994)» неточно соотносит RFC 4271 с 1994 годом (RFC 4271 — 2006; BGP-4 впервые в RFC 1654 в 1994; первая версия BGP — RFC 1105, 1989). → RU: «1989, RFC 1105; BGP-4 — 1994, действующий стандарт RFC 4271 (2006).»; EN: «1989, RFC 1105; BGP-4 — 1994, current standard RFC 4271 (2006).» _Основание: RFC 1105 (1989), RFC 1654 (1994), RFC 4271 (2006); таблица карточки уже приводит это разграничение._

### Том 07 · 07-транзакция

- **db-ims** (RU+EN; hook (карточки-образцы.md, en.json)): Преувеличение «работало быстрее любых таблиц» / «faster than any table model» не подтверждено источником и является оценкой без измерения. → Заменено на «доступ по заранее известному пути был очень быстрым» / «access along a known path was very fast». _Основание: Wikipedia «Information Management System» и документация IBM: иерархическая навигация быстра при известном пути; сравнение с «любыми таблицами» не измеряется._
- **db-ims** (RU+EN; artifacts[0].rows[5].value (Транзакции / Transactions)): Сокращение «TM/IMS» нестандартно для IBM IMS. → «OLTP под управлением IMS TM» / «OLTP managed by IMS TM». _Основание: Терминология IBM IMS: IMS TM (Transaction Manager) и IMS DB (Database Manager)._
- **db-system-r** (RU+EN; artifacts[0].rows[1].label (Руководители / Leads)): Подпись «Руководители» приписывает руководство проектом Джиму Грею, Рэю Бойсу и Дону Чемберлину, которые были ключевыми участниками проекта и авторами SQL, а не руководителями. → Подпись заменена на «Ключевые участники» / «Key contributors». _Основание: Chamberlin et al., «A History and Evaluation of System R» (ACM TODS, 1981): перечень участников коллективного проекта._
- **db-oracle-v2** (RU+EN; hook (md, en.json); blocks[0].content): Утверждение «версии 1 никогда не существовала» неточно: Oracle V1 (1978) была разработана, но официально не выпускалась. → В hook и блоке: «версию 1 не выпускали» / «V1 was never released». _Основание: Опубликованные истории релизов Oracle: V1 (1978) не выпущена официально; первой коммерческой версией стала Oracle V2 (июнь 1979)._
- **db-oracle-v2** (RU+EN; artifacts[0].rows[0].value (Компания / Company)): Упрощение «Relational Software (основана 1977)»: в 1977 году компания основана как Software Development Laboratories, имя Relational Software появилось в 1979 году. → «Software Development Laboratories (1977), с 1979 Relational Software, позже Oracle» / «Software Development Laboratories (1977), renamed Relational Software in 1979, later Oracle». _Основание: Хронология Oracle Corporation: SDL (1977) → Relational Software (1979) → Oracle Corporation (1982)._
- **db-mysql** (RU+EN; blocks[0].content): Неграмотная форма «с 5.5 года»; в EN «since 5.5» без слова version. → «с версии 5.5» / «since version 5.5». _Основание: MySQL 5.5 (2010) — версия, в которой InnoDB стала движком по умолчанию; правка формулировки._
- **db-bigtable** (RU; artifacts[0].rows[3].label (Резервирование)): Подпись «Резервирование» не соответствует значению «GFS / Colossus» и англоязычному варианту «Storage». → Подпись заменена на «Хранение». _Основание: Статья Bigtable (OSDI 2006): данные хранятся на GFS, позже Colossus; в en.json уже «Storage»._
- **db-dynamo** (RU+EN; who (md, en.json)): Повтор «2007, Amazon; статья — 2007» / «2007, Amazon; paper — 2007» не добавляет информации. → «2007, Amazon; статья — SOSP 2007» / «2007, Amazon; paper — SOSP 2007». _Основание: DeCandia et al., «Dynamo: Amazon's Highly Available Key-value Store», SOSP 2007._
- **db-dynamo** (RU+EN; artifacts[0].rows[6].value (Потребитель / Used by)): «Amazon Web Services» неточно: оригинальная Dynamo (2007) использовалась ключевыми сервисами платформы Amazon.com; управляемый сервис AWS — DynamoDB, который уже указан в строке «Влияние». → «Amazon.com (ключевые сервисы)» / «Amazon.com (core services)». _Основание: Аннотация статьи SOSP 2007: «some of Amazon's core services use»; DynamoDB — отдельный сервис AWS, вдохновлённый Dynamo._
- **db-spanner** (RU+EN; why (md, en.json)): «Каждая запись обходится в сотни миллисекунд задержки» — преувеличение; в статье OSDI 2012 средняя задержка фиксации составляет десятки миллисекунд, а commit wait — единицы миллисекунд. → «каждая запись платит задержкой в десятки миллисекунд — прежде всего ожиданием доверительного интервала TrueTime» / EN-аналог. _Основание: Corbett et al., Spanner (OSDI 2012), табл. 4: средняя задержка фиксации ~17–35 мс при 1–100 участниках; TrueTime commit wait — единицы миллисекунд._
- **db-relyacionnaya** (RU+EN; hook (md, en.json)): «Реализовывали двадцать лет» / «took twenty years to implement» — историческое преувеличение: System R появилась в 1974–1979, Oracle V2 — в 1979. → «...который потом реализовывали в СУБД следующее десятилетие» / «...that DBMS work implemented over the next decade». _Основание: Codd (1970) → System R (1974–1979) → Oracle V2 (1979); коммерческие реляционные СУБД появились в течение следующего десятилетия._
- **db-sql-92** (RU+EN; artifacts[0].rows[3].value (Следующие редакции / Later editions)): В перечне редакций пропущены SQL:2006 и SQL:2008. → Добавлены SQL:2006 и SQL:2008 в RU и EN. _Основание: Перечень редакций ISO/IEC 9075: SQL-92, SQL:1999, SQL:2003, SQL:2006, SQL:2008, SQL:2011, SQL:2016, SQL:2023._
- **db-sql-92** (RU; artifacts[0].rows[5].value (Переносимость)): Слипание слов: «дляvendor-расширений». → «для vendor-расширений». _Основание: Опечатка; в en.json корректно «vendor extensions»._

### Том 08 · 08-градиент

- **ai-lenet-5** (RU; artifacts[0].rows[0].value (Авторы)): Неверная русская передача имени Yoshua Bengio — «Ян Бенджио». → «Йошуа Бенжио»; в EN уже «Yoshua Bengio». _Основание: Русская Википедия, статья «Бенжио, Йошуа»; англоязычный источник — Yoshua Bengio._
- **ai-alexnet** (RU+EN; hook (md, en.json)): Категоричное «прорыв дала не архитектура, а две видеокарты» спорно: вклад внесли архитектура, ReLU, dropout и аугментация данных, а GPU дал ускорение (по статье — 10–60× относительно CPU). → «Прорыв во многом дали две видеокарты: обучение на GPU ускорило процесс в десятки раз» / EN-аналог. _Основание: Krizhevsky, Sutskever, Hinton (NeurIPS 2012); собственный блок карточки перечисляет архитектуру и инженерные решения._
- **ai-alphago** (RU+EN; artifacts[0].rows[2].value (Матч / Match)): Запись «Ли Седоль — AlphaGo, март 2016, 4:1» читается двусмысленно (будто 4:1 в пользу Ли Седоля). → «AlphaGo — Ли Седоль, март 2016, 4:1» / «AlphaGo — Lee Sedol, March 2016, 4:1» (порядок сторон по счёту). _Основание: Матч марта 2016 года завершился победой AlphaGo со счётом 4:1._
- **ai-alphago** (RU; artifacts[0].rows[4].value (Методы)): RU «политика и оценка позиции» не полностью совпадает с EN «policy and value networks». → «MCTS, сети политики и оценки позиции, обучение с подкреплением». _Основание: Silver et al., Nature 2016: policy network и value network._
- **ai-word2vec** (RU; who (md); artifacts[0].rows[1].value (Авторы)): Имя Tomáš Mikolov передано как «Томас Миколов». → «Томаш Миколов» в обоих местах; EN Tomas Mikolov оставлен. _Основание: Чешское имя Tomáš; русскоязычные источники (Википедия, N+1, Системный Блокъ) — «Томаш Миколов»._
- **ai-obratnoe-rasprostranenie** (RU+EN; hook (md, en.json); blocks[0].content): Требование «гладких функций» / «smooth functions» неточно: обратное распространение требует дифференцируемости (допустимы активации с производной почти всюду, например ReLU). → «дифференцируемых функциях» в hook и блоке; EN «differentiable functions». _Основание: Wikipedia «Backpropagation»; артефакт карточки уже формулирует «дифференцируемых активаций»._
- **ai-obratnoe-rasprostranenie** (RU; artifacts[0].rows[3].value (Ранние работы)): Фамилия Linnainmaa передана с ошибкой: «Лииннаинмаа». → «Линнайнмаа (1970), Вербос (1974)»; EN уже «Linnainmaa (1970), Werbos (1974)». _Основание: Русскоязычные источники (N+1 и др.) — «Сеппо Линнайнмаа»._
- **ai-mycin-1972** (RU+EN; hook, why (md, en.json); blocks[0].content): Фактическое противоречие: hook и why утверждают, что врачи не доверяли выводу, который нельзя было объяснить, тогда как MYCIN обладала механизмом объяснения (why/how) и славилась им; это же противоречит блоку карточки. → Hook, why и блок переписаны: MYCIN ставила диагнозы на уровне врачей и объясняла цепочку вывода; невнедрение объясняется неясной юридической ответственностью, трудоёмким ручным вводом, отсутствием интеграции с больничными системами и работой на общем исследовательском мейнфрейме. EN синхронно. _Основание: Wikipedia «Mycin»; AI Wiki «MYCIN» (раздел Why it was never used clinically); Buchanan & Shortliffe, Rule-Based Expert Systems (1984)._

### Том 09 · 09-эксплойт

- **sec-cherv-morrisa-1988** (RU+EN; who; artifacts[0].rows[4].value; en.who; en.artifacts[0].rows[4].value): Дата создания CERT/CC указана как декабрь 1988 года; по источникам CERT/CC создан в ноябре 1988 года (в декабре вышел первый бюллетень CERT). → RU/EN: «декабрь 1988» → «ноябрь 1988»; в who добавлен месяц — «CERT/CC основан в ноябре 1988» / «founded in November 1988». _Основание: Wikipedia CERT Coordination Center (created in November 1988 at DARPA's direction in response to the Morris worm); TechTarget; перекрёстная проверка._
- **sec-tls-1-0** (RU+EN; hook; en.hook): RFC 8996 «Deprecating TLS 1.0 and TLS 1.1» не «запрещает» (prohibits), а официально объявляет устаревшими (deprecated); формулировка расходилась с полем who и блоком статьи. → RU: «официально запретил использовать TLS 1.0 и 1.1» → «официально признал устаревшими TLS 1.0 и 1.1»; EN: «officially prohibited the use of TLS 1.0 and 1.1» → «officially deprecated TLS 1.0 and 1.1». _Основание: RFC 8996 (March 2021), заголовок и текст документа._
- **sec-heartbleed-2014** (RU+EN; who; en.who): Формулировка «Обнаружена в 2014 (OpenSSL)» неоднозначна (будто OpenSSL обнаружила уязвимость) и не содержит точной даты раскрытия, хотя в артефакте она есть. → RU: «Раскрыта 7 апреля 2014 года; уязвима библиотека OpenSSL 1.0.1–1.0.1f, затронула значительную часть интернета.» EN: «Disclosed on 7 April 2014; the vulnerable library was OpenSSL 1.0.1–1.0.1f, and it affected a significant part of the internet.» _Основание: NVD CVE-2014-0160; heartbleed.com; артефакт статьи (7 апреля 2014, OpenSSL 1.0.1–1.0.1f)._
- **sec-wannacry-2017** (RU; Статус (карточки-образцы.md)): Статус в md начинался со слова «Проверено», хотя в данных статус estimate, а масштаб является оценкой. → «Проверено (масштаб ущерба — оценка).» → «Оценка (масштаб ущерба).» _Основание: Критерий честного отражения статуса; build-cards.mjs парсит статус estimate._
- **sec-bug-bounty** (RU+EN; artifacts[0].rows[2].value; en.artifacts[0].rows[2].value): В русском значении оставалась англоязычная вставка «рекомендации по disclosed vulnerabilities». → RU: «рекомендации по раскрытию уязвимостей»; EN: «guidelines on vulnerability disclosure». _Основание: NIST SP 800-216 (Final, May 2023)._

### Том 10 · 10-битый-бит

- **stor-lto-9** (RU+EN; who; artifacts[0].rows[5].value; en.who; en.artifacts[0].rows[5].value): Анонс LTO-10 40 ТБ отнесён к 2026 году; по источнику спецификация 40 ТБ анонсирована 15 ноября 2025 года, выпуск ожидался в Q1 2026 (январь 2026). → RU: «анонс 40 ТБ в ноябре 2025 года, выпуск в 2026 году»; строка таблицы — «анонс ноябрь 2025, выпуск 2026: 40 ТБ native / 100 ТБ compressed». EN: «announced in November 2025, shipping in 2026»; «announced November 2025, shipping 2026: 40 TB native / 100 TB compressed». _Основание: StorageReview, 15.11.2025 («The 40 TB LTO-10 cartridge is expected to be available in the first quarter of 2026»); Wikipedia Linear Tape-Open (Fujifilm LTO-10 40 TB — January 2026)._
- **stor-3-5** (RU+EN; who; en.who): Формат HD 1,44 МБ появился в 1987 году, поэтому «массовое распространение в 1980–1990-е годы» неточно для ёмкости 1,44 МБ. → RU: «ёмкость 1,44 МБ (HD) стала массовой с конца 1980-х и в 1990-е годы». EN: «the 1.44 MB (HD) capacity became widespread from the late 1980s through the 1990s». _Основание: ECMA-147; история форматов 3,5″ (HD 1,44 МБ с 1987 года)._
- **stor-cd-r** (RU; Статус (карточки-образцы.md)): Статус «Срок службы — оценка.» не начинался со стандартного значения «Оценка». → «Оценка (срок службы).» _Основание: Критерий формата статуса; build-cards.mjs парсит estimate._
- **stor-m-disc** (RU; Статус (карточки-образцы.md)): Статус «Срок службы — оценка производителя.» не начинался со стандартного значения «Оценка». → «Оценка (срок службы по данным производителя).» _Основание: Критерий формата статуса; build-cards.mjs парсит estimate._

### Том 11 · 11-демосцена

- **demo-state-of-the-art** (RU+EN; what/who/hook/block/artifact rows): Указаны 7,16 МГц и 512 КБ как фактическое железо демо; город The Party не указан; блок повторял поля; не было композитора и подробностей технологии → Уточнено: Amiga 500 (PAL, 7,09 МГц), 1 МБ ОЗУ (512 КБ + 512 КБ расширения), The Party 1992 в Орсе (Aars), одна дискета 880 КБ; добавлена музыка Travolta (Noisetracker/Protracker); блок переписан техническими фактами (векторизация кадров, взлом чипсета, расширение памяти) _Основание: https://en.wikipedia.org/wiki/Spaceballs_(demogroup); https://www.pouet.net/prod.php?which=99; https://janeway.exotica.org.uk/release.php?id=180; https://whdload.de/demos/Spaceballs_StateOfTheArt.html_
- **demo-second-reality** (RU+EN; who/hook/block/artifact row): Не указаны исходное название Unreal ][ – The 2nd Reality, месяц открытия исходников (август 2013) и реальные требования (80486/80386, Sound Blaster Pro/Gravis Ultrasound); блок частично дублировал поля → Добавлены исходное название, август 2013 года, требования и эффекты (3D, масштабирование, искажение, муар); блок дополнен _Основание: https://en.wikipedia.org/wiki/Second_Reality; https://demozoo.org/productions/108/_
- **demo-fr-08-the-product** (EN; who; artifact Premiere row): Город The Party 2000 указан как Arhus (Århus), тогда как пати проходила в Aars (дат. Aars; RU «Орс» верно) → Arhus → Aars в who и строке Premiere _Основание: https://demozoo.org/parties/99; https://www.demoparty.net/the-party/the-party-2000_
- **demo-fr-08-the-product** (RU+EN; block): Блок дословно повторял what/hook/why и не добавлял данных → Блок переписан: 11 минут, процедурные сцены, MIDI-синтезатор V2 (секвенсор Logic Audio), модифицированный UPX _Основание: https://en.wikipedia.org/wiki/Farbrausch_
- **demo-kkrieger** (RU+EN; hook; artifact Size; why; blocks): Размер файла указан как ровно 98 304 байта, хотя источник (Wikipedia «.kkrieger») даёт 97 280 байт; в why упомянута «дикая» компо, хотя игра соревновалась в 96k game; блоки дублировали поля → Размер исправлен на 97 280 байт (95 КиБ), лимит компо 96 КБ; убрана ошибочная ссылка на wild compo; блоки дополнены (хранение текстур историей создания, сетки из базовых тел, загрузка, оценка 200–300 МБ, .werkkzeug3, V2/MIDI, открытие исходников в 2012 под BSD 2-clause/public domain) _Основание: https://en.wikipedia.org/wiki/.kkrieger; https://archive.scene.org/pub/parties/2004/breakpoint04/demo/_
- **demo-future-crew** (RU+EN; what/who/hook/block/artifact rows): Не хватало ключевых фактов (Scream Tracker, происхождение с C64 и переход на PC в 1988, другие участники и компании); блок повторял поля → Добавлены Scream Tracker (и Scream Tracker 3, 1994), C64-происхождение и PC с 1988, участники Abyss, Gore, Psi, Purple, Skaven, Trug, Wildfire; компании Remedy, Futuremark, Bugbear, Bitboys; блок дополнен _Основание: https://en.wikipedia.org/wiki/Future_Crew; https://en.wikipedia.org/wiki/Demoscene_
- **demo-farbrausch** (RU+EN; hook/block/artifact Tools row): Название инструмента указано без точки (.werkkzeug), атрибуция открытия исходников только .werkkzeug3; блок дублировал поля → Уточнены .werkkzeug и .werkkzeug3, открытие исходников демо-инструментов на GitHub в 2012; блок дополнен фактами о fr-08 (V2, UPX), премии Scene.org Award за режиссуру fr-041: debris (2007) _Основание: https://en.wikipedia.org/wiki/Farbrausch; https://en.wikipedia.org/wiki/.kkrieger_
- **demo-assembly** (RU+EN; what/who/block/artifact Location row): Первая Assembly прошла не в Хельсинки, а в Кауниайнене (24–26 июля 1992); блок дублировал поля; не хватало фактов масштаба и организаторов → Указаны первая Assembly 24–26 июля 1992 в Кауниайнене, переход в Хельсинки с 2014, Helsinki Halli (1999: 5000+ участников, 3500 компьютеров), Messukeskus, организаторы Pekka Aakko и Jussi Laakkonen; добавлены премьеры Unreal (1992) и Second Reality (1993) _Основание: https://en.wikipedia.org/wiki/Assembly_(demoparty); https://www.assembly.org/_
- **demo-revision** (RU+EN; what/who/block/artifact Award row): Неверный год начала вручения Meteoriks: указано «с 2014», тогда как первая церемония The Meteoriks прошла на Revision 3 апреля 2015 года (за работы 2014 года); блок дублировал поля → 2014 → 2015 во всех полях; добавлены Пасха, ~800 участников, сателлитные площадки с 2022 и факт первой церемонии 03.04.2015 _Основание: https://2015.meteoriks.org/; https://en.wikipedia.org/wiki/Revision_(demoparty)_
- **demo-commodore-64** (RU+EN; what/who/block/artifact Processor row): Неполные данные о машине (нет ОЗУ, объёма продаж, цены, частоты); блок был общим → Добавлены январь 1982, Commodore International, 64 КБ ОЗУ, цена $595, 12,5–17 млн продаж, 0,985/1,023 МГц (PAL/NTSC), особенности VIC-II и SID (3 голоса, ADSR) _Основание: https://en.wikipedia.org/wiki/Commodore_64; https://www.c64-wiki.com/wiki/Commodore_64_
- **demo-amiga-500** (RU+EN; what/who/hook/block): Общие формулировки без дат, цены, ОЗУ и характеристик OCS; «чипсетами OCS» — множественное число → Уточнено: 512 КБ ОЗУ (до 1 МБ), чипсет OCS, апрель 1987 (Европа) и октябрь 1987 (США/Великобритания), $699/£499, 4096 цветов палитры и 4-канальный 8-битный звук Paula, самая продаваемая модель Commodore _Основание: https://en.wikipedia.org/wiki/Amiga_500; https://en.wikipedia.org/wiki/Amiga_
- **demo-amiga-1200** (RU+EN; what/who/block/artifact Processor row): Процессор назван 68020 без уточнения 68EC020; отсутствуют дата запуска, цена, ОЗУ и характеристики AGA → Добавлены 21 октября 1992, £399/$599, 2 МБ ОЗУ, Motorola 68EC020; блок дополнен палитрой 24 бит (16,7 млн оттенков, до 256 цветов) и основой для Amiga CD32 (1993) _Основание: https://en.wikipedia.org/wiki/Amiga_1200; https://en.wikipedia.org/wiki/Amiga_
- **demo-atari-st** (RU+EN; what/who/hook/block/artifact Feature row): «Графика и звук, ориентированные на музыкантов» — неточно: музыкантов привлекли встроенные MIDI-порты; hook дублировал MIDI-факт → Исправлено на «популярен у музыкантов благодаря встроенным MIDI-портам»; hook раскрывает аббревиатуру ST (Sixteen/Thirty-two); блок дополнен монохромным монитором высокого разрешения и секвенсорами/нотной печатью _Основание: https://en.wikipedia.org/wiki/Atari_ST; https://en.wikipedia.org/wiki/Atari_
- **demo-zx-spectrum** (RU+EN; what/who/block/artifact Processor row): Нет даты выпуска, частоты и объёма продаж; блок был общим → Добавлены 23 апреля 1982, Z80A 3,5 МГц, версии 16 КБ (£125) и 48 КБ (£175), более 5 млн продаж, атрибутная графика 8×8 и однобитный звук _Основание: https://en.wikipedia.org/wiki/ZX_Spectrum; https://en.wikipedia.org/wiki/Sinclair_Research_
- **demo-mos-6502** (RU+EN; links; what/who/hook/block/artifact Used in row): В links дубли и битая ссылка: «Commodore 64, Commodore 64, Commodore»; не хватало даты, частоты и примеров применения → Ссылки исправлены на «Commodore 64, Apple II, Atari 800»; добавлены сентябрь 1975, ~1 МГц, меньше 1/6 цены конкурентов (6800, 8080), применение в Apple II, Atari 2600/800, C64 (6510) и NES (2A03) _Основание: https://en.wikipedia.org/wiki/MOS_Technology_6502; https://en.wikipedia.org/wiki/Commodore_64_
- **demo-motorola-68000** (RU+EN; what/who/hook/block/artifact Used in row): Упрощения: 32-битная архитектура без уточнения 16-битной шины и 24-битной адресации; неполный список платформ → Уточнены 32-битные регистры/команды, 16-битная шина данных, 24-битная адресация (16 МБ), Sega Mega Drive и аркады, частота 7–8 МГц, переносимость кода между платформами _Основание: https://en.wikipedia.org/wiki/Motorola_68000; https://en.wikipedia.org/wiki/Amiga_
- **demo-demoscena** (RU+EN; who/block): Нет ранней даты/групп; блок дублировал поля → Добавлены первые самостоятельные демо 1001 Crew и The Judges (1986); блок дополнен форматами (демо, интро 64K/4K, графика, музыка) и архивами pouët.net/scene.org _Основание: https://en.wikipedia.org/wiki/Demoscene; https://www.pouet.net/_
- **demo-demo** (EN; why): Английская формулировка «and hardware limitations turned into» грамматически некорректна → «Shows that a computer can be used as a stage and that hardware limitations can be turned into an artistic language.» _Основание: https://en.wikipedia.org/wiki/Demoscene_
- **demo-intro** (RU+EN; who/block): Нет происхождения (Apple II, начало 1980-х) и эволюции текстовые экраны → анимированные заставки; блок был общим → Добавлены Apple II и начало 1980-х в who; блок дополнен эволюцией и классами 64K/4K/1K/256b _Основание: https://en.wikipedia.org/wiki/Demoscene; https://www.pouet.net/_
- **demo-64k-intro** (RU+EN; what/hook/block): В определении ошибочно «Демо»/«A demo» вместо «Интро»/«An intro»; разнобой «64k»/«64K»; блок дублировал hook → Определение исправлено на «Интро»/«An intro»; унифицировано «64K intro»; блок дополнен упаковщиками (UPX), процедурной генерацией, синтезаторами V2 и 4klang, эталоном fr-08 _Основание: https://en.wikipedia.org/wiki/Demoscene; https://64k-scene.github.io/_
- **demo-4k-intro** (EN; hook): Неестественная конструкция «In 4 KB they fit not only an image...» → «A 4 KB intro holds not only an image but also synthesised music, because the data is generated by code.» _Основание: https://en.wikipedia.org/wiki/Demoscene; https://www.pouet.net/_

## Непроверенные факты и открытые замечания

### Том 01 · 01-обратная-совместимость

- pc-amiga-1000: цена $1295 — в источниках встречается также $1,285 (часть ревизий Wikipedia) и $1,295 (большинство обзоров); оставлено $1295, факт не менялся.
- pc-commodore-64: тираж 12,5–17 млн — оценочный диапазон (статус estimate сохранён; в MD отражено явно).
- pc-altair-8800: старое значение $397 встречается в части популярных публикаций; исправлено на $439 по цитируемой Wikipedia и ru.wikipedia.
- pc-thinkpad-701c: HDD 340–540 МБ и масса «около 2 кг» — по каталогам/обзорам (2,0 кг с батареей), первичный каталог Computer History Museum не открывался.
- pc-next-cube: цена «от $6500 (1988)» — по Wikipedia (образовательная цена 1988), не перепроверялась по первоисточнику.

### Том 02 · 02-диспетчер

- os-ctss: эпизод 1966 года с выводом файла паролей в приветствии подтверждён вторичными публикациями (Gizmodo, TrustedSec) и цитируемой Wikipedia; первичный отчёт MIT не открывался.
- os-amigaos-1-x: дата версии 1.2 указана как 1986 (в части источников 1987); оставлено по Wikipedia и цитируемому источнику.
- os-sel4: «около 10 тыс. строк кода» — оценка, по разным публикациям ~8,7–10 тыс.; оставлено.
- os-its: даты 1964–1967 — по Wikipedia, первичные документы MIT не открывались.
- os-menuetos: размер KolibriOS «около 1,44 МБ» и год форка 2004 — по официальному сайту/Wikipedia.

### Том 03 · 03-парадигма

- Планкалкюль: утверждение «первый компилятор — 2000» соответствует Wikipedia (Plankalkül-Compiler Свободного университета Берлина, 2000), но в ряде вторичных источников упоминается реализация/диссертация Joachim Hohmann 1975 года; факт не менялся, требуется уточнение по первичным материалам.
- Планкалкюль: состав данных «массивы, записи, списки» не перепроверялся по первичному описанию Цузе и оставлен как в источнике.
- Smalltalk: заголовок в карточки-образцы.md — «Smalltalk-80», тогда как в en.json и реестре — «Smalltalk»; заголовок не менялся по правилу, зафиксировано как расхождение.
- Simula 67: характеристика «Первый объектно-ориентированный язык» — общепринятая, но терминологически обсуждаемая (Алан Кэй и каноническое определение ООП); статус оставлен verified.

### Том 04 · 04-тизер

- Minecraft: «Alpha — 2009» — Wikipedia в инфобоксе указывает первый публичный выпуск 17.05.2009 (public alpha), но в истории разработки фаза Alpha началась 30.06.2010; факт не менялся как неоднозначный.
- E.T.: цифры «около 5 млн картриджей» и «примерно 1,5 млн продаж» — оценки исследователей/прессы, документов Atari нет (статус переведён в estimate).
- World of Warcraft: формулировка «самая успешная MMO в истории жанра» — оценка, оставлена как общепринятая; пик около 12 млн подписчиков в 2010 году подтверждён.
- Pong: детали прототипа в баре Andy Capp's Tavern приведены по Wikipedia; точная дата установки прототипа (август 1972) в карточке не указана.

### Том 05 · 05-трилемма

- Nintendo: выручка 2 313,0 млрд иен (+98,6%), операционная прибыль 360,1 млрд иен и 8 964 сотрудника (сентябрь 2026) сверены с данными брифа; PDF Nintendo IR напрямую не загружался; продажи 26,35 млн Switch 2 и 157,2 млн Switch подтверждены веб-поиском (IR Nintendo / Gematsu / VG Times, ноябрь 2026).
- Magnavox Odyssey: тираж «около 350 тыс. (оценка)» оставлен как оценка (источники называют ~350 000 проданных к 1975 году).
- Wii: «примерно в десять раз слабее» — оценка производительности, не измеренный факт (сформулировано как «По оценкам»).
- PlayStation 2: «один из самых доступных DVD-проигрывателей на старте» — обобщение источника; порегионная ценовая проверка не выполнялась.

### Том 06 · 06-пакет

- червь Морриса: «остановка ARPANET на сутки» в паспорте инцидента прямо не подтверждена перечисленными в карточке источниками (CERT/CC, судебные документы); Wikipedia описывает разобщение Интернета на несколько дней; оставлено без изменения.
- ARPANET IMP: «сентябрь 1969» для первого IMP оставлен без уточнения дня (источники расходятся: доставка 30 августа, подключение в сентябре); первое сообщение — 29 октября 1969, «LO».
- DNS: «сотни anycast-экземпляров» — общая оценка по root-servers.org, поадресно не пересчитывалась.
- HTTP/1.1: лимит «шесть параллельных соединений браузера» — распространённая практика браузеров, а не норма RFC; оставлено как практическое описание.

### Том 07 · 07-транзакция

- db-ims: участие сотрудников North American Aviation в разработке — по вторичным источникам (Wikipedia); первичная документация IBM не загружалась.
- db-oracle-v2: мотив выбора названия V2 («клиенты не купили бы первый продукт неизвестной компании») — распространённая версия, первичным документом Oracle не подтверждена.
- db-mysql: даты веток 9.7 LTS, 8.4 LTS и 26.10 Innovation (20.10.2026) подтверждены выдержками из MySQL Reference Manual и блогов, официальная страница загрузки не открывалась.

### Том 08 · 08-градиент

- ai-perceptron: дата Mark I Perceptron — в источниках встречаются 1958 (демонстрация) и 1960 (официальная презентация); в карточке оставлено 1960.
- ai-alphago: Ли Седоль назван «чемпионом мира по го» — он многократный чемпион мира, но на момент матча 2016 года не действующий обладатель титула; формулировка оставлена как общепринятая.
- ai-gpt-3: объём датасета GPT-3 — около 499 млрд токенов, обучение шло на ~300 млрд токенов; в карточке оставлено «около 300 млрд токенов» как общепринятая характеристика обучения.
- ai-lenet-5: применение LeNet для чтения банковских чеков подтверждается вторичными источниками; первичный отчёт банка не проверялся.

### Том 09 · 09-эксплойт

- CD-R: срок деградации 10–15 лет и заявление «до 100 лет» — оценочные/рыночные утверждения, статус estimate сохранён.
- M-DISC: заявленный срок до 1000 лет — оценка производителя, независимых столетних испытаний нет; статус estimate сохранён.
- WannaCry: масштаб 200–230 тыс. машин в 150 странах — оценочный диапазон, статус estimate сохранён.
- Heartbleed: доля около 17% защищённых веб-серверов — оценка на момент раскрытия.
- LTO-10 40 ТБ: выпуск в 2026 году — анонсированный срок (Q1 2026), на момент правки продажи ещё не были массовыми; формулировка «выпуск в 2026 году» соответствует источнику.
- ST-506: цена около $1500 — по разным публикациям встречается $1500–1700; оставлено «около $1500» согласно заданию.
- IBM 726: ёмкость катушки «около 2,3 млн символов» — по разным справочникам 2–2,9 млн; оставлено значение из источника.
- RSA (1977): алгоритм создан в 1977, статья опубликована в 1978; оставлена общепринятая дата 1977.

### Том 10 · 10-битый-бит

- CD-R: 10–15 лет реальной деградации — обобщённая оценка, статус estimate сохранён.
- M-DISC: банкротство Millenniata в 2016 году и производство лицензиатами Verbatim / Ritek — подтверждается Википедией и публикациями, но первоисточник не загружался.
- ST-506: 5 МБ после форматирования / 6 МБ без (точнее 6,38 МБ без форматирования), 4 головки, 306 цилиндров, 3600 об/мин — сверено с OEM-руководством Seagate ST-506/412; оставлено округление «6 МБ».
- ZFS: актуальная версия 2.4.5 от 3 декабря 2026 года — проверено по GitHub Releases API.
- Перфокарта: размер 187×83 мм — округление от 187,3×82,6 мм; оставлено без изменений.

### Том 11 · 11-демосцена

- demo-64k-intro: происхождение лимита 64 КБ от максимального размера COM-файла прямо не подтверждено источником Wikipedia «Demoscene» (там указан только лимит 65 536 байт); факт оставлен без изменения.
- demo-4k-intro: утверждение «класс распространился с развитием size coding в 2000-е» по источникам карточки точно не датировано; оставлено без изменения.
- demo-future-crew: город основания «Хельсинки» не указан в полученной выдержке Wikipedia «Future Crew»; оставлено без изменения.
- demo-kkrieger: размер 97 280 байт взят из Wikipedia «.kkrieger»; в анонсе/ file_id.diz на scene.org встречается округление «96k / 98304 bytes» — расхождение зафиксировано, оставлено значение источника карточки.
- demo-zx-spectrum: цены £125 за 16 КБ и £175 за 48 КБ и частота Z80A 3,5 МГц — общеизвестные данные, но непосредственно в источниках карточки (Wikipedia «ZX Spectrum»/«Sinclair Research») в рамках проверки не подтверждены.
- demo-state-of-the-art: 7,09 МГц (PAL) и 1 МБ ОЗУ (512 КБ + 512 КБ расширения) установлены по спецификации Amiga 500 и внешним источникам (Spaceballs Wikipedia, WHDLoad, Exotica); в карточковых источниках pouët/Demozoo указана только платформа Amiga OCS/ECS.
- demo-assembly: данные 1999 года (5000+ участников, 3500 компьютеров) и имена организаторов взяты из Wikipedia «Assembly (demoparty)»; на assembly.org не перепроверялись.
- Часть B тома 11 (статьи 21–40) вычитана лидером: RU/EN-пары сверены по фактам, числам, датам, именам, связям и артефактам; расхождений и ошибок не найдено, правок не потребовалось. Сетевая перепроверка источников по этим 20 статьям не выполнялась (сверка с известными фактами и согласованностью RU↔EN).

## Зафиксированные расхождения заголовков (не менялись)

- Том 03: заголовок в `карточки-образцы.md` — «Smalltalk-80», в данных и реестре — «Smalltalk».
- Том 04: заголовки в `карточки-образцы.md` — «E.T. the Extra-Terrestrial», «Tetris (и бандл с Game Boy)», «Super Mario Bros.», «DOOM» — в данных соответственно «E.T», «Tetris», «Super Mario Bros», «Doom».
- Том 05: заголовок в `карточки-образцы.md` — «Nintendo Switch», статья и данные — «Nintendo» (о компании).
- Том 07: в `карточки-образцы.md` — «Реляционная модель», в данных — «реляционная» / «Relational model».
- Том 08: в `карточки-образцы.md` — «Перцептрон», «ELIZA», «MYCIN», «Обратное распространение ошибки», «Word2Vec», «Трансформер», в данных — «перцептрон», «ELIZA (1966)», «MYCIN (1972)», «обратное распространение», «word2vec», «трансформер».

Заголовки статей по условию вычитки не менялись, чтобы не нарушить сопоставление с реестром `план-карточек.md`; расхождения зафиксированы для отдельной правки.

## Автоматические проверки

- `node tools/en-coverage.mjs` (`npm run en` в `npm run check`): 140/140 заполненных статей переведены целиком, 0 частичных переводов, 0 ошибок факт-паритета чисел/дат/годов RU↔EN, 4892 заглушки с fallback RU, метаданные 11/11 томов.
- `node tools/cards-check.mjs` по всем 11 томам — 0 проблем.
- `npm run check` в `app/` — data, en, contrast, typecheck, build пройдены.
- `npm run pack` в `app/` — контент-пакет `content/atlas-content-2026-12-18.json` пересобран (SHA-256 `f7167e0f3718…`).
- Windows release (`npm run desktop:build`) пересобран; `node tools/qa-windows-keyboard.mjs` — 24/24.
- `tools/check-source-links.mjs` — ссылки источников проверялись ранее (2026-12-17); при вычитке доступность URL не перепроверялась.
