import { closeDb, getDb } from "../db";
import { initializeSchema } from "../db/schema";
import { canonizeToElarStandard } from "./elar-naming-canonizer";
import {
  calculatePackAndUnitPrices,
  generateFixedBenchmarkDiscount,
  getAnalogCodes,
  isPriceAnomalous,
  parseFastenerAttributes,
} from "./fastener-normalizer";
import { PaginationLoopGuard } from "./html-sanitizer";

const GRAPHQL_URL = "https://smetiz.ru/api/v0/graphql";
const SOURCE_KEY = "smetiz_graphql_catalog";

interface GraphQlProduct {
  id: number;
  sku: string;
  name: string;
  url?: string;
  isActive?: boolean;
  weight?: number | null;
  quantityInPackaging?: number | null;
  countInPackage?: number | null;
  stockStatus?: { isSalable?: boolean } | null;
  standard?: { name?: string | null } | null;
  measurementUnit?: { shortName?: string | null } | null;
  categories?: Array<{ id: number; name: string; url: string }> | null;
  priceRange?: {
    minimumPrice?: { finalPrice?: { value?: number | null } | null } | null;
  } | null;
  attributes?: Array<{
    code?: string;
    label?: string;
    optionLabel?: string;
  }> | null;
}

interface GraphQlResponse {
  data?: {
    searchProducts?: {
      paginatorInfo?: {
        currentPage: number;
        lastPage: number;
        total: number;
        perPage: number;
      };
      data?: GraphQlProduct[];
    };
  };
  errors?: Array<{ message: string }>;
}

const CATALOG_QUERY = `
query SyncCatalog($first: Int!, $page: Int!) {
  searchProducts(first: $first, page: $page) {
    paginatorInfo {
      currentPage
      lastPage
      total
      perPage
    }
    data {
      id
      sku
      name
      url
      isActive
      weight
      quantityInPackaging
      countInPackage
      stockStatus { isSalable }
      standard { name }
      measurementUnit { shortName }
      categories { id name url }
      priceRange { minimumPrice { finalPrice { value } } }
      attributes { code label optionLabel }
    }
  }
}`;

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
    .slice(0, 90);
}

function detectStandardType(code: string): "DIN" | "GOST" | "ISO" | "OTHER" {
  const u = code.toUpperCase();
  if (u.includes("DIN")) return "DIN";
  if (u.includes("ГОСТ")) return "GOST";
  if (u.includes("ISO")) return "ISO";
  return "OTHER";
}

