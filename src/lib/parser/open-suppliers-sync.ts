import * as XLSX from "xlsx";
import { closeDb, getDb } from "../db";
import { initializeSchema } from "../db/schema";
import {
  importCompetitorPriceRows,
  recalculateLowestMarketPrices,
  type CompetitorPriceRowInput,
} from "../pricing/price-engine";
import { canonizeToElarStandard } from "./elar-naming-canonizer";
import {
  getAnalogCodes,
  parseFastenerAttributes,
} from "./fastener-normalizer";
import { sanitizeHtmlForParser } from "./html-sanitizer";

const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

async function fetchTextSafe(url: string, timeoutMs = 12000): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": BROWSER_UA },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const text = await res.text();
    if (
      /подтвердите, что вы не робот|__bot_check|just a moment/i.test(text) &&
      text.length < 35000
    ) {
      return null;
    }
    return text;
  } catch {
    return null;
  }
}

function decodeHtml(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#34;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function detectUnitFromText(text: string): CompetitorPriceRowInput["unit"] {
  const l = text.toLowerCase();
  if (/1000\s*шт|тыс\.?\s*шт/i.test(l)) return "1000шт";
  if (/\bкг\b|за\s*кг/i.test(l)) return "кг";
  if (/\bуп(?:ак)?\b/i.test(l)) return "уп";
  return "шт";
}

function parseExcelBufferToPriceRows(
  buffer: ArrayBuffer,
  sourceUrl?: string
): CompetitorPriceRowInput[] {
  const wb = XLSX.read(buffer, { type: "array" });
  const out: CompetitorPriceRowInput[] = [];

  for (const sheetName of wb.SheetNames) {
    if (/содержан|оглавлен|инструкц/i.test(sheetName)) continue;
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      defval: "",
    });

    let nameCol = -1;
    let priceCol = -1;
    let unitCol = -1;
    let stockCol = -1;

    for (const row of matrix) {
      if (!Array.isArray(row)) continue;
      const cells = row.map((c) => String(c ?? "").trim());
      if (cells.every((c) => !c)) continue;

      // Поиск строки заголовков
      if (nameCol === -1 || priceCol === -1) {
        const idxName = cells.findIndex((c) =>
          /наименован|товар|номенклатур|назван/i.test(c)
        );
        const idxPrice = cells.findIndex((c) => /цена|стоим|руб/i.test(c));
        if (idxName !== -1 && idxPrice !== -1) {
          nameCol = idxName;
          priceCol = idxPrice;
          unitCol = cells.findIndex((c) => /ед\.?\s*изм|единиц/i.test(c));
          stockCol = cells.findIndex((c) => /остаток|наличи|склад/i.test(c));
          continue;
        }
      }

      const rawName =
        nameCol !== -1
          ? cells[nameCol]
          : cells.find((c) => c.length > 8 && /[а-яё]/i.test(c)) ?? "";

      let priceNum = 0;
      if (priceCol !== -1) {
        const pRaw = cells[priceCol] ?? "";
        const parsed = Number.parseFloat(
          pRaw.replace(/\s+/g, "").replace(",", ".")
        );
        if (Number.isFinite(parsed) && parsed > 0) priceNum = parsed;
      } else {
        for (const c of cells) {
          if (!/^[\d\s.,]+$/.test(c)) continue;
          const parsed = Number.parseFloat(
            c.replace(/\s+/g, "").replace(",", ".")
          );
          if (Number.isFinite(parsed) && parsed > 0.05) {
            priceNum = parsed;
            break;
          }
        }
      }

      if (!rawName || priceNum <= 0) continue;

      const unitRaw = unitCol !== -1 ? cells[unitCol] : "шт";
      const unit = detectUnitFromText(unitRaw);
      const stockText =
        stockCol !== -1 && cells[stockCol]
          ? cells[stockCol]
          : "по прайсу поставщика";

      out.push({
        rawName,
        priceRub: priceNum,
        unit,
        inStock: !/нет|отсут|0\s*шт/i.test(stockText),
        stockQtyText: stockText,
        sourceUrl,
      });
    }
  }

  return out;
}

