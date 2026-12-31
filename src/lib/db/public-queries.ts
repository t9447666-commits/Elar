import { getDb } from "./index";
import { buildFtsMatchQuery, isProductsFtsReady } from "./fts";
import { getBlueprintPath } from "../media/blueprint-map";

export interface PackVariantDTO {
  packPieces: number;
  packWeightKg: number;
  pricePerPackRub: number;
  pricePerPieceRub: number;
}

export interface PublicProductDTO {
  id: number;
  sku: string;
  slug: string;
  name: string;
  categorySlug: string | null;
  categoryName: string | null;
  standardCode: string | null;
  analogCodes: string[];
  diameter: string | null;
  lengthMm: number | null;
  strengthClass: string | null;
  hardness: string | null;
  isHighStrength: boolean;
  coating: string | null;
  material: string | null;
  unit: string;
  packPieces: number;
  packWeightKg: number;
  pieceWeightKg: number;
  weightPer1000Kg: number;
  pricePerPackRub: number;
  pricePerPieceRub: number;
  pricePerKgRub: number;
  inStock: boolean;
  lomonosovQty: number;
  remoteInStock: boolean;
  remoteStockLabel: string | null;
  blueprintPath: string;
  packVariants: PackVariantDTO[];
}

export interface PublicCategoryDTO {
  id: number;
  slug: string;
  name: string;
  productCount: number;
  blueprintPath: string;
}

export interface CatalogStatsDTO {
  productsCount: number;
  categoriesCount: number;
  standardsCount: number;
}

interface RawProductRow {
  id: number;
  sku: string;
  slug: string;
  name: string;
  categorySlug: string | null;
  categoryName: string | null;
  standardCode: string | null;
  analogCodesJson: string | null;
  diameter: string | null;
  lengthMm: number | null;
  strengthClass: string | null;
  hardness: string | null;
  isHighStrength: number;
  coating: string | null;
  material: string | null;
  unit: string;
  packPieces: number;
  packWeightKg: number;
  weightPer1000Kg: number;
  pricePerPackRub: number;
  pricePerPieceRub: number;
  pricePerKgRub: number;
  managerDiscountPercent: number;
  benchmarkInStock: number;
  remoteStockLabel: string | null;
  lomonosovQty: number;
  packVariantsJson?: string | null;
}

function mapProductRow(r: RawProductRow): PublicProductDTO {
  const factor = Math.max(0, 1 - (r.managerDiscountPercent || 0) / 100);
  let analogCodes: string[] = [];
  if (r.analogCodesJson) {
    try {
      const parsed = JSON.parse(r.analogCodesJson);
      if (Array.isArray(parsed)) analogCodes = parsed.map(String);
    } catch {
      analogCodes = [];
    }
  }

  const safePackPieces = Math.max(1, r.packPieces || 1);
  const rawPiecePrice =
    r.pricePerPieceRub > 0
      ? r.pricePerPieceRub
      : r.pricePerPackRub / safePackPieces;
  const pieceRub = Math.round(rawPiecePrice * factor * 10000) / 10000;
  const pieceWeightKg =
    r.weightPer1000Kg > 0
      ? r.weightPer1000Kg / 1000
      : r.packWeightKg > 0
        ? r.packWeightKg / safePackPieces
        : 0;

  let packVariants: PackVariantDTO[] = [];
  if (r.packVariantsJson) {
    try {
      const parsed = JSON.parse(r.packVariantsJson);
      if (Array.isArray(parsed)) {
        packVariants = parsed
          .filter((v) => v && Number(v.packPieces) > 0)
          .map((v) => {
            const pcs = Number(v.packPieces);
            return {
              packPieces: pcs,
              packWeightKg: Math.round((Number(v.packWeightKg) || 0) * 100) / 100,
              pricePerPackRub: Math.round(pieceRub * pcs * 100) / 100,
              pricePerPieceRub: pieceRub,
            };
          });
      }
    } catch {
      packVariants = [];
    }
  }

  return {
    id: r.id,
    sku: r.sku,
    slug: r.slug,
    name: r.name,
    categorySlug: r.categorySlug,
    categoryName: r.categoryName,
    standardCode: r.standardCode,
    analogCodes,
    diameter: r.diameter,
    lengthMm: r.lengthMm,
    strengthClass: r.strengthClass,
    hardness: r.hardness,
    isHighStrength: r.isHighStrength === 1,
    coating: r.coating,
    material: r.material,
    unit: r.unit,
    packPieces: safePackPieces,
    packWeightKg: r.packWeightKg || 0,
    pieceWeightKg: Math.round(pieceWeightKg * 100000) / 100000,
    weightPer1000Kg: r.weightPer1000Kg || 0,
    pricePerPackRub: Math.round(r.pricePerPackRub * factor * 100) / 100,
    pricePerPieceRub: pieceRub,
    pricePerKgRub: Math.round(r.pricePerKgRub * factor * 100) / 100,
    inStock:
      r.benchmarkInStock === 1 ||
      Boolean(r.remoteStockLabel) ||
      (r.lomonosovQty ?? 0) > 0,
    lomonosovQty: Math.round((r.lomonosovQty ?? 0) * 100) / 100,
    remoteInStock: r.benchmarkInStock === 1 || Boolean(r.remoteStockLabel),
    remoteStockLabel:
      r.remoteStockLabel ?? (r.benchmarkInStock === 1 ? "в наличии" : null),
    blueprintPath: getBlueprintPath(r.name, r.categoryName),
    packVariants,
  };
}

const BASE_SELECT = `
  SELECT
    p.id,
    p.sku,
    p.slug,
    p.name,
    c.slug AS categorySlug,
    c.name AS categoryName,
    s.code AS standardCode,
    s.analog_codes AS analogCodesJson,
    p.diameter,
    p.length_mm AS lengthMm,
    p.strength_class AS strengthClass,
    p.hardness,
    p.is_high_strength AS isHighStrength,
    p.coating,
    p.material,
    p.unit,
    p.pack_pieces AS packPieces,
    p.pack_weight_kg AS packWeightKg,
    p.weight_per_1000_kg AS weightPer1000Kg,
    p.price_per_pack_rub AS pricePerPackRub,
    p.price_per_piece_rub AS pricePerPieceRub,
    p.price_per_kg_rub AS pricePerKgRub,
    p.manager_discount_percent AS managerDiscountPercent,
    p.benchmark_in_stock AS benchmarkInStock,
    p.remote_stock_label AS remoteStockLabel,
    p.pack_variants_json AS packVariantsJson,
    COALESCE((SELECT SUM(ws.qty_available) FROM warehouse_stock ws WHERE ws.product_id = p.id AND ws.qty_available > 0), 0) AS lomonosovQty
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN standards s ON s.id = p.standard_id
`;

