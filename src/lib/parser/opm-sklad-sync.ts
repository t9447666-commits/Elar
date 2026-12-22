import fs from "node:fs";
import path from "node:path";
import { closeDb, getDb } from "../db";
import { initializeSchema } from "../db/schema";
import { recalculateLowestMarketPrices } from "../pricing/price-engine";
import { canonizeToElarStandard } from "./elar-naming-canonizer";
import {
  getAnalogCodes,
  parseFastenerAttributes,
} from "./fastener-normalizer";

function loadLocalEnv(): void {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed
      .slice(eqIdx + 1)
      .trim()
      .replace(/^["']|["']$/g, "")
      .replace(/[\u200B-\u200D\uFEFF]/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/&#039;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function parsePriceNumber(raw: string): number {
  const cleaned = raw
    .replace(/<[^>]+>/g, " ")
    .replace(/[^\d.,]/g, "")
    .replace(",", ".");
  const val = Number.parseFloat(cleaned);
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function slugify(input: string): string {
  const map: Record<string, string> = {
    а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh",
    з: "z", и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o",
    п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c",
    ч: "ch", ш: "sh", щ: "sch", ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
  };
  return input
    .toLowerCase()
    .split("")
    .map((ch) => map[ch] ?? ch)
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 85);
}

function deterministicDiscountPercent(seedStr: string): number {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  // От 1.1% до 2.9% с шагом 0.1%
  const step = hash % 19;
  return Math.round((1.1 + step * 0.1) * 10) / 10;
}

interface ParsedOpmRow {
  opmId: string;
  rawName: string;
  packPieces: number;
  piecePriceRub: number;
  packPriceRub: number;
  spbStockPieces: number;
  mskStockPieces: number;
  totalStockPieces: number;
}

function parseOpmGridHtml(html: string): {
  totalCount: number;
  rows: ParsedOpmRow[];
} {
  let totalCount = 0;
  const countMatch = /из\s+(\d+)\s+всего/i.exec(html);
  if (countMatch) {
    totalCount = Number.parseInt(countMatch[1], 10) || 0;
  }

  const chunks = html.split(/class="ps_product_checkbox"/i);
  if (chunks.length <= 1) {
    return { totalCount, rows: [] };
  }

  const rows: ParsedOpmRow[] = [];
  for (let i = 1; i < chunks.length; i += 1) {
    const block = chunks[i];
    const idMatch = /value="(\d+)"/.exec(block);
    const nameMatch =
      /<span\s+class="ps__product-link"[^>]*>([\s\S]*?)<\/span>/i.exec(block);
    if (!idMatch || !nameMatch) continue;

    const opmId = idMatch[1];
    const rawName = decodeHtmlEntities(
      nameMatch[1].replace(/<[^>]+>/g, " ")
    );

    const isThousandUnit = /\[\s*тыс\.?\s*шт\.?\s*\]/i.test(rawName);
    const isKgUnit = /\[\s*кг\.?\s*\]/i.test(rawName);
    // Штучно-упаковочный контур: весовые [кг] позиции ОПМ без штучной кратности пропускаем, чтобы не искажать цену за шт
    if (isKgUnit) continue;

    const unitMultiplier = isThousandUnit ? 1000 : 1;

    const packMatch =
      /class="ps__col\s+ps__col--pack"[^>]*>([\s\S]*?)<\/div>/i.exec(block);
    const rawPackFloat = packMatch ? parsePriceNumber(packMatch[1]) : 0;
    const packPieces = Math.max(
      1,
      rawPackFloat > 0 ? Math.round(rawPackFloat * unitMultiplier) : unitMultiplier
    );

    const priceColMatch =
      /class="ps__col\s+ps__col--price"[^>]*data-label="([^"]*)"[^>]*>([\s\S]*?)<\/div>/i.exec(
        block
      );
    let piecePriceRub = 0;
    if (priceColMatch) {
      const label = priceColMatch[1].toLowerCase();
      const val = parsePriceNumber(priceColMatch[2]);
      if (val > 0) {
        const div =
          isThousandUnit || label.includes("1000") || label.includes("тыс")
            ? 1000
            : 1;
        piecePriceRub = val / div;
      }
    }

    const packPriceMatch =
      /class="ps__col\s+ps__col--packprice"[^>]*>([\s\S]*?)<\/div>/i.exec(
        block
      );
    let packPriceRub = packPriceMatch
      ? parsePriceNumber(packPriceMatch[1])
      : 0;

    if (piecePriceRub <= 0 && packPriceRub > 0) {
      piecePriceRub = packPriceRub / packPieces;
    } else if (packPriceRub <= 0 && piecePriceRub > 0) {
      packPriceRub = Math.round(piecePriceRub * packPieces * 100) / 100;
    }

    if (piecePriceRub <= 0) continue;

    // Извлекаем остатки по СПб и МСК из таблицы .ps__stock-table
    let spbStockPieces = 0;
    let mskStockPieces = 0;
    const stockTrMatches = block.matchAll(
      /<tr[^>]*>\s*<td>([^<]+)<\/td>\s*<td>([^<]+)<\/td>\s*<\/tr>/gi
    );
    for (const tr of stockTrMatches) {
      const whName = tr[1].toLowerCase();
      const qtyFloat = parsePriceNumber(tr[2]);
      const qty = Math.round(qtyFloat * unitMultiplier);
      if (whName.includes("спб")) {
        spbStockPieces += qty;
      } else if (whName.includes("мск")) {
        mskStockPieces += qty;
      }
    }

    const totalQtyMatch =
      /<span\s+class="ps__stock-qty"[^>]*>([\s\S]*?)<\/span>/i.exec(block);
    const totalStockPieces =
      (totalQtyMatch
        ? Math.round(parsePriceNumber(totalQtyMatch[1]) * unitMultiplier)
        : 0) || spbStockPieces + mskStockPieces;

    rows.push({
      opmId,
      rawName,
      packPieces,
      piecePriceRub,
      packPriceRub,
      spbStockPieces,
      mskStockPieces,
      totalStockPieces,
    });
  }

  return { totalCount, rows };
}

