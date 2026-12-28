# ТЗ: Раздел «Справочник инженера» (`/spravochnik`) для ELAR.GROUP

> **Контур:** строго `ELAR.GROUP` (`.project-identity`).  
> **Аудитория:** B2B — инженеры ПТО, конструкторы, снабженцы (только ЮЛ и ИП, опт от 30 000 ₽ с НДС 22%).  
> **Запрещено:** любые упоминания чужих брендов/проектов из `FORBIDDEN_KEYWORDS` в `.project-identity`.  
> **Автор по умолчанию:** **Клокова Валерия** (инженер-технолог по крепежу и стандартизации, ELAR.GROUP).  
> **Назначение документа:** пошаговая спецификация для безошибочной реализации каркаса, SVG-генератора и SEO/GEO-валидатора моделью `qwen`.

---

## 1. Архитектура файлов (что создать и что изменить)

### Новые файлы
1. `src/content/spravochnik/types.ts` — TypeScript-типы статьи, таблиц, FAQ, связок с каталогом, типов SVG-схем.
2. `src/content/spravochnik/articles/<slug>.ts` — отдельные модули статей (по одному файлу на статью).
3. `src/content/spravochnik/index.ts` — реестр всех статей, рубрики, функции `getAllArticles()`, `getArticleBySlug(slug)`, `getRelatedArticles(slug)`.
4. `src/lib/media/spravochnik-svg-generator.ts` — генератор инженерных SVG-схем в `public/images/spravochnik/<slug>.svg` в фирменном стиле `blueprint-generator.ts` с водяным знаком **`ELAR.GROUP`**.
5. `scripts/check-spravochnik-seo.ts` — автоматический валидатор SEO, GEO, длины заголовков/описаний, наличия таблиц/FAQ/TL;DR, отсутствия `FORBIDDEN_KEYWORDS` и наличия сгенерированных SVG.
6. `src/app/spravochnik/page.tsx` — главная страница раздела «Справочник инженера» с фильтром по рубрикам (`?category=...` или клиентским фильтром), карточками статей и переходом в `/standards`, `/calculator`, `/`.
7. `src/app/spravochnik/[slug]/page.tsx` — страница статьи с `generateStaticParams`, `generateMetadata`, JSON-LD (`Article` + `BreadcrumbList` + `FAQPage`), блоком TL;DR, SVG-схемой, таблицами, FAQ, перелинковкой на стандарты/фасеты и B2B CTA.

### Изменяемые файлы
1. `package.json` — добавить 2 npm-скрипта:
   - `"media:spravochnik": "tsx src/lib/media/spravochnik-svg-generator.ts"`
   - `"check:spravochnik": "tsx scripts/check-spravochnik-seo.ts"`
2. `src/app/sitemap.ts` — в ветке `if (id === 0)` добавить:
   - `/standards` (priority `0.8`, `weekly`)
   - `/calculator` (priority `0.8`, `monthly`)
   - `/spravochnik` (priority `0.85`, `weekly`)
   - все статьи `/spravochnik/${article.slug}` (priority `0.75`, `monthly`, `lastModified: new Date(article.updatedAt)`).
3. Навигация — добавить ссылку `Справочник` → `/spravochnik` в хедеры страниц:
   - `src/app/standards/page.tsx`
   - `src/app/calculator/page.tsx`
   - `src/app/about/page.tsx`
   - `src/app/contacts/page.tsx`
   - `src/app/catalog/[category]/page.tsx`
   - `src/app/catalog/[category]/[facet]/page.tsx`
   - `src/components/CaliperTerminal.tsx` (аккуратная компактная ссылка в шапке, не ломающая мобильную вёрстку).

---

## 2. Строгие SEO и GEO стандарты (обязательно проверяются скриптом)

### 2.1. Ограничения длины (SEO)
| Поле | Минимум | Оптимум | Максимум | Правило |
|---|---:|---:|---:|---|
| `seoTitle` (итоговый `<title>`) | 45 | 50–62 | **65** | Строго ≤ 65 символов. Включает главный ключ; хвост `— ELAR.GROUP` допустим только если вся строка ≤ 65 символов. Без дубля бренда. |
| `h1` | 30 | 40–68 | **75** | Человеческий инженерный заголовок без «— ELAR.GROUP». |
| `seoDescription` (`<meta name="description">`) | 125 | 135–155 | **160** | Чёткая польза + цифры/стандарты + B2B-контекст (без воды). |
| `slug` | 10 | 20–55 | **70** | Регулярка `^[a-z0-9]+(?:-[a-z0-9]+)*$`. |
| `excerpt` (анонс в карточке) | 80 | 110–160 | **200** | 1–2 конкретных предложения. |