export function getCatalogStats(): CatalogStatsDTO {
  const db = getDb();
  const products = db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM products WHERE is_active = 1 AND is_frozen = 0 AND price_per_pack_rub > 0"
    )
    .get() as { cnt: number };
  const categories = db
    .prepare("SELECT COUNT(*) AS cnt FROM categories WHERE is_active = 1")
    .get() as { cnt: number };
  const standards = db
    .prepare("SELECT COUNT(*) AS cnt FROM standards")
    .get() as { cnt: number };

  return {
    productsCount: products.cnt,
    categoriesCount: categories.cnt,
    standardsCount: standards.cnt,
  };
}

export function getPublicCategories(): PublicCategoryDTO[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        c.id,
        c.slug,
        c.name,
        COUNT(p.id) AS productCount
      FROM categories c
      LEFT JOIN products p ON p.category_id = c.id AND p.is_active = 1 AND p.is_frozen = 0 AND p.price_per_pack_rub > 0
      WHERE c.is_active = 1
      GROUP BY c.id
      HAVING productCount > 0
      ORDER BY productCount DESC, c.name ASC`
    )
    .all() as Array<{ id: number; slug: string; name: string; productCount: number }>;

  return rows.map((r) => ({
    ...r,
    blueprintPath: getBlueprintPath(r.name),
  }));
}

const SEARCH_STOP_WORDS = new Set([
  "с",
  "со",
  "в",
  "во",
  "на",
  "по",
  "из",
  "для",
  "от",
  "под",
  "при",
  "и",
  "или",
  "шт",
  "штук",
]);

function stemRussianFastenerToken(token: string): string {
  const t = token.toLowerCase().replace(/ё/g, "е");
  if (!/^[а-я]{4,}$/.test(t)) return t;

  const exactStems: Record<string, string> = {
    болты: "болт",
    болта: "болт",
    болту: "болт",
    болтов: "болт",
    болтом: "болт",
    болтами: "болт",
    гайки: "гайк",
    гайка: "гайк",
    гаек: "гайк",
    гайку: "гайк",
    гайкой: "гайк",
    гайками: "гайк",
    шайбы: "шайб",
    шайба: "шайб",
    шайб: "шайб",
    шайбу: "шайб",
    шайбой: "шайб",
    шайбами: "шайб",
    саморезы: "саморез",
    самореза: "саморез",
    саморезов: "саморез",
    саморезом: "саморез",
    саморезами: "саморез",
    шпильки: "шпильк",
    шпилька: "шпильк",
    шпилек: "шпильк",
    шпильку: "шпильк",
    шпилькой: "шпильк",
    анкеры: "анкер",
    анкера: "анкер",
    анкеров: "анкер",
    анкером: "анкер",
    винты: "винт",
    винта: "винт",
    винтов: "винт",
    винтом: "винт",
    шурупы: "шуруп",
    шурупа: "шуруп",
    шурупов: "шуруп",
    дюбели: "дюбел",
    дюбеля: "дюбел",
    дюбелей: "дюбел",
    дюбель: "дюбел",
    заклепки: "заклепк",
    заклепка: "заклепк",
    заклепок: "заклепк",
    хомуты: "хомут",
    хомута: "хомут",
    хомутов: "хомут",
    штифты: "штифт",
    штифта: "штифт",
    штифтов: "штифт",
    шплинты: "шплинт",
    шплинта: "шплинт",
    шплинтов: "шплинт",
    шпонки: "шпонк",
    шпонка: "шпонк",
    шпонок: "шпонк",
    гвозди: "гвозд",
    гвоздь: "гвозд",
    гвоздей: "гвозд",
    скобы: "скоб",
    скоба: "скоб",
    скоб: "скоб",
    прессшайбой: "прессшайб",
    прессшайба: "прессшайб",
    прессшайбу: "прессшайб",
    сверлом: "сверл",
    сверло: "сверл",
    резьбой: "резьб",
    резьба: "резьб",
    резьбу: "резьб",
  };
  if (exactStems[t]) return exactStems[t];

  // Аккуратное усечение частых окончаний для русских слов >= 6 символов
  if (t.length >= 6) {
    return t.replace(/(ами|ями|ого|его|ому|ему|ыми|ими|ой|ей|ый|ий|ая|яя|ое|ее|ые|ие|ов|ев|ом|ем|ах|ях|ам|ям|ую|юю)$/, "");
  }
  return t;
}

function normalizeSearchQuery(raw: string): string[] {
  const expanded = ` ${raw.trim().toLowerCase().replace(/ё/g, "е")} `
    .replace(/х/g, "x")
    .replace(/\*/g, "x")
    .replace(/м(?=\d)/g, "m")
    // Кириллическая раскладка для стандартов с телефона: дин -> din, исо -> iso
    .replace(/(?<![a-zа-яё])дин(?=\s*\d|$)/g, "din")
    .replace(/(?<![a-zа-яё])исо(?=\s*\d|$)/g, "iso")
    // Слитный ввод стандарта: din975 -> din 975, гост7798 -> гост 7798, iso4017 -> iso 4017
    .replace(/\b(din|iso|гост)(\d)/g, "$1 $2")
    // Фразовые синонимы снабженцев до разбиения
    .replace(/пресс[-\s]+шайб[а-я]*/g, "прессшайб")
    .replace(/(?:с\s+)?полн[а-я]*\s+резьб[а-я]*/g, "din 933")
    .replace(/(?:с\s+)?неполн[а-я]*\s+резьб[а-я]*/g, "din 931")
    .replace(/(?<=[\s,;()/-])(?:цб|бц|оц)(?=[\s,;()/-])/g, "цинк")
    .replace(/(?<=[\s,;()/-])(?:гц|гор\.?\s*ц)(?=[\s,;()/-])/g, "горяч")
    .replace(/(?<=[\s,;()/-])жц(?=[\s,;()/-])/g, "желт")
    .replace(/(?<=[\s,;()/-])(?:выс|вп)(?=[\s,;()/-])/g, "высокопрочный")
    .replace(/(?<=[\s,;()/-])нерж\.?(?=[\s,;()/-])/g, "нержавейка");

  return expanded
    .split(/[\s,;]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && !SEARCH_STOP_WORDS.has(t))
    .map(stemRussianFastenerToken)
    .filter((t) => t.length > 0)
    .slice(0, 8);
}

function expandTokenSynonyms(token: string): string[] {
  const t = token.toLowerCase();
  if (/^(оцинк|цинк|zn)/.test(t)) return ["цинк", "zn"];
  if (/^(нерж|нержав|inox)/.test(t)) return ["нерж", "a2", "а2", "a4", "а4"];
  if (/^(кислот)/.test(t)) return ["кислот", "a4", "а4"];
  if (/^(гровер)/.test(t)) return ["гровер", "din 127"];
  if (/^(пружин)/.test(t)) return ["пружин", "din 127"];
  if (/^(кузовн|увеличен)/.test(t)) return ["кузовн", "din 9021", "увеличен"];
  if (/^(черн|оксид|фосфат)/.test(t)) return ["черн", "оксид", "фосфат"];
  if (/^(латун)/.test(t)) return ["латун", "л63"];
  return [t];
}

function extractSizeCandidate(tokens: string[]): { d: string; l: string } | null {
  for (let i = 0; i < tokens.length; i++) {
    const m1 = tokens[i].match(/^m?(\d+(?:[.,]\d+)?)x(\d+(?:[.,]\d+)?)$/i);
    if (m1) {
      return { d: m1[1].replace(",", "."), l: m1[2].replace(",", ".") };
    }
    if (i + 1 < tokens.length) {
      const dMatch = tokens[i].match(/^m(\d+(?:[.,]\d+)?)$/i);
      const lMatch = tokens[i + 1].match(/^(\d+(?:[.,]\d+)?)$/);
      if (dMatch && lMatch) {
        const prev = i > 0 ? tokens[i - 1] : "";
        if (prev !== "din" && prev !== "iso" && prev !== "гост") {
          return { d: dMatch[1].replace(",", "."), l: lMatch[1].replace(",", ".") };
        }
      }
    }
  }
  return null;
}

function lookupExactStandardVariants(stdPhrase: string): string[] {
  const norm = stdPhrase.trim().toLowerCase().replace(/\s+/g, " ");
  const variants = new Set<string>([norm]);
  try {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT code
         FROM standards
         WHERE LOWER(code) = ?
            OR LOWER(code) LIKE ?
         LIMIT 12`
      )
      .all(norm, `${norm}-%`) as Array<{ code: string }>;

    for (const r of rows) {
      const codeNorm = r.code.trim().toLowerCase().replace(/\s+/g, " ");
      if (
        codeNorm === norm ||
        codeNorm.startsWith(`${norm}-`) ||
        codeNorm.startsWith(`${norm} `)
      ) {
        variants.add(codeNorm);
      }
    }
  } catch {
    // ignore lookup error
  }
  return Array.from(variants).slice(0, 6);
}

