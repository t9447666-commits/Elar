import fs from "node:fs";
import path from "node:path";
import { getAllArticles } from "../src/content/spravochnik";

const ROOT = process.cwd();
const IDENTITY_PATH = path.join(ROOT, ".project-identity");
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const EXPECTED_AUTHOR = "Клокова Валерия";

const AI_STAMPS = [
  "в современном мире",
  "играет ключевую роль",
  "подводя итоги",
  "не секрет, что",
  "как известно",
  "в заключение стоит отметить",
];

function loadForbiddenKeywords(): string[] {
  if (!fs.existsSync(IDENTITY_PATH)) {
    throw new Error("Отсутствует .project-identity");
  }
  const raw = fs.readFileSync(IDENTITY_PATH, "utf8");
  const line = raw
    .split(/\r?\n/)
    .find((l) => l.startsWith("FORBIDDEN_KEYWORDS="));
  if (!line) return [];
  return line
    .slice("FORBIDDEN_KEYWORDS=".length)
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}

const forbiddenKeywords = loadForbiddenKeywords();
const articles = getAllArticles();

if (articles.length === 0) {
  console.error("❌ Нет ни одной статьи в src/content/spravochnik/");
  process.exit(1);
}

const seenSlugs = new Set<string>();
const seenTitles = new Set<string>();
const seenDescs = new Set<string>();
let errors = 0;

function fail(slug: string, msg: string): void {
  console.error(`  ❌ [${slug}] ${msg}`);
  errors++;
}

for (const a of articles) {
  console.log(`Checking: ${a.slug}`);

  if (!SLUG_RE.test(a.slug) || a.slug.length < 10 || a.slug.length > 70) {
    fail(a.slug, `Некорректный slug (len=${a.slug.length})`);
  }
  if (seenSlugs.has(a.slug)) fail(a.slug, "Дубликат slug");
  seenSlugs.add(a.slug);

  if (a.seoTitle.length < 45 || a.seoTitle.length > 65) {
    fail(a.slug, `seoTitle len=${a.seoTitle.length} (норма 45..65)`);
  }
  if (seenTitles.has(a.seoTitle.toLowerCase())) {
    fail(a.slug, "Дубликат seoTitle");
  }
  seenTitles.add(a.seoTitle.toLowerCase());

  if (a.h1.length < 30 || a.h1.length > 75) {
    fail(a.slug, `h1 len=${a.h1.length} (норма 30..75)`);
  }
  if (a.h1.toUpperCase().includes("ELAR.GROUP")) {
    fail(a.slug, "h1 не должен содержать хвост ELAR.GROUP");
  }

  if (a.seoDescription.length < 125 || a.seoDescription.length > 160) {
    fail(a.slug, `seoDescription len=${a.seoDescription.length} (норма 125..160)`);
  }
  if (seenDescs.has(a.seoDescription.toLowerCase())) {
    fail(a.slug, "Дубликат seoDescription");
  }
  seenDescs.add(a.seoDescription.toLowerCase());

  if (a.excerpt.length < 80 || a.excerpt.length > 200) {
    fail(a.slug, `excerpt len=${a.excerpt.length} (норма 80..200)`);
  }

  if (a.author !== EXPECTED_AUTHOR) {
    fail(a.slug, `author="${a.author}" (ожидается "${EXPECTED_AUTHOR}")`);
  }

  if (a.tldr.length < 3 || a.tldr.length > 5) {
    fail(a.slug, `tldr count=${a.tldr.length} (норма 3..5)`);
  }
  a.tldr.forEach((item, idx) => {
    if (item.length < 40 || item.length > 220) {
      fail(a.slug, `tldr[${idx}] len=${item.length} (норма 40..220)`);
    }
  });

  const hasValidTable = a.sections.some(
    (s) => s.table && s.table.rows.length >= 3 && s.table.headers.length >= 2
  );
  if (!hasValidTable) {
    fail(a.slug, "Отсутствует инженерная таблица (минимум 3 строки и 2 колонки)");
  }

  if (a.faq.length < 3) {
    fail(a.slug, `faq count=${a.faq.length} (минимум 3)`);
  }
  a.faq.forEach((f, idx) => {
    if (f.a.length < 80) {
      fail(a.slug, `faq[${idx}] answer len=${f.a.length} (минимум 80)`);
    }
  });

  const svgPath = path.join(ROOT, "public", "images", "spravochnik", `${a.slug}.svg`);
  if (!fs.existsSync(svgPath)) {
    fail(a.slug, `Не найден SVG: public/images/spravochnik/${a.slug}.svg`);
  } else {
    const svgRaw = fs.readFileSync(svgPath, "utf8");
    if (!svgRaw.includes("ELAR.GROUP")) {
      fail(a.slug, "В SVG отсутствует водяной знак ELAR.GROUP");
    }
  }

  const fullText = JSON.stringify(a).toLowerCase();
  for (const kw of forbiddenKeywords) {
    if (fullText.includes(kw)) {
      fail(a.slug, `Найдено запрещённое слово из .project-identity: "${kw}"`);
    }
  }

  for (const stamp of AI_STAMPS) {
    if (fullText.includes(stamp)) {
      fail(a.slug, `Найден AI-штамп: "${stamp}"`);
    }
  }
}

if (errors > 0) {
  console.error(`\n🔴 Проверка Справочника инженера провалена: ${errors} ошибок.`);
  process.exit(1);
}

console.log(`\n🟢 Проверка Справочника инженера пройдена (${articles.length} статей, 0 ошибок).`);