### 2.2. Требования GEO (для попадания в ответы ИИ-поисковиков)
Каждая статья обязана содержать:
1. **`tldr` (Инженерная выжимка)** — от **3 до 5** пунктов. Каждый пункт: 40–220 символов, содержит конкретику (стандарт, цифру, правило выбора или риск). Выводится в верхней части статьи сразу после лида.
2. **Минимум 1 инженерную таблицу** (`table` в секциях) с реальными параметрами (размеры, аналоги DIN/ГОСТ/ISO, прочность, допуски, цены/сроки). Минимум 3 строки и 2 колонки.
3. **`faq` (Частые вопросы снабженца и инженера)** — минимум **3 пары** `q`/`a`. Каждый ответ ≥ 80 символов, по делу, без общих фраз.
4. **Структурированные данные JSON-LD** на странице `/spravochnik/[slug]`:
   - `Article`: `headline` (= `h1`), `description` (= `seoDescription`), `author` (`{ "@type": "Person", "name": "Клокова Валерия", "jobTitle": "Инженер-технолог по крепежу и стандартизации" }`), `publisher` (`ELAR.GROUP / ООО «Система ресурсов»`), `datePublished`, `dateModified`, `mainEntityOfPage`, `image` (путь к SVG).
   - `BreadcrumbList`: Главная → Справочник инженера → Статья.
   - `FAQPage`: все пункты из `article.faq`.
5. **Чистота текста и авторский стиль**:
   - Живой, ясный инженерный русский язык без канцелярита и «AI-воды» («в современном мире», «играет ключевую роль», «подводя итоги», «не секрет, что»).
   - Обязательная проверка `FORBIDDEN_KEYWORDS` из `.project-identity` (регистронезависимо, падение скрипта при любом совпадении).
   - Обязательный прогон `~/projects/check-text-quality.sh --changed` перед коммитом.

---

## 3. Типы данных (`src/content/spravochnik/types.ts`)

```ts
export type SpravochnikCategorySlug =
  | "standarty"
  | "prochnost-i-pokrytiya"
  | "snabzhenie-i-raschet";

export type SpravochnikDiagramType =
  | "bolt-thread-compare"
  | "strength-chart"
  | "weight-formula";

export interface SpravochnikTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface SpravochnikSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  table?: SpravochnikTable;
  callout?: {
    type: "tip" | "warning";
    title: string;
    text: string;
  };
}

export interface SpravochnikFaqItem {
  q: string;
  a: string;
}

export interface SpravochnikRelatedFacet {
  href: string; // напр. "/catalog/bolty/prochnost-8-8" или "/?q=DIN+933"
  label: string;
}

export interface SpravochnikArticle {
  slug: string;
  category: SpravochnikCategorySlug;
  seoTitle: string;       // 45..65 символов
  seoDescription: string; // 125..160 символов
  h1: string;             // 30..75 символов
  excerpt: string;        // 80..200 символов
  author: string;         // "Клокова Валерия"
  authorRole: string;     // "Инженер-технолог по крепежу и стандартизации, ELAR.GROUP"
  publishedAt: string;    // YYYY-MM-DD
  updatedAt: string;      // YYYY-MM-DD
  readingMinutes: number;
  tldr: string[];         // 3..5 пунктов
  diagram: {
    type: SpravochnikDiagramType;
    title: string;
    caption: string;
    alt: string;
  };
  sections: SpravochnikSection[];
  faq: SpravochnikFaqItem[];
  relatedStandards: string[];          // напр. ["DIN 933", "DIN 931", "ГОСТ 7798-70"]
  relatedFacets: SpravochnikRelatedFacet[];
  showCalculatorCta?: boolean;
}
```

Рубрики (`SPRAVOCHNIK_CATEGORIES`):
- `standarty` → «Стандарты DIN / ГОСТ / ISO»
- `prochnost-i-pokrytiya` → «Прочность, стали и покрытия»
- `snabzhenie-i-raschet` → «Снабжение, расчёт и приёмка»

---

## 4. Автогенерация инженерных SVG-схем (`src/lib/media/spravochnik-svg-generator.ts`)

- Читает `getAllArticles()` из `src/content/spravochnik/index.ts`.
- Для каждой статьи генерирует файл `public/images/spravochnik/${article.slug}.svg` размером `viewBox="0 0 800 360"`.
- Визуальный стиль — строго как в `src/lib/media/blueprint-generator.ts`:
  - Фон `#0f172a`, тонкая инженерная сетка `#1e293b`, рамка `#334155`.
  - Акценты: `#f59e0b` (amber-500 — размерные линии, ключевые метки), `#60a5fa` (blue-400 — резьба/графики), `#e2e8f0` (основные контуры), `#94a3b8` (подписи).
  - В правом нижнем углу — обязательный штамп/водяной знак **`ELAR.GROUP`** (плюс в `<title>` и `<desc>` внутри SVG).
- Поддерживаемые шаблоны на старте:
  1. `bolt-thread-compare` — два болта друг под другом: **DIN 933** (полная резьба от головки до торца) и **DIN 931 / ГОСТ 7798-70** (гладкая часть + длина резьбы `b`), выноски `d`, `L`, `b`, `S`, `k`.
  2. `strength-chart` — горизонтальная/столбчатая инженерная диаграмма классов прочности **5.8 / 8.8 / 10.9 / 12.9** с цифрами `Rm` (500 / 800 / 1000 / 1200 МПа) и `Re` (400 / 640 / 900 / 1080 МПа) и подписью парной гайки (`5 / 8 / 10 / 12`).
  3. `weight-formula` — схема пересчёта `шт ↔ кг`: формула `Масса (кг) = (Кол-во шт × Масса 1000 шт) / 1000`, визуализация технологического допуска `±3–5%` и кратности заводской упаковки.