/**
 * Извлекает из запроса распознанный код стандарта (например "din 975", "гост 7798", "iso 4017")
 * для приоритетного ранжирования точных совпадений на первые места.
 */
function extractStandardPhrase(raw: string): string | null {
  const norm = raw
    .trim()
    .toLowerCase()
    .replace(/(?<![a-zа-яё])дин(?=\s*\d)/g, "din")
    .replace(/(?<![a-zа-яё])исо(?=\s*\d)/g, "iso")
    .replace(/\b(din|iso|гост)\s*(\d[\d.-]*)/g, "$1 $2");
  const m = norm.match(/\b(?:din|iso|гост)\s+\d[\d.-]*/i);
  return m ? m[0].replace(/\s+/g, " ").trim() : null;
}

export type CatalogSortBy = "size_asc" | "stock_first" | "price_asc";

export interface FilterSuggestionsDTO {
  standards: string[];
  lengths: number[];
  materials: string[];
  coatings: string[];
  strengthClasses: string[];
}

export interface SearchProductsParams {
  q?: string;
  categorySlug?: string;
  diameter?: string;
  lengthMin?: number;
  lengthMax?: number;
  exactLengthMm?: number;
  highStrengthOnly?: boolean;
  onlyLocalStock?: boolean;
  sortBy?: CatalogSortBy;
  strengthClass?: string;
  standardQuery?: string;
  subtypeTokens?: string[];
  finishTokens?: string[];
  materialTokens?: string[];
  limit?: number;
}