function normalizeUnit(shortName?: string | null): "шт" | "кг" | "уп" | "упак" {
  const s = (shortName ?? "шт").toLowerCase().trim();
  if (s.startsWith("кг")) return "кг";
  if (s.startsWith("упак")) return "упак";
  if (s.startsWith("уп")) return "уп";
  return "шт";
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchCatalogPage(
  page: number,
  perPage: number
): Promise<GraphQlResponse> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(GRAPHQL_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      body: JSON.stringify({
        query: CATALOG_QUERY,
        variables: { first: perPage, page },
      }),
    });

    // Принцип нулевого зависания (Circuit Breaker)
    if (res.status === 403 || res.status === 429) {
      throw new Error(`CIRCUIT_BREAKER_HTTP_${res.status}`);
    }
    const text = await res.text();
    if (/captcha|подтвердите, что вы не робот|cloudflare/i.test(text)) {
      throw new Error("CIRCUIT_BREAKER_CAPTCHA");
    }
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`);
    }
    return JSON.parse(text) as GraphQlResponse;
  } finally {
    clearTimeout(timeout);
  }
}

export async function runSmetizSync(options?: {
  startPage?: number;
  maxPages?: number;
  perPage?: number;
  delayMs?: number;
  resume?: boolean;
}) {
  const db = getDb();
  initializeSchema(db);

  // Проверка глобального EMERGENCY_STOP
  const stopSetting = db
    .prepare("SELECT value FROM system_settings WHERE key = 'EMERGENCY_STOP_ENABLED'")
    .get() as { value: string } | undefined;
  if (stopSetting?.value === "true") {
    console.log("🛑 EMERGENCY_STOP включен владельцем — синхронизация цен остановлена.");
    return;
  }

  const perPage = options?.perPage ?? 100;
  const delayMs = options?.delayMs ?? 800;

  let startPage = options?.startPage ?? 1;
  if (options?.resume) {
    const cp = db
      .prepare("SELECT last_page, status FROM parser_checkpoints WHERE source = ?")
      .get(SOURCE_KEY) as { last_page: number; status: string } | undefined;
    if (cp && cp.last_page > 0 && cp.status !== "COMPLETED") {
      startPage = cp.last_page + 1;
    }
  }

  const upsertCategory = db.prepare(`
    INSERT INTO categories (slug, name, sort_order, is_active)
    VALUES (@slug, @name, 0, 1)
    ON CONFLICT(slug) DO UPDATE SET name = excluded.name
    RETURNING id
  `);

  const upsertStandard = db.prepare(`
    INSERT INTO standards (code, standard_type, title, analog_codes, category_id)
    VALUES (@code, @standard_type, @title, @analog_codes, @category_id)
    ON CONFLICT(code) DO UPDATE SET
      analog_codes = excluded.analog_codes,
      category_id = COALESCE(standards.category_id, excluded.category_id)
    RETURNING id
  `);

  const selectExistingByMap = db.prepare(`
    SELECT p.id, p.sku, p.benchmark_price_rub, p.discount_percent
    FROM supplier_sku_map m
    JOIN products p ON p.id = m.product_id
    WHERE m.supplier_code = 'smetiz' AND m.supplier_sku = ?
    LIMIT 1
  `);

  const selectExistingProduct = db.prepare(`
    SELECT id, sku, benchmark_price_rub, discount_percent
    FROM products WHERE sku = ?
  `);

  const selectExistingByCanonicalName = db.prepare(`
    SELECT id, sku, benchmark_price_rub, discount_percent
    FROM products WHERE LOWER(name) = LOWER(?) AND is_active = 1
    ORDER BY id ASC LIMIT 1
  `);

  const upsertSupplierMap = db.prepare(`
    INSERT INTO supplier_sku_map (product_id, supplier_code, supplier_sku, supplier_raw_name, updated_at)
    VALUES (?, 'smetiz', ?, ?, datetime('now'))
    ON CONFLICT(supplier_code, supplier_sku) DO UPDATE SET
      product_id = excluded.product_id,
      supplier_raw_name = excluded.supplier_raw_name,
      updated_at = datetime('now')
  `);

  const upsertProduct = db.prepare(`
    INSERT INTO products (
      sku, slug, category_id, standard_id, name, search_text,
      diameter, length_mm, strength_class, hardness, is_high_strength,
      coating, material, unit, sell_by_pack, pack_qty, pack_pieces,
      pack_weight_kg, weight_per_1000_kg, benchmark_price_rub, benchmark_in_stock,
      discount_percent, storefront_price_rub, price_per_pack_rub,
      price_per_piece_rub, price_per_kg_rub, benchmark_url, is_active, updated_at
    ) VALUES (
      @sku, @slug, @category_id, @standard_id, @name, @search_text,
      @diameter, @length_mm, @strength_class, @hardness, @is_high_strength,
      @coating, @material, @unit, 1, @pack_qty, @pack_pieces,
      @pack_weight_kg, @weight_per_1000_kg, @benchmark_price_rub, @benchmark_in_stock,
      @discount_percent, @storefront_price_rub, @price_per_pack_rub,
      @price_per_piece_rub, @price_per_kg_rub, @benchmark_url, 1, datetime('now')
    )
    ON CONFLICT(sku) DO UPDATE SET
      category_id = excluded.category_id,
      standard_id = excluded.standard_id,
      name = excluded.name,
      search_text = excluded.search_text,
      diameter = excluded.diameter,
      length_mm = excluded.length_mm,
      strength_class = excluded.strength_class,
      hardness = excluded.hardness,
      is_high_strength = excluded.is_high_strength,
      coating = excluded.coating,
      material = excluded.material,
      unit = excluded.unit,
      pack_qty = excluded.pack_qty,
      pack_pieces = excluded.pack_pieces,
      pack_weight_kg = excluded.pack_weight_kg,
      weight_per_1000_kg = excluded.weight_per_1000_kg,
      benchmark_price_rub = excluded.benchmark_price_rub,
      benchmark_in_stock = excluded.benchmark_in_stock,
      discount_percent = excluded.discount_percent,
      storefront_price_rub = excluded.storefront_price_rub,
      price_per_pack_rub = excluded.price_per_pack_rub,
      price_per_piece_rub = excluded.price_per_piece_rub,
      price_per_kg_rub = excluded.price_per_kg_rub,
      benchmark_url = excluded.benchmark_url,
      updated_at = datetime('now')
  `);

  const logQuarantine = db.prepare(`
    INSERT INTO price_engine_logs (event_type, product_id, message, details_json)
    VALUES ('QUARANTINE_40', ?, ?, ?)
  `);

  const updateCheckpoint = db.prepare(`
    INSERT INTO parser_checkpoints (source, last_page, total_pages, processed_items, status, last_error, updated_at)
    VALUES (@source, @last_page, @total_pages, @processed_items, @status, @last_error, datetime('now'))
    ON CONFLICT(source) DO UPDATE SET
      last_page = excluded.last_page,
      total_pages = excluded.total_pages,
      processed_items = excluded.processed_items,
      status = excluded.status,
      last_error = excluded.last_error,
      updated_at = datetime('now')
  `);

  const loopGuard = new PaginationLoopGuard();
  let processedTotal = 0;
  let quarantinedTotal = 0;
  let lastPage = startPage;
  const maxPagesLimit = options?.maxPages
    ? startPage + options.maxPages - 1
    : Number.MAX_SAFE_INTEGER;

  console.log(
    `🚀 Запуск синхронизации каталога ELAR 2.0 (старт со стр. ${startPage}, размер батча ${perPage})...`
  );

  for (let page = startPage; page <= maxPagesLimit; page += 1) {
    let response: GraphQlResponse;
    try {
      response = await fetchCatalogPage(page, perPage);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const isBlocked = msg.startsWith("CIRCUIT_BREAKER_");
      updateCheckpoint.run({
        source: SOURCE_KEY,
        last_page: page - 1,
        total_pages: lastPage,
        processed_items: processedTotal,
        status: isBlocked ? "PAUSED_BLOCKED" : "FAILED",
        last_error: msg,
      });
      console.error(`⛔ Остановка на странице ${page}: ${msg}`);
      return;
    }

    const paginator = response.data?.searchProducts?.paginatorInfo;
    const items = response.data?.searchProducts?.data ?? [];
    if (paginator?.lastPage) {
      lastPage = Math.min(paginator.lastPage, maxPagesLimit);
    }

    const skus = items.map((i) => i.sku);
    if (loopGuard.shouldStop(skus)) {
      console.log(`🛑 Защита от дублей пагинации сработала на стр. ${page}.`);
      break;
    }

    const tx = db.transaction(() => {
      for (const item of items) {
        if (!item.sku || !item.name) continue;

        const firstCat = item.categories?.[0];
        let categoryId: number | null = null;
        if (firstCat?.name) {
          const catSlug =
            firstCat.url
              ?.replace(/^tovary\//, "")
              .replace(/\/$/, "")
              .replace(/\//g, "-") || slugify(firstCat.name);
          const catRow = upsertCategory.get({
            slug: catSlug,
            name: firstCat.name,
          }) as { id: number };
          categoryId = catRow.id;
        }

        const stdName = item.standard?.name?.trim() || null;
        let standardId: number | null = null;
        if (stdName) {
          const stdRow = upsertStandard.get({
            code: stdName,
            standard_type: detectStandardType(stdName),
            title: stdName,
            analog_codes: JSON.stringify(getAnalogCodes(stdName)),
            category_id: categoryId,
          }) as { id: number };
          standardId = stdRow.id;
        }

        const parsed = parseFastenerAttributes(
          item.name,
          stdName,
          item.attributes ?? []
        );

        // Обязательный шлюз-фильтр стандарта названий ЭЛАР:
        // не пропускает чужие бренды и неформатные строки на витрину!
        const canon = canonizeToElarStandard({
          rawName: item.name,
          standardCode: stdName,
          diameter: parsed.diameter,
          lengthMm: parsed.lengthMm,
          strengthClass: parsed.strengthClass,
          hardness: parsed.hardness,
          coating: parsed.coating,
          material: parsed.material,
          categorySlug: firstCat?.url
            ?.replace(/^tovary\//, "")
            .replace(/\/$/, "")
            .replace(/\//g, "-"),
        });
        if (!canon.ok) {
          quarantinedTotal += 1;
          continue;
        }

        const rawPrice =
          item.priceRange?.minimumPrice?.finalPrice?.value ?? 0;

        const existing =
          (selectExistingByMap.get(item.sku) as
            | { id: number; sku: string; benchmark_price_rub: number; discount_percent: number }
            | undefined) ??
          (selectExistingProduct.get(item.sku) as
            | { id: number; sku: string; benchmark_price_rub: number; discount_percent: number }
            | undefined) ??
          (selectExistingByCanonicalName.get(canon.canonicalName) as
            | { id: number; sku: string; benchmark_price_rub: number; discount_percent: number }
            | undefined);

        const anomaly = isPriceAnomalous(
          existing?.benchmark_price_rub ?? null,
          rawPrice,
          40
        );

        if (anomaly.anomalous) {
          quarantinedTotal += 1;
          if (existing) {
            logQuarantine.run(
              existing.id,
              `${item.sku}: ${anomaly.reason} (новая=${rawPrice})`,
              JSON.stringify({ sku: item.sku, prev: existing.benchmark_price_rub, rawPrice })
            );
            continue;
          }
          // Если товар новый с ценой 0 — сохраняем как неактивный справочник номенклатуры (цена 0)
        }

        const discountPct = generateFixedBenchmarkDiscount(1.0, 3.0);
        const unit = normalizeUnit(item.measurementUnit?.shortName);
        const calc = calculatePackAndUnitPrices({
          benchmarkPriceRub: rawPrice > 0 ? rawPrice : 0,
          discountPercent: discountPct,
          unit,
          quantityInPackaging: item.quantityInPackaging ?? null,
          countInPackage: item.countInPackage ?? null,
          weightPer1000Kg: item.weight ?? null,
          name: canon.canonicalName,
          diameter: parsed.diameter,
          lengthMm: parsed.lengthMm,
        });

        const targetSku = existing?.sku ?? `EL-SM-${item.sku}`;
        const baseSlug = slugify(`${canon.canonicalName}-${targetSku}`);
        upsertProduct.run({
          sku: targetSku,
          slug: baseSlug || `sku-${targetSku.toLowerCase()}`,
          category_id: categoryId,
          standard_id: standardId,
          name: canon.canonicalName,
          search_text: `${targetSku} ${canon.canonicalName.toLowerCase()} ${parsed.searchText}`,
          diameter: parsed.diameter,
          length_mm: parsed.lengthMm,
          strength_class: parsed.strengthClass,
          hardness: parsed.hardness,
          is_high_strength: parsed.isHighStrength ? 1 : 0,
          coating: parsed.coating,
          material: parsed.material,
          unit,
          pack_qty: calc.packPieces,
          pack_pieces: calc.packPieces,
          pack_weight_kg: calc.packWeightKg,
          weight_per_1000_kg: calc.weightPer1000Kg,
          benchmark_price_rub: rawPrice,
          benchmark_in_stock: item.stockStatus?.isSalable ? 1 : 0,
          discount_percent: discountPct,
          storefront_price_rub: calc.pricePerPackRub,
          price_per_pack_rub: calc.pricePerPackRub,
          price_per_piece_rub: calc.pricePerPieceRub,
          price_per_kg_rub: calc.pricePerKgRub,
          benchmark_url: item.url ? `https://smetiz.ru/${item.url.replace(/^\//, "")}` : null,
        });
        const prodIdRow = db
          .prepare("SELECT id FROM products WHERE sku = ? LIMIT 1")
          .get(targetSku) as { id: number } | undefined;
        if (prodIdRow) {
          upsertSupplierMap.run(prodIdRow.id, item.sku, item.name);
        }
        processedTotal += 1;
      }
    });

    tx();

    const isLast = page >= (paginator?.lastPage ?? page);
    updateCheckpoint.run({
      source: SOURCE_KEY,
      last_page: page,
      total_pages: paginator?.lastPage ?? lastPage,
      processed_items: processedTotal,
      status: isLast ? "COMPLETED" : "RUNNING",
      last_error: null,
    });

    if (page % 10 === 0 || page === startPage || isLast) {
      console.log(
        `  📦 Стр. ${page}/${paginator?.lastPage ?? "?"} | Загружено SKU: ${processedTotal} | Карантин: ${quarantinedTotal}`
      );
    }

    if (isLast) break;
    await sleep(delayMs);
  }

  console.log(
    `✅ Синхронизация завершена: обработано ${processedTotal} SKU (в карантине: ${quarantinedTotal}).`
  );
  closeDb();
}

// CLI запуск: tsx src/lib/parser/smetiz-sync.ts [--pages=5] [--start=1] [--resume]
if (require.main === module) {
  const args = process.argv.slice(2);
  const getArg = (prefix: string) => {
    const found = args.find((a) => a.startsWith(prefix));
    return found ? Number.parseInt(found.slice(prefix.length), 10) : undefined;
  };
  const resume = args.includes("--resume");
  const maxPages = getArg("--pages=");
  const startPage = getArg("--start=");
  const delayMs = getArg("--delay=");

  runSmetizSync({
    resume,
    maxPages: Number.isFinite(maxPages) ? maxPages : undefined,
    startPage: Number.isFinite(startPage) ? startPage : undefined,
    delayMs: Number.isFinite(delayMs) ? delayMs : undefined,
  }).catch((e) => {
    console.error("Ошибка синхронизации:", e);
    process.exit(1);
  });
}