---

## 5. Валидатор `scripts/check-spravochnik-seo.ts`

Скрипт запускается через `npm run check:spravochnik`, возвращает `exit 0` при успехе и `exit 1` при любой ошибке. Проверяет каждую статью:
1. Уникальность `slug`, соответствие regex, длина 10..70.
2. `seoTitle`: длина строго `45 <= len <= 65`, уникальность среди всех статей.
3. `h1`: длина `30 <= len <= 75`, не содержит `ELAR.GROUP`.
4. `seoDescription`: длина строго `125 <= len <= 160`, уникальность среди всех статей.
5. `excerpt`: длина `80 <= len <= 200`.
6. `author === "Клокова Валерия"`.
7. `tldr`: от 3 до 5 пунктов, каждый `40 <= len <= 220`.
8. Наличие минимум 1 таблицы (`sections.some(s => s.table && s.table.rows.length >= 3)`).
9. `faq`: минимум 3 элемента, каждый `a.length >= 80`.
10. Наличие файла `public/images/spravochnik/${slug}.svg` и содержание в нём строки `ELAR.GROUP`.
11. Проверка всего текста статьи на отсутствие запрещённых слов из `.project-identity` (`FORBIDDEN_KEYWORDS`).
12. Базовая проверка на AI-штампы (предупреждение или ошибка при совпадении: «в современном мире», «играет ключевую роль», «подводя итоги», «не секрет, что», «как известно»).

---

## 6. Дизайн и UX страниц `/spravochnik` и `/spravochnik/[slug]`

Визуальный язык — строго в стиле существующих страниц ELAR (`/standards`, `/calculator`):
- Фон страницы `bg-[#f8fafc] text-[#0f172a]`, шапка `bg-[#0f172a] text-white border-b border-slate-800`.
- Логотип `ELAR<span className="text-amber-400">.GROUP</span>` + навигация (`← Каталог-терминал`, `Стандарты DIN/ГОСТ`, `Калькулятор шт ↔ кг`, `Справочник`).
- На странице статьи (`/spravochnik/[slug]`):
  - Хлебные крошки: `Главная / Справочник инженера / <Рубрика>`.
  - H1, мета-строка: автор **Клокова Валерия** · дата обновления · время чтения.
  - Блок **«Коротко для инженера и снабженца»** (`tldr`) — карточка с левой янтарной полосой `border-l-4 border-amber-500 bg-white`.
  - Оглавление (якорные ссылки на `section.id`).
  - Фирменная SVG-схема (`<figure>`) с подписью.
  - Секции с читаемыми абзацами, таблицами (`overflow-x-auto`), плашками `tip`/`warning`.
  - Блок **«Подобрать в каталоге ELAR.GROUP»**: кнопки по `relatedStandards` (`/?q=...`) и `relatedFacets`, плюс кнопка в `/calculator` (если `showCalculatorCta`).
  - Блок **FAQ** (раскрывающиеся `<details>` или чистые карточки).
  - B2B CTA-блок: «Оптовые поставки крепежа для ЮЛ и ИП от 30 000 ₽ с НДС 22% — загрузите спецификацию Excel/PDF на витрине или отправьте в Telegram-бот».
  - Блок «Читайте также» (до 2 связанных статей).

---

## 7. Пошаговый порядок выполнения (для модели `qwen`)

1. **Шаг 1:** Создать `src/content/spravochnik/types.ts`, `src/content/spravochnik/index.ts` и подключить 3 стартовые статьи (тексты будут переданы отдельно или уже лежат в `src/content/spravochnik/articles/`).
2. **Шаг 2:** Создать `src/lib/media/spravochnik-svg-generator.ts`, добавить `media:spravochnik` в `package.json`, запустить `npm run media:spravochnik` и убедиться, что SVG создались в `public/images/spravochnik/`.
3. **Шаг 3:** Создать `scripts/check-spravochnik-seo.ts`, добавить `check:spravochnik` в `package.json`, запустить и добиться 0 ошибок.
4. **Шаг 4:** Реализовать страницы `src/app/spravochnik/page.tsx` и `src/app/spravochnik/[slug]/page.tsx` (с JSON-LD `Article`, `BreadcrumbList`, `FAQPage`).
5. **Шаг 5:** Обновить `src/app/sitemap.ts` (добавить `/standards`, `/calculator`, `/spravochnik` и все статьи) и добавить ссылку `Справочник` в навигацию страниц.
6. **Шаг 6 (Обязательная верификация перед отчётом):**
   ```bash
   npm run media:spravochnik
   npm run check:spravochnik
   npx tsc --noEmit
   npm run build
   bash scripts/check.sh
   ~/projects/check-text-quality.sh --changed
   ```
   Сдавать работу без зелёного прохождения всех 6 команд запрещено.