function buildSearchWhereClause(
  params: SearchProductsParams,
  options?: { skipDiameter?: boolean }
): { whereSql: string; args: unknown[] } {
  const where: string[] = [
    "p.is_active = 1",
    "p.is_frozen = 0",
    "p.price_per_pack_rub > 0",
  ];
  const args: unknown[] = [];

  if (params.categorySlug && params.categorySlug !== "all") {
    where.push("c.slug = ?");
    args.push(params.categorySlug);
  }

  if (!options?.skipDiameter && params.diameter && params.diameter !== "all") {
    const cleanDia = params.diameter.trim().replace(/^[MМ]/i, "");
    where.push("(UPPER(p.diameter) = UPPER(?) OR UPPER(p.diameter) = UPPER(?))");
    args.push(`M${cleanDia}`, cleanDia);
  }

  if (typeof params.exactLengthMm === "number" && Number.isFinite(params.exactLengthMm) && params.exactLengthMm > 0) {
    where.push("ABS(p.length_mm - ?) < 0.05");
    args.push(params.exactLengthMm);
  } else {
    if (typeof params.lengthMin === "number" && Number.isFinite(params.lengthMin)) {
      where.push("p.length_mm >= ?");
      args.push(params.lengthMin);
    }
    if (typeof params.lengthMax === "number" && Number.isFinite(params.lengthMax)) {
      where.push("p.length_mm <= ?");
      args.push(params.lengthMax);
    }
  }

  if (params.highStrengthOnly) {
    where.push("p.is_high_strength = 1");
  }

  if (params.onlyLocalStock) {
    where.push(
      "EXISTS (SELECT 1 FROM warehouse_stock ws WHERE ws.product_id = p.id AND ws.qty_available > 0)"
    );
  }

  if (params.strengthClass && params.strengthClass !== "all") {
    const normSc = params.strengthClass.trim().replace(",", ".");
    // Для гаек (класс прочности 8/10/12) при выборе 8.8/10.9/12.9 также учитываем соответствующий класс гайки
    const nutClassMap: Record<string, string> = {
      "4.8": "4",
      "5.8": "5",
      "6.8": "6",
      "8.8": "8",
      "10.9": "10",
      "12.9": "12",
    };
    const nutEquivalent = nutClassMap[normSc];
    if (nutEquivalent) {
      where.push(
        "(REPLACE(COALESCE(p.strength_class, ''), ',', '.') = ? OR REPLACE(COALESCE(p.strength_class, ''), ',', '.') = ?)"
      );
      args.push(normSc, nutEquivalent);
    } else {
      where.push("REPLACE(COALESCE(p.strength_class, ''), ',', '.') = ?");
      args.push(normSc);
    }
  }

  // Стандарт (DIN / ISO / ГОСТ): учитываем, что SQLite LOWER() не переводит кириллицу в нижний регистр
  if (params.standardQuery && params.standardQuery.trim().length > 0) {
    const cleanStd = params.standardQuery
      .trim()
      .toLowerCase()
      .replace(/\b(din|iso|гост)(\d)/gi, "$1 $2")
      .replace(/\s+/g, " ");
    const exactStdMatch = /^(?:din|iso|гост(?:\s*р)?)\s+\d[\d.-]*/i.exec(cleanStd);
    if (exactStdMatch) {
      const phrase = exactStdMatch[0].toLowerCase();
      where.push(
        "(REPLACE(LOWER(COALESCE(s.code, '')), 'ГОСТ', 'гост') = ? OR REPLACE(LOWER(COALESCE(s.code, '')), 'ГОСТ', 'гост') LIKE ? OR (' ' || p.search_text || ' ') LIKE ? OR (' ' || p.search_text || ' ') LIKE ?)"
      );
      args.push(phrase, `${phrase}-%`, `% ${phrase} %`, `% ${phrase}-%`);
    } else {
      const stdTokens = cleanStd.split(/\s+/).filter(Boolean).slice(0, 5);
      for (const tok of stdTokens) {
        where.push(
          "(p.search_text LIKE ? OR REPLACE(LOWER(COALESCE(s.code, '')), 'ГОСТ', 'гост') LIKE ?)"
        );
        const pat = `%${tok}%`;
        args.push(pat, pat);
      }
    }
  }

  if (params.subtypeTokens && params.subtypeTokens.length > 0) {
    const orParts = params.subtypeTokens.map(
      () => "(p.search_text LIKE ? OR LOWER(p.name) LIKE ?)"
    );
    where.push(`(${orParts.join(" OR ")})`);
    for (const tok of params.subtypeTokens) {
      const pat = `%${tok.toLowerCase()}%`;
      args.push(pat, pat);
    }
  }

  if (params.finishTokens && params.finishTokens.length > 0) {
    const orParts = params.finishTokens.map(
      () => "(p.search_text LIKE ? OR LOWER(p.name) LIKE ?)"
    );
    where.push(`(${orParts.join(" OR ")})`);
    for (const tok of params.finishTokens) {
      const pat = `%${tok.toLowerCase()}%`;
      args.push(pat, pat);
    }
  }

  if (params.materialTokens && params.materialTokens.length > 0) {
    const orParts = params.materialTokens.map(
      () =>
        "(p.search_text LIKE ? OR LOWER(p.name) LIKE ? OR LOWER(COALESCE(p.material, '')) LIKE ?)"
    );
    where.push(`(${orParts.join(" OR ")})`);
    for (const tok of params.materialTokens) {
      const pat = `%${tok.toLowerCase()}%`;
      args.push(pat, pat, pat);
    }
  }

  if (params.q && params.q.trim().length > 0) {
    const rawTokens = normalizeSearchQuery(params.q);
    // Если размер введён раздельно ("шпилька м12 1000"), склеиваем пару в "m12x1000" для FTS и точного фильтра
    const sizeCandidate = extractSizeCandidate(rawTokens);
    const ftsTokens: string[] = [];
    for (let idx = 0; idx < rawTokens.length; idx++) {
      const cur = rawTokens[idx];
      const next = idx + 1 < rawTokens.length ? rawTokens[idx + 1] : "";
      const prev = idx > 0 ? rawTokens[idx - 1] : "";
      const dMatch = cur.match(/^m(\d+(?:[.,]\d+)?)$/i);
      const lMatch = next.match(/^(\d+(?:[.,]\d+)?)$/);
      if (dMatch && lMatch && prev !== "din" && prev !== "iso" && prev !== "гост") {
        ftsTokens.push(`m${dMatch[1].replace(",", ".")}x${lMatch[1].replace(",", ".")}`);
        idx += 1;
        continue;
      }
      ftsTokens.push(cur);
    }

    if (sizeCandidate) {
      const lenNum = Number.parseFloat(sizeCandidate.l);
      if (Number.isFinite(lenNum) && lenNum > 0) {
        where.push(
          "(UPPER(COALESCE(p.diameter, '')) IN (UPPER(?), UPPER(?)) AND ABS(COALESCE(p.length_mm, -1) - ?) < 0.05)"
        );
        args.push(`M${sizeCandidate.d}`, sizeCandidate.d, lenNum);
      }
    }

    const db = getDb();
    const ftsQuery = isProductsFtsReady(db)
      ? buildFtsMatchQuery(ftsTokens, lookupExactStandardVariants, expandTokenSynonyms)
      : null;

    if (ftsQuery) {
      where.push(
        "p.id IN (SELECT rowid FROM products_fts WHERE products_fts MATCH ?)"
      );
      args.push(ftsQuery);
    } else {
      for (let i = 0; i < ftsTokens.length; i++) {
        const token = ftsTokens[i];
        // Пара "DIN / ISO / ГОСТ <номер>" ищет строго запрошенный стандарт без смешивания DIN и ГОСТ (#13)
        if (
          (token === "din" || token === "iso" || token === "гост") &&
          i + 1 < ftsTokens.length &&
          /^\d[\d.-]*$/.test(ftsTokens[i + 1])
        ) {
          const stdPhrase = `${token} ${ftsTokens[i + 1]}`;
          const stdVariants = lookupExactStandardVariants(stdPhrase);
          const stdOrParts: string[] = [];
          for (const v of stdVariants) {
            stdOrParts.push(
              "((' ' || LOWER(p.search_text) || ' ') LIKE ? OR (' ' || LOWER(p.search_text) || ' ') LIKE ? OR LOWER(COALESCE(s.code, '')) = ? OR LOWER(COALESCE(s.code, '')) LIKE ?)"
            );
            args.push(`% ${v} %`, `% ${v}-%`, v, `${v}-%`);
          }
          where.push(`(${stdOrParts.join(" OR ")})`);
          i += 1;
          continue;
        }

        // По артикулу (p.sku) ищем только если токен похож на артикул (el-... или >=5 цифр),
        // чтобы цифры стандарта вроде "975" не цепляли чужие товары с артикулом EL-102975
        const looksLikeSku = /^el[-_]?/i.test(token) || /^\d{5,}$/.test(token);
        if (looksLikeSku) {
          where.push("(p.search_text LIKE ? OR LOWER(p.name) LIKE ? OR LOWER(p.sku) LIKE ?)");
          const pat = `%${token}%`;
          args.push(pat, pat, pat);
          continue;
        }

        const synonyms = expandTokenSynonyms(token);
        if (synonyms.length > 1) {
          const orParts = synonyms.map(
            () => "(LOWER(p.search_text) LIKE ? OR LOWER(p.name) LIKE ? OR LOWER(COALESCE(s.code, '')) LIKE ?)"
          );
          where.push(`(${orParts.join(" OR ")})`);
          for (const syn of synonyms) {
            const pat = `%${syn}%`;
            args.push(pat, pat, pat);
          }
        } else {
          where.push("(p.search_text LIKE ? OR LOWER(p.name) LIKE ? OR LOWER(COALESCE(s.code, '')) LIKE ?)");
          const pat = `%${token}%`;
          args.push(pat, pat, pat);
        }
      }
    }
  }

  return { whereSql: where.join(" AND "), args };
}

