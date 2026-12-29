import type Database from "better-sqlite3";

const FTS_SETUP_SQL = `
CREATE VIRTUAL TABLE IF NOT EXISTS products_fts USING fts5(
  name,
  search_text,
  sku,
  standard_code,
  tokenize='unicode61 remove_diacritics 2'
);

CREATE TRIGGER IF NOT EXISTS trg_products_fts_ai AFTER INSERT ON products BEGIN
  INSERT INTO products_fts(rowid, name, search_text, sku, standard_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.name, ''),
    COALESCE(NEW.search_text, ''),
    COALESCE(NEW.sku, ''),
    COALESCE((SELECT code FROM standards WHERE id = NEW.standard_id), '')
  );
END;

CREATE TRIGGER IF NOT EXISTS trg_products_fts_ad AFTER DELETE ON products BEGIN
  DELETE FROM products_fts WHERE rowid = OLD.id;
END;

CREATE TRIGGER IF NOT EXISTS trg_products_fts_au
AFTER UPDATE OF name, search_text, sku, standard_id ON products BEGIN
  DELETE FROM products_fts WHERE rowid = OLD.id;
  INSERT INTO products_fts(rowid, name, search_text, sku, standard_code)
  VALUES (
    NEW.id,
    COALESCE(NEW.name, ''),
    COALESCE(NEW.search_text, ''),
    COALESCE(NEW.sku, ''),
    COALESCE((SELECT code FROM standards WHERE id = NEW.standard_id), '')
  );
END;
`;

/**
 * Создаёт виртуальную таблицу products_fts и триггеры автосинхронизации (идемпотентно).
 */
export function ensureProductsFts(db: Database.Database): void {
  db.exec(FTS_SETUP_SQL);
}

/**
 * Полностью пересобирает индекс products_fts из актуальных таблиц products и standards.
 */
export function rebuildProductsFts(db: Database.Database): {
  indexedCount: number;
  elapsedMs: number;
} {
  const t0 = performance.now();
  ensureProductsFts(db);

  const tx = db.transaction(() => {
    db.exec("DELETE FROM products_fts;");
    db.exec(`
      INSERT INTO products_fts(rowid, name, search_text, sku, standard_code)
      SELECT
        p.id,
        COALESCE(p.name, ''),
        COALESCE(p.search_text, ''),
        COALESCE(p.sku, ''),
        COALESCE(s.code, '')
      FROM products p
      LEFT JOIN standards s ON s.id = p.standard_id;
    `);
  });
  tx();

  const row = db
    .prepare("SELECT COUNT(*) AS cnt FROM products_fts")
    .get() as { cnt: number };

  return {
    indexedCount: row.cnt,
    elapsedMs: Math.round(performance.now() - t0),
  };
}

/**
 * Проверяет, что таблица products_fts существует и содержит строки.
 * При отсутствии или пустом индексе поиск безопасно откатывается на LIKE.
 */
export function isProductsFtsReady(db: Database.Database): boolean {
  try {
    const exists = db
      .prepare(
        "SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = 'products_fts' LIMIT 1"
      )
      .get() as { ok: number } | undefined;
    if (!exists) return false;

    const hasRows = db
      .prepare("SELECT 1 AS ok FROM products_fts LIMIT 1")
      .get() as { ok: number } | undefined;
    return Boolean(hasRows);
  } catch {
    return false;
  }
}

function escapeFtsLiteral(raw: string): string {
  return raw.replace(/"/g, '""').trim();
}

/**
 * Формирует безопасное FTS5-выражение для поиска по одной фразе (например "din 933" или "гост 7798-70").
 * Дефисы/точки заменяются на пробелы согласно токенизатору unicode61.
 */
function buildStandardPhraseExpr(rawStandard: string): string | null {
  const cleaned = rawStandard
    .toLowerCase()
    .replace(/[-./]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;
  return `"${escapeFtsLiteral(cleaned)}"`;
}

function buildTokenTermExpr(rawToken: string): string | null {
  const cleaned = rawToken
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;

  // Многословный синоним (например "din 127", "din 9021") — точная фраза без звёздочки,
  // чтобы "din 127" не цеплял лишние хвосты
  if (cleaned.includes(" ")) {
    return `"${escapeFtsLiteral(cleaned)}"`;
  }

  // Короткие чисто цифровые токены (например "8", "10") — точное совпадение,
  // чтобы "10" не тянуло "100", "1000", "102975"
  if (/^\d{1,2}$/.test(cleaned)) {
    return `"${escapeFtsLiteral(cleaned)}"`;
  }

  // Обычный токен / стем — префиксный поиск (болт* -> болты, болта, болтов)
  return `"${escapeFtsLiteral(cleaned)}"*`;
}

/**
 * Собирает безопасный FTS5 MATCH-запрос с сохранением правил Волны 1:
 * - границы DIN / ISO / ГОСТ и обратные аналоги (din 93 не цепляет din 933)
 * - ГОСТ с годом (гост 7798-70 -> "гост 7798 70")
 * - поиск по SKU только для el-... или >=5 цифр
 * - синонимы снабженцев (в т.ч. оцинкованный -> оцинк* / цинк* / zn*)
 */
export function buildFtsMatchQuery(
  tokens: string[],
  lookupStandardWithAnalogs: (stdPhrase: string) => string[],
  expandTokenSynonyms: (token: string) => string[]
): string | null {
  if (tokens.length === 0) return null;

  const groups: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];

    // Стандарт "DIN / ISO / ГОСТ <номер>"
    if (
      (token === "din" || token === "iso" || token === "гост") &&
      i + 1 < tokens.length &&
      /^\d[\d.-]*$/.test(tokens[i + 1])
    ) {
      const stdPhrase = `${token} ${tokens[i + 1]}`;
      const stdVariants = lookupStandardWithAnalogs(stdPhrase);
      const phraseExprs = Array.from(
        new Set(
          stdVariants
            .map(buildStandardPhraseExpr)
            .filter((x): x is string => Boolean(x))
        )
      );
      if (phraseExprs.length === 0) return null;
      groups.push(
        phraseExprs.length === 1
          ? phraseExprs[0]
          : `(${phraseExprs.join(" OR ")})`
      );
      i += 1;
      continue;
    }

    // Похоже на SKU (el-100001 или >= 5 цифр)
    const looksLikeSku = /^el[-_]?/i.test(token) || /^\d{5,}$/.test(token);
    if (looksLikeSku) {
      const skuClean = token
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
      if (!skuClean) return null;
      groups.push(`"${escapeFtsLiteral(skuClean)}"*`);
      continue;
    }

    // Обычные токены и синонимы
    const synonyms = new Set(expandTokenSynonyms(token));
    // В FTS5 префикс "цинк"* не ловит слово "оцинкованный" — добавляем "оцинк" явно
    if (/^(оцинк|цинк|zn)/.test(token.toLowerCase())) {
      synonyms.add("оцинк");
      synonyms.add("цинк");
      synonyms.add("zn");
    }

    const termExprs = Array.from(
      new Set(
        Array.from(synonyms)
          .map(buildTokenTermExpr)
          .filter((x): x is string => Boolean(x))
      )
    );
    if (termExprs.length === 0) continue;

    groups.push(
      termExprs.length === 1 ? termExprs[0] : `(${termExprs.join(" OR ")})`
    );
  }

  return groups.length > 0 ? groups.join(" AND ") : null;
}
