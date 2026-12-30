# Журнал SEO, индексации и Search Release (с порядком отката)

Ответственный за SEO, индексацию и Search Release — Claude (решение владельца, 07.12.2026 18:21).
ChatGPT/Codex отвечает за Merchant Center, международные рынки, коммерческую инфраструктуру и технические задачи магазина.
Подробности и доказательства по каждому шагу — в issue #145.
Перед любым изменением индексации прочитайте этот файл, текущий ACTIVE релиз в `feya_search_releases_v1` и последнюю запись в #145.

## Как откатывать

**Код (PR).** `git revert` соответствующего squash-коммита и обычный CI. Ни один PR из списка ниже не меняет данные в БД.

**Search Release.** Это изменение в БД, и функция `feya_search_prepare_release_activation_v1` принимает только DRAFT / GATE_FAILED / APPROVAL_REQUIRED. RETIRED-релиз заново не активируется. Откат делается так:
1. Новая версия, точная копия элементов нужного предыдущего релиза. Шаблон сборщика: `release_vNN/build_vNN_sql.py` в рабочей папке Claude. Порядок тот же: guards → items → 20 gates → hash → prepare → owner approve → execute, всё в одной транзакции, сначала dry-run.
2. Сразу после этого обновить crawl-фикстуру (`tests/runtime/fixtures/search-vNN-production-crawl.json`, crawler, `lib/growthG2cOriginEvidence.ts`). Иначе полный обход прода в CI не сойдётся по sitemap.

**Внешние уведомления** (IndexNow, GSC «запросить индексирование», Bing URL Submission) не откатываются. Это только сигнал на обход, на индекс напрямую он не влияет.

## 07.12.2026

| # | Что | Где | Статус | Откат |
|---|---|---|---|---|
| 1 | Organization JSON-LD (sameAs: Instagram, Facebook, Pinterest, Etsy) | #387 → `/about` | live | revert #387 |
| 2 | Organization + WebSite JSON-LD на главной; новый freeze-пин `app/page.tsx` | #388 | live | revert #388 (вернёт и пин) |
| 3 | Гид Burning Man: robots из ACTIVE релиза, прямая ссылка на `/collections/burning-man-outfits`, lastmod | #389 | live | revert #389 |
| 4 | **Search Release v24** (`3dc56134…`, hash `5d47e95d…`): + Go-Go Dancer, + гид Burning Man, + ссылка «Burning Man outfit guide» на коллекции Burning Man | БД | RETIRED (заменён v25) | новая версия = копия v23 (`0a65fe61…`) + фикстура |
| 5 | Crawl-фикстура → v24 | #391 | заменено #392 | revert |
| 6 | Разрешён конфликт #390 (Codex: CollectionPage / ItemList для Go-Go и Cosplay) с main. Сохранены правила lastmod из #389 | merge `40c27b8` → #390 | live | revert #390 |
| 7 | **Search Release v25** (`4b70bace…`, hash `65ca7736…`): + Cosplay (52 товара). Sitemap 233 → 234 | БД | RETIRED (заменён v26) | новая версия = копия v24 (`3dc56134…`) + фикстура |
| 8 | Crawl-фикстура → v25 | #392 | заменено фикстурой v26 | — |
| 9 | 301 со старых адресов Shopify (8 языковых главных, 4 страницы политик, 9 из 14 `/products/*`). 5 снятых с продажи взрослых товаров оставлены 404. Один бренд в title у Care и Size Guide | #393, `config/legacyRedirects.ts` | live | revert #393 (вернёт freeze-пин Size Guide и пин Care в тесте Phase 12) |
| 10 | Карточки товаров дополнительно ссылаются на одну новую коллекцию из ACTIVE релиза: самую узкую, не больше 4 ссылок всего; прежние ссылки сохраняются; «Complete the look» и хлебные крошки не меняются. На 390 px худший случай — +1 строка (107 → 141 px). Около 125 новых внутренних ссылок | #394 | live | revert #394 |
| 11 | Cosplay: title «Original Cosplay Costumes, Handmade to Order \| TheFEYA», description «… not replicas of characters»; H1 без изменений | #395 | live | revert #395 |
| 11a | **Search Release v26** (`eacbabd5…`, hash `3f1149a5…`): регистровая версия 4 для Cosplay, изменены только title/description. 238 / 235, sitemap 234 | БД | ACTIVE | новая версия = копия v25 (`4b70bace…`) + фикстура |
| 11b | Crawl-фикстура → v26 | PR этой записи | live после merge | revert вместе с откатом v26 |
| 12 | Bing Webmaster Tools: сайт импортирован из GSC, sitemap отправлен, 100 URL отправлены | внешнее | готово | — |
| 13 | IndexNow (HTTP 200): Go-Go, гид, Burning Man, `/`, `/about`, Cosplay | внешнее | готово | — |
| 14 | GSC «запросить индексирование»: ранги 24–34 очереди и Go-Go; Cosplay и гид — 08.12 (дневная квота) | внешнее | частично | — |
| 15 | План миграции адресов в январе и черновая карта (207 строк). Ничего не выполнено | ветка `docs/slug-migration-draft-20261207`, запланированная задача на 05.01.2027 (только подготовка) | план | удалить ветку и задачу |
| 16 | Couples: посадочная `/collections/matching-couple-outfits` на общем двухплиточном шаблоне (#398); ссылки с главной и из каталога, title «Couples Rave & Festival Outfits» (#399) | страница, ссылки | выпущено, Search Release v27 (08.12) | отмена: новый релиз без страницы, ссылки возвращаются на фильтр `/shop?audience=Couples` |
| 17 | Короткие публичные адреса 207 карточек без номеров Etsy, 207 редиректов 308, sitemap, фиды Merchant. БД и Search Release v27 без изменений | `config/productPublicSlugNames.ts`, `docs/growth/SLUG_MIGRATION_RELEASE_20261230.md` | PR #402, ждёт проверки ChatGPT и выпуска | `SHORT_PRODUCT_ADDRESSES = false` (без 404 и петель) |

## Правила, которые нельзя нарушать
- Индексацию страницы определяет только ACTIVE Search Release, без исключений. В коде страниц нет ручных `index:true`.
- Набор JSON-LD на PDP строго Product + BreadcrumbList, Product идёт первым: на это опираются runtime-тесты. Разметку бренда не выводить на весь сайт.
- Адреса `/shop/*` меняются один раз (30.12.2026, строка 17) и дальше заморожены. `product_slug` — внутренний ключ; публичную ссылку строить только через `lib/productPublicPath.ts`. Редиректы — только в один переход.
- Перед новым релизом проверить, что параллельно не собирается другой. Заявить релиз в #145 до начала работы.