/**
 * Возвращает отсортированный список фактически имеющихся в БД диаметров
 * под текущие условия поиска/категории (без учета выбранного диаметра).
 */
export function getAvailableDiameters(params: SearchProductsParams): string[] {
  const db = getDb();
  const { whereSql, args } = buildSearchWhereClause(params, { skipDiameter: true });
  const rows = db
    .prepare(
      `SELECT DISTINCT TRIM(p.diameter) AS dia
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN standards s ON s.id = p.standard_id
       WHERE ${whereSql} AND p.diameter IS NOT NULL AND TRIM(p.diameter) != ''`
    )
    .all(...args) as Array<{ dia: string }>;

  const uniqueMap = new Map<string, string>();
  for (const r of rows) {
    const norm = r.dia.trim().replace(/^м/i, "M").replace(/^m/i, "M");
    // Исключаем странные/мусорные значения, оставляем реальные размеры (M1..M100 или 1.6..50)
    if (!/^M?\d+(?:[.,]\d+)?$/i.test(norm)) continue;
    const key = norm.toUpperCase();
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, norm);
    }
  }

  return Array.from(uniqueMap.values())
    .sort((a, b) => {
      const na = Number.parseFloat(a.replace(/^[MМ]/i, "").replace(",", "."));
      const nb = Number.parseFloat(b.replace(/^[MМ]/i, "").replace(",", "."));
      if (na !== nb) return na - nb;
      return a.localeCompare(b);
    })
    .slice(0, 45);
}

/**
 * Продвинутый поиск витрины ELAR.GROUP:
 * поддерживает токены размеров (m12x50, 12x50), синонимы стандартов,
 * фильтр шкалы штангенциркуля, классы прочности, точную длину и высокопрочный крепеж.
 */
export function searchPublicProductsAdvanced(
  params: SearchProductsParams
): PublicProductDTO[] {
  const db = getDb();
  const safeLimit = Math.min(Math.max(params.limit ?? 40, 1), 120);
  const { whereSql, args } = buildSearchWhereClause(params);

  const stdPhrase = params.q ? extractStandardPhrase(params.q) : null;
  const qTokens = params.q ? normalizeSearchQuery(params.q) : [];
  const sizePair = extractSizeCandidate(qTokens);

  // Определяем одиночный диаметр в запросе ("шайба 12", "гайка м16"), не являющийся номером стандарта
  let singleDiaCandidate: string | null = null;
  if (!sizePair) {
    for (let i = 0; i < qTokens.length; i++) {
      const prev = i > 0 ? qTokens[i - 1] : "";
      if (prev === "din" || prev === "iso" || prev === "гост") continue;
      const m = qTokens[i].match(/^m?(\d+(?:[.,]\d+)?)$/i);
      if (m) {
        const num = Number.parseFloat(m[1].replace(",", "."));
        if (Number.isFinite(num) && num >= 2 && num <= 100) {
          singleDiaCandidate = `M${m[1].replace(",", ".")}`;
          break;
        }
      }
    }
  }

  const orderParts: string[] = [];
  const orderArgs: unknown[] = [];

  if (stdPhrase) {
    orderParts.push(`
      CASE
        WHEN REPLACE(LOWER(COALESCE(s.code, '')), 'ГОСТ', 'гост') = ? THEN 0
        WHEN REPLACE(LOWER(COALESCE(s.code, '')), 'ГОСТ', 'гост') LIKE ? THEN 1
        WHEN p.search_text LIKE ? THEN 2
        ELSE 3
      END ASC
    `);
    orderArgs.push(stdPhrase, `${stdPhrase}-%`, `%${stdPhrase}%`);
  }

  if (sizePair) {
    const lenNum = Number.parseFloat(sizePair.l);
    if (Number.isFinite(lenNum) && lenNum > 0) {
      orderParts.push(`
        CASE
          WHEN (UPPER(COALESCE(p.diameter, '')) IN (UPPER(?), UPPER(?)) AND ABS(COALESCE(p.length_mm, -1) - ?) < 0.05) THEN 0
          WHEN LOWER(p.search_text) LIKE ? THEN 1
          ELSE 2
        END ASC
      `);
      orderArgs.push(`M${sizePair.d}`, sizePair.d, lenNum, `%${sizePair.d}x${sizePair.l}%`);
    }
  } else if (singleDiaCandidate) {
    // Приоритет точного диаметра ("шайба 12" -> М12 выше чем М8 с покрытием "12 мкм")
    orderParts.push(`
      CASE
        WHEN UPPER(COALESCE(p.diameter, '')) IN (UPPER(?), UPPER(?)) THEN 0
        ELSE 1
      END ASC
    `);
    orderArgs.push(singleDiaCandidate, singleDiaCandidate.replace(/^M/i, ""));
  }

  // Когда стандарт явно не задан, базовые ходовые стандарты идут выше узкоспециализированной экзотики
  const commonStdPrioritySql = `
    CASE
      WHEN UPPER(COALESCE(s.code, '')) IN (
        'DIN 933', 'DIN 931', 'ГОСТ 7798-70', 'ГОСТ 7805-70',
        'DIN 934', 'ГОСТ 5915-70',
        'DIN 125', 'ГОСТ 11371-78', 'DIN 127', 'ГОСТ 6402-70',
        'DIN 975', 'DIN 912', 'DIN 7985', 'DIN 965'
      ) THEN 0
      WHEN UPPER(COALESCE(s.code, '')) IN (
        'DIN 9021', 'DIN 985', 'DIN 6921', 'DIN 6923', 'DIN 603',
        'DIN 7991', 'DIN 7380', 'DIN 976', 'ГОСТ Р 52644-2006'
      ) THEN 1
      ELSE 2
    END ASC
  `;

  const sortMode: CatalogSortBy = params.sortBy ?? "size_asc";
  if (sortMode === "stock_first") {
    orderParts.push(
      "CASE WHEN lomonosovQty > 0 THEN 0 ELSE 1 END ASC",
      "CASE WHEN p.diameter_mm IS NOT NULL THEN 0 ELSE 1 END ASC",
      "p.diameter_mm ASC",
      "COALESCE(p.length_mm, 0) ASC"
    );
    if (!stdPhrase && !params.standardQuery) {
      orderParts.push(commonStdPrioritySql);
    }
    orderParts.push("COALESCE(s.code, '') ASC", "p.price_per_piece_rub ASC");
  } else if (sortMode === "price_asc") {
    orderParts.push(
      "CASE WHEN p.price_per_piece_rub > 0 THEN p.price_per_piece_rub ELSE p.price_per_pack_rub / MAX(1, COALESCE(p.pack_pieces, 1)) END ASC",
      "CASE WHEN p.diameter_mm IS NOT NULL THEN 0 ELSE 1 END ASC",
      "p.diameter_mm ASC",
      "COALESCE(p.length_mm, 0) ASC"
    );
  } else {
    // Естественная сортировка от меньшего размера к большему (#14): М6х8 -> М6х10 -> М6х12...
    orderParts.push(
      "CASE WHEN p.diameter_mm IS NOT NULL THEN 0 ELSE 1 END ASC",
      "p.diameter_mm ASC",
      "COALESCE(p.length_mm, 0) ASC"
    );
    if (!stdPhrase && !params.standardQuery) {
      orderParts.push(commonStdPrioritySql);
    }
    orderParts.push(
      "COALESCE(s.code, '') ASC",
      "CASE WHEN lomonosovQty > 0 THEN 0 ELSE 1 END ASC",
      "p.price_per_piece_rub ASC"
    );
  }
  const orderBySql = orderParts.join(", ");

  const sql = `
    ${BASE_SELECT}
    WHERE ${whereSql}
    ORDER BY ${orderBySql}
    LIMIT ?
  `;
  args.push(...orderArgs, safeLimit);

  const rows = db.prepare(sql).all(...args) as RawProductRow[];
  return rows.map(mapProductRow);
}