export { parseExcelBufferToPriceRows };

/**
 * 1. Парсер Пуролат (https://purolat.com): категории из sitemap-shop-1.xml,
 *    извлечение data-sku-name, data-sku-price (за 1 шт), data-sku-count.
 */
async function syncPurolatOpen(maxCategories = 18): Promise<{
  fetchedRows: number;
  matchedOffers: number;
}> {
  const xml = await fetchTextSafe("https://purolat.com/sitemap-shop-1.xml");
  if (!xml) return { fetchedRows: 0, matchedOffers: 0 };

  const urls = Array.from(
    xml.matchAll(/<loc>(https:\/\/purolat\.com\/shop\/[^<]+)<\/loc>/gi)
  )
    .map((m) => m[1])
    .filter((u) =>
      /(?:bolt|gayk|shayb|vint|shpilk|samorez|shurup|anker|grover|zaklep)/i.test(u)
    )
    .slice(0, maxCategories);

  const rows: CompetitorPriceRowInput[] = [];

  for (const url of urls) {
    const html = await fetchTextSafe(url);
    if (!html) continue;
    const { cleanedHtml } = sanitizeHtmlForParser(html);

    const itemBlocks = cleanedHtml.split(/data-sku-name="/i);
    for (let i = 1; i < itemBlocks.length; i += 1) {
      const seg = itemBlocks[i].slice(0, 650);
      const nameEnd = seg.indexOf('"');
      if (nameEnd <= 0) continue;
      const rawName = decodeHtml(seg.slice(0, nameEnd));
      const priceM = /data-sku-price="([\d.,]+)"/i.exec(seg);
      const countM = /data-sku-count="(\d+)"/i.exec(seg);
      const availM = /data-sku-available="(\d)"/i.exec(seg);
      if (!priceM) continue;

      const priceRub = Number.parseFloat(priceM[1].replace(",", "."));
      if (!Number.isFinite(priceRub) || priceRub <= 0) continue;

      const count = countM ? Number.parseInt(countM[1], 10) : 0;
      const inStock = availM ? availM[1] === "1" : count > 0;

      rows.push({
        rawName,
        priceRub,
        unit: "шт",
        inStock,
        stockQtyText:
          count > 0 ? `СПб в наличии: ${count.toLocaleString("ru-RU")} шт` : "В наличии СПб",
        sourceUrl: url,
      });
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  if (rows.length === 0) return { fetchedRows: 0, matchedOffers: 0 };
  const report = importCompetitorPriceRows("purolat", rows);
  return { fetchedRows: rows.length, matchedOffers: report.matchedOffers };
}

/**
 * 2. Парсер СВМ СПб (https://svm24.ru): разделы /catalog/krep/... + JSON-LD ItemList.
 */
async function syncSvm24Open(): Promise<{
  fetchedRows: number;
  matchedOffers: number;
}> {
  const homeHtml = await fetchTextSafe("https://svm24.ru/");
  if (!homeHtml) return { fetchedRows: 0, matchedOffers: 0 };

  const catLinks = Array.from(
    new Set(
      Array.from(homeHtml.matchAll(/href="(\/catalog\/krep\/[^"]+)"/gi)).map(
        (m) => `https://svm24.ru${m[1]}`
      )
    )
  ).slice(0, 14);

  const rows: CompetitorPriceRowInput[] = [];

  for (const url of catLinks) {
    const html = await fetchTextSafe(url);
    if (!html) continue;

    // Извлекаем позиции из встроенного JSON-LD ItemList
    const ldScripts = Array.from(
      html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)
    );
    for (const sc of ldScripts) {
      try {
        const parsed = JSON.parse(sc[1]) as {
          "@type"?: string;
          "@graph"?: Array<{
            "@type"?: string;
            itemListElement?: Array<{
              item?: {
                name?: string;
                offers?: { price?: number | string; availability?: string };
              };
            }>;
          }>;
          itemListElement?: Array<{
            item?: {
              name?: string;
              offers?: { price?: number | string; availability?: string };
            };
          }>;
        };
        const itemLists = parsed["@graph"]
          ? parsed["@graph"].filter((g) => g["@type"] === "ItemList")
          : parsed["@type"] === "ItemList"
            ? [parsed]
            : [];

        for (const listObj of itemLists) {
          if (!Array.isArray(listObj.itemListElement)) continue;
          for (const el of listObj.itemListElement) {
            const item = el.item;
            if (!item?.name || !item.offers?.price) continue;
            const priceRub = Number.parseFloat(String(item.offers.price));
            if (!Number.isFinite(priceRub) || priceRub <= 0) continue;

            const isPack = /\b\d+\s*шт\b|уп/i.test(item.name);
            const inStock = !/OutOfStock/i.test(item.offers.availability || "");
            rows.push({
              rawName: decodeHtml(item.name),
              priceRub,
              unit: isPack ? "уп" : "шт",
              inStock,
              stockQtyText: inStock ? "В наличии СПб (SVM24)" : "Под заказ",
              sourceUrl: url,
            });
          }
        }
      } catch {
        // Игнорируем невалидный JSON-LD блок
      }
    }
    await new Promise((r) => setTimeout(r, 150));
  }

  if (rows.length === 0) return { fetchedRows: 0, matchedOffers: 0 };
  const report = importCompetitorPriceRows("svm24", rows);
  return { fetchedRows: rows.length, matchedOffers: report.matchedOffers };
}

/**
 * 3. Парсер КРЕПКОМ (https://krepcom.ru): карточки крепежа из sitemap_products.part1.xml
 *    с JSON-LD ценами.
 */
async function syncKrepcomOpen(maxProducts = 45): Promise<{
  fetchedRows: number;
  matchedOffers: number;
}> {
  const xml = await fetchTextSafe("https://krepcom.ru/sitemaps/sitemap_products.part1.xml");
  if (!xml) return { fetchedRows: 0, matchedOffers: 0 };

  const productUrls = Array.from(
    xml.matchAll(/<loc>(https:\/\/krepcom\.ru\/catalog\/[^<]+)<\/loc>/gi)
  )
    .map((m) => m[1])
    .filter((u) =>
      /(?:bolt|vint|gayk|shayb|shpilk|samorez|shurup|anker|din)/i.test(u)
    )
    .slice(0, maxProducts);

  const rows: CompetitorPriceRowInput[] = [];

  for (const url of productUrls) {
    const html = await fetchTextSafe(url, 9000);
    if (!html) continue;

    const ldMatches = Array.from(
      html.matchAll(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)
    );
    for (const sc of ldMatches) {
      try {
        const obj = JSON.parse(sc[1]) as {
          "@type"?: string;
          name?: string;
          offers?: { price?: string | number; availability?: string };
        };
        if (obj["@type"] !== "Product" || !obj.name || !obj.offers?.price) continue;
        const priceRub = Number.parseFloat(String(obj.offers.price));
        if (!Number.isFinite(priceRub) || priceRub <= 0) continue;

        rows.push({
          rawName: decodeHtml(obj.name),
          priceRub,
          unit: "шт",
          inStock: !/OutOfStock/i.test(obj.offers.availability || ""),
          stockQtyText: "В наличии МСК/СПб (КРЕПКОМ)",
          sourceUrl: url,
        });
      } catch {
        // Игнорируем не-Product блоки
      }
    }
    await new Promise((r) => setTimeout(r, 120));
  }

  if (rows.length === 0) return { fetchedRows: 0, matchedOffers: 0 };
  const report = importCompetitorPriceRows("krepcom", rows);
  return { fetchedRows: rows.length, matchedOffers: report.matchedOffers };
}

/**
 * 4. Парсер 1001 КРЕПЕЖ (https://1001krep.ru/price): загрузка открытых XLSX-прайсов.
 */
async function sync1001KrepOpen(maxFiles = 3): Promise<{
  fetchedRows: number;
  matchedOffers: number;
}> {
  const pricePage = await fetchTextSafe("https://1001krep.ru/price");
  if (!pricePage) return { fetchedRows: 0, matchedOffers: 0 };

  const xlsxUrls = Array.from(
    new Set(
      Array.from(
        pricePage.matchAll(/href="(https?:\/\/1001krep\.ru\/f\/[^"]+\.xlsx?)"/gi)
      ).map((m) => m[1])
    )
  ).slice(0, maxFiles);

  const allRows: CompetitorPriceRowInput[] = [];

  for (const fileUrl of xlsxUrls) {
    try {
      const res = await fetch(fileUrl, {
        headers: { "User-Agent": BROWSER_UA },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) continue;
      const buf = await res.arrayBuffer();
      const parsedRows = parseExcelBufferToPriceRows(buf, fileUrl);
      allRows.push(...parsedRows);
    } catch {
      // Пропускаем недоступный файл
    }
  }

  if (allRows.length === 0) return { fetchedRows: 0, matchedOffers: 0 };
  const report = importCompetitorPriceRows("1001krep", allRows);
  return { fetchedRows: allRows.length, matchedOffers: report.matchedOffers };
}

/**
 * 5. Расширение редкой номенклатуры из ЛЕТФИКС (https://letfix.ru):
 *    на публичном сайте цены «по запросу», поэтому добираем редкие стандарты/размеры
 *    (8.8 / 10.9 / 12.9 / A2 / A4), прогоняем через канонизатор ЭЛАР и сохраняем в базу.
 */
async function syncLetfixMatrix(maxPages = 20): Promise<{
  scannedPages: number;
  addedNewSkus: number;
}> {
  const xml = await fetchTextSafe("https://letfix.ru/sitemap.xml", 15000);
  if (!xml) return { scannedPages: 0, addedNewSkus: 0 };

  const urls = Array.from(
    xml.matchAll(/<loc>(https:\/\/letfix\.ru\/shop\/fasteners\/[^<]+\.html)<\/loc>/gi)
  )
    .map((m) => m[1])
    .filter((u) => /din|gost|iso|shpil|bolt|vint|gayk/i.test(u))
    .slice(0, maxPages);

  const db = getDb();
  const existingNames = new Set(
    (
      db
        .prepare("SELECT LOWER(name) AS n FROM products WHERE is_active = 1")
        .all() as Array<{ n: string }>
    ).map((r) => r.n)
  );
  const categories = db
    .prepare("SELECT id, slug, name FROM categories WHERE is_active = 1")
    .all() as Array<{ id: number; slug: string; name: string }>;

  let addedNewSkus = 0;

  const insertStmt = db.prepare(`
    INSERT INTO products (
      sku, slug, category_id, name, search_text,
      diameter, length_mm, strength_class, hardness, is_high_strength,
      coating, material, unit, sell_by_pack, pack_qty, pack_pieces,
      benchmark_price_rub, benchmark_in_stock, discount_percent,
      storefront_price_rub, price_per_pack_rub, price_per_piece_rub,
      is_active
    ) VALUES (
      @sku, @slug, @categoryId, @name, @searchText,
      @diameter, @lengthMm, @strengthClass, @hardness, @isHighStrength,
      @coating, @material, 'уп', 1, 1, 1,
      0, 0, 2.0,
      0, 0, 0,
      1
    )
  `);
  const updateSkuStmt = db.prepare(
    "UPDATE products SET sku = ?, slug = ? WHERE id = ?"
  );

  for (const url of urls) {
    const html = await fetchTextSafe(url, 8000);
    if (!html) continue;
    const h1Match = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
    if (!h1Match) continue;

    const rawTitle = decodeHtml(h1Match[1].replace(/<[^>]+>/g, " "));
    const stdM = /(?:DIN|ISO|ГОСТ(?:\s*Р)?)\s*\d{2,6}(?:-\d{2,4})?/i.exec(
      rawTitle
    );
    const stdLabel = stdM ? stdM[0].toUpperCase().replace(/\s+/g, " ") : null;
    const attrs = parseFastenerAttributes(rawTitle, stdLabel);
    if (!attrs.diameter) continue;

    const canon = canonizeToElarStandard({
      rawName: rawTitle,
      standardCode: stdLabel,
      diameter: attrs.diameter,
      lengthMm: attrs.lengthMm,
      strengthClass: attrs.strengthClass,
      hardness: attrs.hardness,
      coating: attrs.coating,
      material: attrs.material,
    });
    if (!canon.ok) continue;
    if (existingNames.has(canon.canonicalName.toLowerCase())) continue;

    const analogs = getAnalogCodes(stdLabel);
    const catId =
      categories.find((c) => /bolt|vint|shpil|gayk/.test(c.slug))?.id ??
      categories[0]?.id ??
      null;

    const info = insertStmt.run({
      sku: `TMP-LF-${Date.now()}-${addedNewSkus}`,
      slug: `tmp-lf-${Date.now()}-${addedNewSkus}`,
      categoryId: catId,
      name: canon.canonicalName,
      searchText: `${canon.canonicalName} ${stdLabel ?? ""} ${analogs.join(" ")}`.toLowerCase(),
      diameter: attrs.diameter,
      lengthMm: attrs.lengthMm,
      strengthClass: attrs.strengthClass,
      hardness: attrs.hardness,
      isHighStrength: attrs.isHighStrength ? 1 : 0,
      coating: attrs.coating,
      material: attrs.material,
    });
    const newId = Number(info.lastInsertRowid);
    const sku = `EL-${String(newId).padStart(6, "0")}`;
    updateSkuStmt.run(sku, `${sku.toLowerCase()}-letfix`, newId);
    existingNames.add(canon.canonicalName.toLowerCase());
    addedNewSkus += 1;
  }

  return { scannedPages: urls.length, addedNewSkus };
}

export async function runOpenSuppliersSync() {
  const db = getDb();
  initializeSchema(db);

  console.log("🌐 Синхронизация открытых поставщиков из девятки Лерчика...");

  const purolat = await syncPurolatOpen(18);
  console.log(
    `  🔹 [purolat.com] Собрано позиций=${purolat.fetchedRows}, сопоставлено SKU=${purolat.matchedOffers}`
  );

  const svm24 = await syncSvm24Open();
  console.log(
    `  🔹 [svm24.ru] Собрано позиций=${svm24.fetchedRows}, сопоставлено SKU=${svm24.matchedOffers}`
  );

  const krepcom = await syncKrepcomOpen(45);
  console.log(
    `  🔹 [krepcom.ru] Собрано позиций=${krepcom.fetchedRows}, сопоставлено SKU=${krepcom.matchedOffers}`
  );

  const k1001 = await sync1001KrepOpen(3);
  console.log(
    `  🔹 [1001krep.ru] Строк из .xlsx=${k1001.fetchedRows}, сопоставлено SKU=${k1001.matchedOffers}`
  );

  const letfix = await syncLetfixMatrix(20);
  console.log(
    `  🔹 [letfix.ru] Проверено страниц=${letfix.scannedPages}, новых SKU в матрицу=${letfix.addedNewSkus}`
  );

  const recalc = recalculateLowestMarketPrices();
  console.log(
    `  💰 Финальный пересчет «Ниже всех открытых конкурентов»: оценено=${recalc.evaluatedProducts}, обновлено=${recalc.repricedProducts}, карантин(>40%)=${recalc.quarantinedOffers}`
  );

  return { purolat, svm24, krepcom, k1001, letfix, recalc };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runOpenSuppliersSync()
    .then(() => closeDb())
    .catch((err) => {
      console.error("❌ Ошибка синхронизации открытых поставщиков:", err);
      closeDb();
      process.exit(1);
    });
}