async function authenticateOpmSession(
  baseUrl: string,
  login: string,
  password: string
): Promise<string> {
  const cookieJar = new Map<string, string>();

  const absorbCookies = (res: Response) => {
    const setCookies =
      typeof res.headers.getSetCookie === "function"
        ? res.headers.getSetCookie()
        : [];
    for (const raw of setCookies) {
      const firstPart = raw.split(";")[0];
      const eq = firstPart.indexOf("=");
      if (eq > 0) {
        cookieJar.set(
          firstPart.slice(0, eq).trim(),
          firstPart.slice(eq + 1).trim()
        );
      }
    }
  };

  const buildCookieHeader = () =>
    Array.from(cookieJar.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join("; ");

  // 1. Получаем стартовую сессию
  const initRes = await fetch(`${baseUrl}/auth.php`, {
    method: "GET",
    redirect: "manual",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
  });
  absorbCookies(initRes);

  // 2. Отправляем POST авторизации
  const body = new URLSearchParams({
    AUTH_FORM: "Y",
    TYPE: "AUTH",
    USER_CODE: "",
    USER_LOGIN: login,
    USER_PASSWORD: password,
  });

  let loginRes = await fetch(`${baseUrl}/auth.php?login=yes`, {
    method: "POST",
    redirect: "manual",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Cookie: buildCookieHeader(),
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    },
    body: body.toString(),
  });
  absorbCookies(loginRes);

  // Следуем за редиректом после успешного входа
  let hops = 0;
  while (
    loginRes.status >= 300 &&
    loginRes.status < 400 &&
    loginRes.headers.get("location") &&
    hops < 4
  ) {
    hops += 1;
    const nextLoc = new URL(
      loginRes.headers.get("location")!,
      baseUrl
    ).toString();
    loginRes = await fetch(nextLoc, {
      method: "GET",
      redirect: "manual",
      headers: {
        Cookie: buildCookieHeader(),
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
    });
    absorbCookies(loginRes);
  }

  const checkHtml = await loginRes.text();
  if (!/logout=yes/i.test(checkHtml)) {
    throw new Error(
      "Не удалось авторизоваться на sklad.opm.ru (проверьте OPM_SKLAD_LOGIN и OPM_SKLAD_PASSWORD в .env)"
    );
  }

  return buildCookieHeader();
}

const PRIORITY_OPM_STANDARDS = [
  "933",
  "931",
  "934",
  "985",
  "125",
  "127",
  "9021",
  "975",
  "976",
  "912",
  "7991",
  "7985",
  "603",
  "6921",
  "6923",
  "1587",
  "6334",
  "7504",
  "7981",
  "571",
];

function detectCategoryId(
  canonicalName: string,
  categories: Array<{ id: number; slug: string; name: string }>
): number | null {
  const l = canonicalName.toLowerCase();
  const findByPattern = (rx: RegExp) =>
    categories.find((c) => rx.test(c.slug) || rx.test(c.name.toLowerCase()))
      ?.id ?? null;

  if (/^шпильк|^штанг/.test(l)) return findByPattern(/shpil|шпильк/);
  if (/^гайк|^рым-гайк/.test(l)) return findByPattern(/gajk|гайк/);
  if (/^шайб/.test(l)) return findByPattern(/shajb|шайб/);
  if (/^саморез|^шуруп/.test(l)) return findByPattern(/samorez|shurup|саморез/);
  if (/^винт/.test(l)) return findByPattern(/vint|винт/);
  if (/^анкер|^дюбел/.test(l)) return findByPattern(/anker|dyubel|анкер/);
  if (/^болт|^рым-болт/.test(l)) return findByPattern(/bolt|болт/);
  return categories[0]?.id ?? null;
}

export interface OpmSyncSummary {
  standardsScanned: number;
  fetchedRows: number;
  matchedExistingSkus: number;
  newSkusAdded: number;
  rejectedByCanonizer: number;
  repricedProducts: number;
}

export async function runOpmSkladSync(options?: {
  standards?: string[];
  maxPagesPerStandard?: number;
}): Promise<OpmSyncSummary> {
  loadLocalEnv();

  const baseUrl = (
    process.env.OPM_SKLAD_URL || "https://sklad.opm.ru"
  ).replace(/\/index\.php.*$/i, "").replace(/\/+$/, "");
  const login = process.env.OPM_SKLAD_LOGIN || "";
  const password = process.env.OPM_SKLAD_PASSWORD || "";

  if (!login || !password) {
    throw new Error(
      "Отсутствуют OPM_SKLAD_LOGIN / OPM_SKLAD_PASSWORD в локальном .env"
    );
  }

  const db = getDb();
  initializeSchema(db);

  const opmComp = db
    .prepare("SELECT id FROM competitors WHERE code = 'opm' LIMIT 1")
    .get() as { id: number } | undefined;
  if (!opmComp) {
    throw new Error("Поставщик 'opm' не найден в таблице competitors");
  }

  console.log(`🔐 Авторизация в B2B Онлайн-Складе ОПМ (${baseUrl})...`);
  const cookieHeader = await authenticateOpmSession(baseUrl, login, password);
  console.log("✅ Авторизация ОПМ успешна.");

  const categories = db
    .prepare("SELECT id, slug, name FROM categories WHERE is_active = 1")
    .all() as Array<{ id: number; slug: string; name: string }>;

  const standardsMap = new Map<string, number>();
  for (const s of db
    .prepare("SELECT id, code FROM standards")
    .all() as Array<{ id: number; code: string }>) {
    standardsMap.set(s.code.toUpperCase(), s.id);
  }

  const ensureStandardId = (stdCode: string | null): number | null => {
    if (!stdCode) return null;
    const norm = stdCode.trim().toUpperCase().replace(/\s+/g, " ");
    const existing = standardsMap.get(norm);
    if (existing) return existing;

    const stdType: "DIN" | "GOST" | "ISO" | "OTHER" = norm.startsWith("DIN")
      ? "DIN"
      : norm.startsWith("ГОСТ")
        ? "GOST"
        : norm.startsWith("ISO")
          ? "ISO"
          : "OTHER";
    const analogs = JSON.stringify(getAnalogCodes(norm));
    const info = db
      .prepare(
        `INSERT INTO standards (code, standard_type, title, analog_codes)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(code) DO UPDATE SET title = standards.title
         RETURNING id`
      )
      .get(norm, stdType, norm, analogs) as { id: number };
    standardsMap.set(norm, info.id);
    return info.id;
  };

  // Индекс существующих товаров по каноническому названию и supplier_sku_map
  const productByName = new Map<
    string,
    { id: number; packPieces: number }
  >();
  for (const p of db
    .prepare(
      "SELECT id, name, pack_pieces AS packPieces FROM products WHERE is_active = 1"
    )
    .all() as Array<{ id: number; name: string; packPieces: number }>) {
    productByName.set(p.name.toLowerCase(), {
      id: p.id,
      packPieces: Math.max(1, p.packPieces || 1),
    });
  }

  const productByOpmId = new Map<
    string,
    { id: number; packPieces: number }
  >();
  for (const m of db
    .prepare(
      `SELECT m.supplier_sku AS opmId, p.id, p.pack_pieces AS packPieces
       FROM supplier_sku_map m
       JOIN products p ON p.id = m.product_id
       WHERE m.supplier_code = 'opm' AND p.is_active = 1`
    )
    .all() as Array<{ opmId: string; id: number; packPieces: number }>) {
    productByOpmId.set(m.opmId, {
      id: m.id,
      packPieces: Math.max(1, m.packPieces || 1),
    });
  }

  const upsertOfferStmt = db.prepare(`
    INSERT INTO competitor_offers (
      product_id, competitor_id, price_rub, in_stock, stock_qty_text, source_url, fetched_at
    ) VALUES (
      @productId, @competitorId, @priceRub, 1, @stockQtyText, @sourceUrl, datetime('now')
    )
    ON CONFLICT(product_id, competitor_id) DO UPDATE SET
      price_rub = excluded.price_rub,
      in_stock = 1,
      stock_qty_text = excluded.stock_qty_text,
      source_url = excluded.source_url,
      fetched_at = datetime('now')
  `);

  const upsertSkuMapStmt = db.prepare(`
    INSERT INTO supplier_sku_map (product_id, supplier_code, supplier_sku, supplier_raw_name, updated_at)
    VALUES (@productId, 'opm', @supplierSku, @rawName, datetime('now'))
    ON CONFLICT(supplier_code, supplier_sku) DO UPDATE SET
      product_id = excluded.product_id,
      supplier_raw_name = excluded.supplier_raw_name,
      updated_at = datetime('now')
  `);

  const insertProductStmt = db.prepare(`
    INSERT INTO products (
      sku, slug, category_id, standard_id, name, search_text,
      diameter, length_mm, strength_class, hardness, is_high_strength,
      coating, material, unit, sell_by_pack, pack_qty, pack_pieces,
      benchmark_price_rub, benchmark_in_stock, discount_percent,
      storefront_price_rub, price_per_pack_rub, price_per_piece_rub,
      benchmark_url, is_active
    ) VALUES (
      @sku, @slug, @categoryId, @standardId, @name, @searchText,
      @diameter, @lengthMm, @strengthClass, @hardness, @isHighStrength,
      @coating, @material, 'уп', 1, @packPieces, @packPieces,
      0, 1, @discountPercent,
      @storefrontPackRub, @storefrontPackRub, @storefrontPieceRub,
      @benchmarkUrl, 1
    )
  `);

  const finalizeNewSkuStmt = db.prepare(`
    UPDATE products
    SET sku = @sku, slug = @slug, search_text = @searchText
    WHERE id = @id
  `);

  const standardsToScan = options?.standards ?? PRIORITY_OPM_STANDARDS;
  const maxPagesPerStd = options?.maxPagesPerStandard ?? 2;

  let fetchedRows = 0;
  let matchedExistingSkus = 0;
  let newSkusAdded = 0;
  let rejectedByCanonizer = 0;

  for (const stdNum of standardsToScan) {
    let page = 1;
    let maxPagesForCurrent = maxPagesPerStd;

    while (page <= maxPagesForCurrent) {
      const searchUrl = `${baseUrl}/index.php?standart=${encodeURIComponent(
        stdNum
      )}&in_stock=1&show=1&pager=100&curpageno=${page}`;

      const res = await fetch(searchUrl, {
        method: "GET",
        headers: {
          Cookie: cookieHeader,
          "User-Agent":
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        },
      });

      if (!res.ok) break;
      const html = await res.text();
      const parsed = parseOpmGridHtml(html);
      if (parsed.rows.length === 0) break;

      if (parsed.totalCount > 0) {
        const totalPages = Math.ceil(parsed.totalCount / 100);
        maxPagesForCurrent = Math.min(maxPagesPerStd, totalPages);
      }

      const txBatch = db.transaction(() => {
        for (const r of parsed.rows) {
          fetchedRows += 1;

          // Отсекаем дюймовые позиции UNC/UNF на старте, если не распознан метрический профиль, либо даем канонизатору решить
          const explicitStdMatch =
            /(?:DIN|ISO|ГОСТ(?:\s*Р)?)\s*\d{2,6}(?:-\d{2,4})?/i.exec(
              r.rawName
            );
          const stdLabel = explicitStdMatch
            ? explicitStdMatch[0].toUpperCase().replace(/\s+/g, " ")
            : `DIN ${stdNum}`;

          const attrs = parseFastenerAttributes(r.rawName, stdLabel);
          const canon = canonizeToElarStandard({
            rawName: r.rawName,
            standardCode: stdLabel,
            diameter: attrs.diameter,
            lengthMm: attrs.lengthMm,
            strengthClass: attrs.strengthClass,
            hardness: attrs.hardness,
            coating: attrs.coating,
            material: attrs.material,
          });

          if (!canon.ok || !attrs.diameter) {
            rejectedByCanonizer += 1;
            continue;
          }

          const stockLabelParts: string[] = [];
          if (r.spbStockPieces > 0) {
            stockLabelParts.push(
              `СПб: ${r.spbStockPieces.toLocaleString("ru-RU")} шт`
            );
          }
          if (r.mskStockPieces > 0) {
            stockLabelParts.push(
              `МСК: ${r.mskStockPieces.toLocaleString("ru-RU")} шт`
            );
          }
          if (stockLabelParts.length === 0 && r.totalStockPieces > 0) {
            stockLabelParts.push(
              `В наличии: ${r.totalStockPieces.toLocaleString("ru-RU")} шт`
            );
          }
          stockLabelParts.push(`фас. ${r.packPieces} шт`);
          const stockQtyText = stockLabelParts.join(" | ");

          const existing =
            productByOpmId.get(r.opmId) ??
            productByName.get(canon.canonicalName.toLowerCase());

          if (existing) {
            const equivPackPrice =
              Math.round(r.piecePriceRub * existing.packPieces * 100) / 100;
            if (equivPackPrice > 0) {
              upsertOfferStmt.run({
                productId: existing.id,
                competitorId: opmComp.id,
                priceRub: equivPackPrice,
                stockQtyText,
                sourceUrl: `${baseUrl}/index.php?standart=${encodeURIComponent(
                  stdNum
                )}&in_stock=1&show=1`,
              });
              upsertSkuMapStmt.run({
                productId: existing.id,
                supplierSku: r.opmId,
                rawName: r.rawName,
              });
              productByOpmId.set(r.opmId, existing);
              matchedExistingSkus += 1;
            }
          } else {
            // Расширяем матрицу ЭЛАР новой канонизированной позицией (расчет от общего прайса ОПМ, а не от дилерской цены Лерчика)
            const disc = deterministicDiscountPercent(`opm-${r.opmId}`);
            const opmPackRub =
              Math.round(r.piecePriceRub * r.packPieces * 100) / 100;
            const opmGeneralPackRub = Math.round(opmPackRub * 1.25 * 100) / 100;
            const elarPackRub = Math.max(
              0.01,
              Math.round(opmGeneralPackRub * (1 - disc / 100) * 100) / 100
            );
            const elarPieceRub =
              Math.round((elarPackRub / r.packPieces) * 10000) / 10000;

            const categoryId = detectCategoryId(canon.canonicalName, categories);
            const standardId = ensureStandardId(stdLabel);
            const tempSku = `TMP-OPM-${r.opmId}-${Date.now()}`;
            const tempSlug = `tmp-opm-${r.opmId}-${Date.now()}`;

            const info = insertProductStmt.run({
              sku: tempSku,
              slug: tempSlug,
              categoryId,
              standardId,
              name: canon.canonicalName,
              searchText: "",
              diameter: attrs.diameter,
              lengthMm: attrs.lengthMm,
              strengthClass: attrs.strengthClass,
              hardness: attrs.hardness,
              isHighStrength: attrs.isHighStrength ? 1 : 0,
              coating: attrs.coating,
              material: attrs.material,
              packPieces: r.packPieces,
              discountPercent: disc,
              storefrontPackRub: elarPackRub,
              storefrontPieceRub: elarPieceRub,
              benchmarkUrl: null,
            });

            const newId = Number(info.lastInsertRowid);
            const elarSku = `EL-${String(newId).padStart(6, "0")}`;
            const finalSlug = `${slugify(canon.canonicalName)}-${elarSku.toLowerCase()}`;
            const analogs = getAnalogCodes(stdLabel);
            const searchText = [
              elarSku,
              canon.canonicalName,
              stdLabel,
              analogs.join(" "),
              attrs.diameter ?? "",
              attrs.diameter && attrs.lengthMm
                ? `${attrs.diameter}x${attrs.lengthMm}`
                : "",
              attrs.strengthClass ?? "",
              attrs.hardness ?? "",
              attrs.isHighStrength ? "высокопрочный" : "",
            ]
              .join(" ")
              .toLowerCase()
              .replace(/х/g, "x")
              .replace(/м(?=\d)/g, "m")
              .replace(/\s+/g, " ")
              .trim();

            finalizeNewSkuStmt.run({
              id: newId,
              sku: elarSku,
              slug: finalSlug,
              searchText,
            });

            upsertOfferStmt.run({
              productId: newId,
              competitorId: opmComp.id,
              priceRub: opmPackRub,
              stockQtyText,
              sourceUrl: `${baseUrl}/index.php?standart=${encodeURIComponent(
                stdNum
              )}&in_stock=1&show=1`,
            });

            upsertSkuMapStmt.run({
              productId: newId,
              supplierSku: r.opmId,
              rawName: r.rawName,
            });

            const entry = { id: newId, packPieces: r.packPieces };
            productByName.set(canon.canonicalName.toLowerCase(), entry);
            productByOpmId.set(r.opmId, entry);
            newSkusAdded += 1;
          }
        }
      });

      txBatch();
      page += 1;
      // Вежливая пауза 250 мс между запросами к B2B-порталу
      await new Promise((resolve) => setTimeout(resolve, 250));
    }
  }

  const recalc = recalculateLowestMarketPrices();

  db.prepare(
    `INSERT INTO price_engine_logs (event_type, message, details_json)
     VALUES ('SYNC', ?, ?)`
  ).run(
    `Синхронизация B2B Онлайн-Склада ОПМ: строк=${fetchedRows}, совпало=${matchedExistingSkus}, новых SKU=${newSkusAdded}, пересчитано цен=${recalc.repricedProducts}`,
    JSON.stringify({
      standardsScanned: standardsToScan.length,
      fetchedRows,
      matchedExistingSkus,
      newSkusAdded,
      rejectedByCanonizer,
      recalc,
    })
  );

  return {
    standardsScanned: standardsToScan.length,
    fetchedRows,
    matchedExistingSkus,
    newSkusAdded,
    rejectedByCanonizer,
    repricedProducts: recalc.repricedProducts,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pagesArg = process.argv.find((a) => a.startsWith("--pages="));
  const maxPages = pagesArg
    ? Math.max(1, Number.parseInt(pagesArg.split("=")[1], 10) || 2)
    : 2;

  runOpmSkladSync({ maxPagesPerStandard: maxPages })
    .then((summary) => {
      console.log("📊 Итоги синхронизации B2B Онлайн-Склада ОПМ:", summary);
      closeDb();
    })
    .catch((err) => {
      console.error("❌ Ошибка синхронизации ОПМ:", err);
      closeDb();
      process.exit(1);
    });
}