function extractConstructiveSubtype(name: string): string {
  const l = name.toLowerCase().trim();
  const prefixes = [
    "болт мебельный",
    "болт откидной",
    "болт с фланцем",
    "болт высокопрочный",
    "рым-болт",
    "рым-гайка",
    "гайка-заклепка",
    "гайка корончатая",
    "гайка самоконтрящаяся",
    "гайка низкая",
    "гайка соединительная",
    "гайка колпачковая",
    "гайка с фланцем",
    "гайка-барашек",
    "шайба пружинная",
    "шайба увеличенная",
    "шайба усиленная",
    "шайба стопорная",
    "шайба контактная",
    "кольцо стопорное",
    "шайба плоская",
    "винт установочный",
    "сантехшпилька",
    "анкер регулируемый",
    "анкер забивной",
    "анкер клиновой",
    "анкер с гайкой",
    "анкер с кольцом",
    "анкер с крюком",
    "анкер потолочный",
    "анкер рамный",
    "анкер двухраспорный",
    "дюбель-гвоздь",
    "дюбель рамный",
    "заклепка вытяжная",
    "уголок крепежный",
    "пластина крепежная",
    "опора бруса",
    "скоба такелажная",
    "блок такелажный",
  ];
  for (const p of prefixes) {
    if (l.startsWith(p)) return p;
  }
  return l.split(/\s+/)[0] || "";
}

function detectFinishBucket(dto: PublicProductDTO): string {
  const n = dto.name.toLowerCase();
  if (/\ba4(?:-|\b)|а4(?:-|\b)/.test(n)) return "a4";
  if (/\ba2(?:-|\b)|а2(?:-|\b)|нерж/.test(n) || (dto.material || "").toLowerCase().includes("нерж")) return "a2";
  if (/латун/.test(n) || (dto.material || "").toLowerCase().includes("латун")) return "brass";
  if (/\bhdg\b|горяч/.test(n) || (dto.coating || "").toLowerCase().includes("горяч")) return "hdg";
  if (/\byzn\b|желт/.test(n) || (dto.coating || "").toLowerCase().includes("желт")) return "yzn";
  if (/\bzn\b|цинк/.test(n) || (dto.coating || "").toLowerCase().includes("цинк")) return "zn";
  if (/(?:^|\s)окс(?:\s|$)|оксид|фосф/.test(n)) return "ox";
  return "st";
}

/**
 * Подбор инженерно применимых аналогов по стандартам DIN <-> ГОСТ <-> ISO (#19)
 * с обязательной проверкой совместимости конструктива, материала, прочности и размера.
 */
export function findProductAnalogs(sku: string, limit = 8): PublicProductDTO[] {
  const db = getDb();
  const target = db
    .prepare(`${BASE_SELECT} WHERE p.sku = ? LIMIT 1`)
    .get(sku) as RawProductRow | undefined;

  if (!target) return [];

  const dto = mapProductRow(target);
  const targetSubtype = extractConstructiveSubtype(dto.name);
  const targetBucket = detectFinishBucket(dto);
  const targetStdNorm = (dto.standardCode || "").trim().toUpperCase();

  const whereParts: string[] = [
    "p.is_active = 1",
    "p.is_frozen = 0",
    "p.price_per_pack_rub > 0",
    "p.sku != ?",
  ];
  const args: unknown[] = [sku];

  if (target.categorySlug) {
    whereParts.push("c.slug = ?");
    args.push(target.categorySlug);
  }

  if (dto.diameter && dto.lengthMm) {
    const cleanDia = dto.diameter.trim().replace(/^[MМ]/i, "");
    whereParts.push("(UPPER(p.diameter) = UPPER(?) OR UPPER(p.diameter) = UPPER(?))");
    whereParts.push("ABS(p.length_mm - ?) < 0.05");
    args.push(`M${cleanDia}`, cleanDia, dto.lengthMm);
  } else if (dto.diameter) {
    const cleanDia = dto.diameter.trim().replace(/^[MМ]/i, "");
    whereParts.push("(UPPER(p.diameter) = UPPER(?) OR UPPER(p.diameter) = UPPER(?))");
    args.push(`M${cleanDia}`, cleanDia);
  }

  const candidateRows = db
    .prepare(
      `${BASE_SELECT}
       WHERE ${whereParts.join(" AND ")}
       LIMIT 160`
    )
    .all(...args) as RawProductRow[];

  const analogNorms = dto.analogCodes.map((a) => a.trim().toUpperCase());

  const scored: Array<{ item: PublicProductDTO; score: number }> = [];
  for (const row of candidateRows) {
    const cand = mapProductRow(row);
    const candSubtype = extractConstructiveSubtype(cand.name);

    // Запрет подмешивания несовместимого конструктива (мебельный болт != обычный болт, установочный винт != винт с головкой)
    const isCompatibleHexBolt =
      (targetSubtype === "болт" || targetSubtype === "болт высокопрочный") &&
      (candSubtype === "болт" || candSubtype === "болт высокопрочный");
    if (candSubtype !== targetSubtype && !isCompatibleHexBolt) {
      continue;
    }

    const candStd = (cand.standardCode || "").trim().toUpperCase();
    const isListedAnalogStd =
      candStd.length > 0 &&
      analogNorms.some(
        (an) =>
          candStd === an ||
          candStd.startsWith(`${an}-`) ||
          an.startsWith(`${candStd}-`)
      );

    // Если у позиции заданы стандарты-аналоги, не показываем случайные чужие стандарты (например потайной винт DIN 965 к цилиндрическому DIN 912)
    const isSameStdAltFinish = targetStdNorm.length > 0 && candStd === targetStdNorm;
    if (analogNorms.length > 0 && !isListedAnalogStd && !isSameStdAltFinish) {
      continue;
    }

    let score = 0;
    if (isListedAnalogStd) score += 100;
    else if (isSameStdAltFinish) score += 30;

    const candBucket = detectFinishBucket(cand);
    const targetIsStainless = targetBucket === "a2" || targetBucket === "a4";
    const candIsStainless = candBucket === "a2" || candBucket === "a4";

    if (candBucket === targetBucket) {
      score += 55;
    } else if (targetIsStainless && candIsStainless) {
      score += 35;
    } else if (targetIsStainless !== candIsStainless || (targetBucket === "brass") !== (candBucket === "brass")) {
      // Нержавейку/латунь не подменяем черной сталью без крайней нужды
      score -= 45;
    }

    if (dto.strengthClass && cand.strengthClass) {
      const scA = dto.strengthClass.replace(",", ".");
      const scB = cand.strengthClass.replace(",", ".");
      if (scA === scB) score += 35;
      else if (dto.isHighStrength && !cand.isHighStrength) score -= 35;
    } else if (dto.isHighStrength === cand.isHighStrength) {
      score += 15;
    }

    if (cand.lomonosovQty > 0) score += 12;
    else if (cand.remoteInStock) score += 4;

    if (score > 0) {
      scored.push({ item: cand, score });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.item.pricePerPieceRub - b.item.pricePerPieceRub;
  });

  return scored.slice(0, limit).map((s) => s.item);
}

/**
 * Возвращает живые автоподсказки для полей ручного ввода фильтров («Свой...») (#12).
 */
export function getFilterSuggestions(
  params: SearchProductsParams
): FilterSuggestionsDTO {
  const db = getDb();
  const baseWhere: string[] = [
    "p.is_active = 1",
    "p.is_frozen = 0",
    "p.price_per_pack_rub > 0",
  ];
  const args: unknown[] = [];

  if (params.categorySlug && params.categorySlug !== "all") {
    baseWhere.push("c.slug = ?");
    args.push(params.categorySlug);
  }
  if (params.onlyLocalStock) {
    baseWhere.push(
      "EXISTS (SELECT 1 FROM warehouse_stock ws WHERE ws.product_id = p.id AND ws.qty_available > 0)"
    );
  }
  const whereSql = baseWhere.join(" AND ");

  const stdRows = db
    .prepare(
      `SELECT s.code, COUNT(p.id) AS cnt
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       JOIN standards s ON s.id = p.standard_id
       WHERE ${whereSql} AND s.code IS NOT NULL AND TRIM(s.code) != ''
       GROUP BY s.code
       ORDER BY cnt DESC
       LIMIT 40`
    )
    .all(...args) as Array<{ code: string; cnt: number }>;

  const lenArgs = [...args];
  let lenWhere = whereSql;
  if (params.diameter && params.diameter !== "all") {
    const cleanDia = params.diameter.trim().replace(/^[MМ]/i, "");
    lenWhere += " AND (UPPER(p.diameter) = UPPER(?) OR UPPER(p.diameter) = UPPER(?))";
    lenArgs.push(`M${cleanDia}`, cleanDia);
  }
  const lenRows = db
    .prepare(
      `SELECT DISTINCT p.length_mm AS len
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${lenWhere} AND p.length_mm IS NOT NULL AND p.length_mm > 0
       ORDER BY p.length_mm ASC
       LIMIT 60`
    )
    .all(...lenArgs) as Array<{ len: number }>;

  const scRows = db
    .prepare(
      `SELECT DISTINCT TRIM(p.strength_class) AS sc
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE ${whereSql} AND p.strength_class IS NOT NULL AND TRIM(p.strength_class) != ''
       LIMIT 25`
    )
    .all(...args) as Array<{ sc: string }>;

  return {
    standards: stdRows.map((r) => r.code),
    lengths: lenRows.map((r) => r.len),
    materials: [
      "Сталь",
      "A2 (нерж. AISI 304)",
      "A4 (кислот. AISI 316)",
      "Латунь",
      "40Х",
      "09Г2С",
      "Алюминий",
      "Медь",
      "Полиамид",
    ],
    coatings: [
      "Цинк (Zn)",
      "Горячий цинк (HDG)",
      "Желтый цинк (YZN)",
      "Цинк-ламель (flZn)",
      "Оксидированный (Окс)",
      "Фосфатированный (Фосф)",
      "Кровельный RAL",
      "Без покрытия (St)",
    ],
    strengthClasses: Array.from(
      new Set([
        ...scRows.map((r) => r.sc),
        "4.8",
        "5.8",
        "8.8",
        "10.9",
        "12.9",
        "A2-70",
        "A4-80",
        "200HV",
      ])
    ).slice(0, 24),
  };
}

export interface MatrixStandardOption {
  code: string;
  count: number;
}

export interface SizeMatrixDTO {
  availableStandards: MatrixStandardOption[];
  diameters: string[];
  lengths: number[];
  cells: Record<string, PublicProductDTO[]>;
  totalMatched: number;
}

function parseDiameterNumeric(d: string): number {
  const num = Number.parseFloat(d.replace(/[^0-9.,]/g, "").replace(",", "."));
  return Number.isFinite(num) ? num : 9999;
}

/**
 * Данные для интерактивной «Шахматки размеров» (Диаметр x Длина).
 */
export function getSizeMatrixData(params: {
  categorySlug?: string;
  standardCode?: string;
  highStrengthOnly?: boolean;
}): SizeMatrixDTO {
  const db = getDb();

  const stdWhere: string[] = [
    "p.is_active = 1",
    "p.is_frozen = 0",
    "p.price_per_pack_rub > 0",
    "p.diameter IS NOT NULL",
    "p.length_mm IS NOT NULL",
    "s.code IS NOT NULL",
  ];
  const stdArgs: unknown[] = [];

  if (params.categorySlug && params.categorySlug !== "all") {
    stdWhere.push("c.slug = ?");
    stdArgs.push(params.categorySlug);
  }
  if (params.highStrengthOnly) {
    stdWhere.push("p.is_high_strength = 1");
  }

  const availableStandards = db
    .prepare(
      `SELECT s.code, COUNT(p.id) AS count
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN standards s ON s.id = p.standard_id
       WHERE ${stdWhere.join(" AND ")}
       GROUP BY s.code
       ORDER BY count DESC
       LIMIT 18`
    )
    .all(...stdArgs) as MatrixStandardOption[];

  const prodWhere: string[] = [
    "p.is_active = 1",
    "p.is_frozen = 0",
    "p.price_per_pack_rub > 0",
    "p.diameter IS NOT NULL",
    "p.length_mm IS NOT NULL",
  ];
  const prodArgs: unknown[] = [];

  if (params.categorySlug && params.categorySlug !== "all") {
    prodWhere.push("c.slug = ?");
    prodArgs.push(params.categorySlug);
  }
  if (params.standardCode && params.standardCode !== "all") {
    prodWhere.push("s.code = ?");
    prodArgs.push(params.standardCode);
  }
  if (params.highStrengthOnly) {
    prodWhere.push("p.is_high_strength = 1");
  }

  const rows = db
    .prepare(
      `${BASE_SELECT}
       WHERE ${prodWhere.join(" AND ")}
       ORDER BY p.price_per_pack_rub ASC
       LIMIT 600`
    )
    .all(...prodArgs) as RawProductRow[];

  const diameterSet = new Set<string>();
  const lengthSet = new Set<number>();
  const cells: Record<string, PublicProductDTO[]> = {};

  for (const r of rows) {
    const dto = mapProductRow(r);
    if (!dto.diameter || !dto.lengthMm) continue;
    const dia = dto.diameter.toUpperCase();
    const len = dto.lengthMm;

    diameterSet.add(dia);
    lengthSet.add(len);
    const key = `${dia}|${len}`;
    if (!cells[key]) cells[key] = [];
    if (cells[key].length < 6) {
      cells[key].push(dto);
    }
  }

  const diameters = Array.from(diameterSet)
    .sort((a, b) => parseDiameterNumeric(a) - parseDiameterNumeric(b))
    .slice(0, 22);
  const lengths = Array.from(lengthSet)
    .sort((a, b) => a - b)
    .slice(0, 24);

  return {
    availableStandards,
    diameters,
    lengths,
    cells,
    totalMatched: rows.length,
  };
}

/**
 * Получает одну публичную карточку товара по slug для SEO, Яндекс.Товаров и Директа.
 */
export function getPublicProductBySlug(slug: string): PublicProductDTO | null {
  const db = getDb();
  const row = db
    .prepare(
      `${BASE_SELECT}
       WHERE p.slug = ? AND p.is_active = 1 AND p.is_frozen = 0 AND p.price_per_pack_rub > 0
       LIMIT 1`
    )
    .get(slug) as RawProductRow | undefined;

  return row ? mapProductRow(row) : null;
}

export interface CalculatorCascadeOptionsDTO {
  categories: PublicCategoryDTO[];
  standards: string[];
  diameters: string[];
  lengths: number[];
}

/**
 * Каскадные опции для инженерного калькулятора (Категория -> Стандарт -> Диаметр -> Длина).
 */
export function getCalculatorCascadeOptions(params: {
  categorySlug?: string;
  standardCode?: string;
  diameter?: string;
}): CalculatorCascadeOptionsDTO {
  const db = getDb();
  const categories = getPublicCategories().slice(0, 20);

  const stdWhere: string[] = [
    "p.is_active = 1",
    "p.is_frozen = 0",
    "p.price_per_pack_rub > 0",
    "s.code IS NOT NULL",
    "TRIM(s.code) != ''",
  ];
  const stdArgs: unknown[] = [];
  if (params.categorySlug && params.categorySlug !== "all") {
    stdWhere.push("c.slug = ?");
    stdArgs.push(params.categorySlug);
  }

  const stdRows = db
    .prepare(
      `SELECT s.code AS code, COUNT(*) AS cnt
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN standards s ON s.id = p.standard_id
       WHERE ${stdWhere.join(" AND ")}
       GROUP BY s.code
       ORDER BY cnt DESC, s.code ASC
       LIMIT 60`
    )
    .all(...stdArgs) as Array<{ code: string; cnt: number }>;

  const diameters = getAvailableDiameters({
    categorySlug: params.categorySlug && params.categorySlug !== "all" ? params.categorySlug : undefined,
    standardQuery: params.standardCode && params.standardCode !== "all" ? params.standardCode : undefined,
  });

  const lenWhere: string[] = [
    "p.is_active = 1",
    "p.is_frozen = 0",
    "p.price_per_pack_rub > 0",
    "p.length_mm IS NOT NULL",
    "p.length_mm > 0",
  ];
  const lenArgs: unknown[] = [];
  if (params.categorySlug && params.categorySlug !== "all") {
    lenWhere.push("c.slug = ?");
    lenArgs.push(params.categorySlug);
  }
  if (params.standardCode && params.standardCode !== "all") {
    lenWhere.push("REPLACE(LOWER(COALESCE(s.code, '')), 'ГОСТ', 'гост') = ?");
    lenArgs.push(params.standardCode.trim().toLowerCase());
  }
  if (params.diameter && params.diameter !== "all") {
    const cleanDia = params.diameter.trim().replace(/^[MМ]/i, "");
    lenWhere.push("(UPPER(p.diameter) = UPPER(?) OR UPPER(p.diameter) = UPPER(?))");
    lenArgs.push(`M${cleanDia}`, cleanDia);
  }

  const lenRows = db
    .prepare(
      `SELECT DISTINCT p.length_mm AS len
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN standards s ON s.id = p.standard_id
       WHERE ${lenWhere.join(" AND ")}
       ORDER BY p.length_mm ASC
       LIMIT 60`
    )
    .all(...lenArgs) as Array<{ len: number }>;

  return {
    categories,
    standards: stdRows.map((r) => r.code),
    diameters,
    lengths: lenRows.map((r) => r.len),
  };
}
