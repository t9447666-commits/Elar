import { closeDb, getDb } from "../db";
import { initializeSchema } from "../db/schema";
import {
  generateFixedBenchmarkDiscount,
  parseFastenerAttributes,
} from "./fastener-normalizer";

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

function extractStdDigits(text: string): string | null {
  const m = /\b(?:DIN|ISO|ГОСТ(?:\s*Р)?)\s*(\d{2,6})/i.exec(text);
  return m ? m[1] : null;
}

/**
 * Сопоставляет собственный склад (warehouse_stock) с базой products:
 * 1) Привязывает warehouse_stock.product_id к существующим SKU;
 * 2) Если позиция со склада отсутствует в базе (или была без цены),
 *    добавляет/активирует её в каталоге с ценой ниже рынка (-2%).
 */
export function reconcileWarehouseWithCatalog() {
  const db = getDb();
  initializeSchema(db);

  const stockRows = db
    .prepare(
      "SELECT id, legacy_bitrix_id, legacy_name, qty_available, cost_price_rub FROM warehouse_stock WHERE qty_available > 0"
    )
    .all() as Array<{
    id: number;
    legacy_bitrix_id: number | null;
    legacy_name: string;
    qty_available: number;
    cost_price_rub: number;
  }>;

  // Загружаем индекс существующих товаров для быстрого сопоставления в памяти
  const productRows = db
    .prepare(
      `SELECT p.id, p.sku, p.name, p.diameter, p.length_mm, p.strength_class, p.price_per_pack_rub, s.code AS standard_code
       FROM products p
       LEFT JOIN standards s ON s.id = p.standard_id`
    )
    .all() as Array<{
    id: number;
    sku: string;
    name: string;
    diameter: string | null;
    length_mm: number | null;
    strength_class: string | null;
    price_per_pack_rub: number;
    standard_code: string | null;
  }>;

  // Строим быстрый индекс по "диаметр|длина"
  const byDimKey = new Map<string, typeof productRows>();
  for (const p of productRows) {
    const d = (p.diameter ?? "").toUpperCase();
    const l = p.length_mm ?? 0;
    const key = `${d}|${l}`;
    const arr = byDimKey.get(key) ?? [];
    arr.push(p);
    byDimKey.set(key, arr);
  }

  const linkStockStmt = db.prepare(
    "UPDATE warehouse_stock SET product_id = ?, updated_at = datetime('now') WHERE id = ?"
  );

  const activateZeroPriceStmt = db.prepare(`
    UPDATE products
    SET benchmark_price_rub = ?,
        discount_percent = ?,
        storefront_price_rub = ?,
        price_per_pack_rub = ?,
        price_per_piece_rub = ?,
        is_active = 1,
        is_frozen = 0,
        updated_at = datetime('now')
    WHERE id = ?
  `);

  const insertProductStmt = db.prepare(`
    INSERT INTO products (
      sku, slug, name, search_text, diameter, length_mm, strength_class,
      hardness, is_high_strength, coating, material, unit, sell_by_pack,
      pack_qty, pack_pieces, pack_weight_kg, weight_per_1000_kg,
      benchmark_price_rub, benchmark_in_stock, discount_percent,
      storefront_price_rub, price_per_pack_rub, price_per_piece_rub,
      price_per_kg_rub, is_active, updated_at
    ) VALUES (
      @sku, @slug, @name, @search_text, @diameter, @length_mm, @strength_class,
      @hardness, @is_high_strength, @coating, @material, 'уп', 1,
      1, 1, 0, 0,
      @benchmark_price_rub, 1, @discount_percent,
      @storefront_price_rub, @price_per_pack_rub, @price_per_piece_rub,
      0, 1, datetime('now')
    )
    ON CONFLICT(sku) DO NOTHING
    RETURNING id
  `);

  let linkedExisting = 0;
  let activatedPriceless = 0;
  let addedFromWarehouse = 0;
  let skippedNoPrice = 0;

  const tx = db.transaction(() => {
    for (const st of stockRows) {
      const attrs = parseFastenerAttributes(st.legacy_name, null);
      const stdDigits = extractStdDigits(st.legacy_name);
      const dKey = (attrs.diameter ?? "").toUpperCase();
      const lKey = attrs.lengthMm ?? 0;

      const candidates = byDimKey.get(`${dKey}|${lKey}`) ?? [];
      let matched: (typeof productRows)[number] | null = null;

      if (candidates.length > 0) {
        let bestScore = -1;
        for (const c of candidates) {
          let score = 10;
          if (stdDigits && c.standard_code && c.standard_code.includes(stdDigits)) {
            score += 40;
          }
          if (
            attrs.strengthClass &&
            c.strength_class &&
            c.strength_class.toUpperCase() === attrs.strengthClass.toUpperCase()
          ) {
            score += 20;
          }
          if (c.price_per_pack_rub > 0) {
            score += 15;
          }
          if (score > bestScore) {
            bestScore = score;
            matched = c;
          }
        }
        if (bestScore < 25 && stdDigits) {
          matched = null;
        }
      }

      if (matched) {
        linkStockStmt.run(matched.id, st.id);
        linkedExisting += 1;

        // Если в каталоге эта позиция была без цены (0 ₽), а у нас есть складская цена — активируем ниже рынка!
        if (matched.price_per_pack_rub <= 0 && st.cost_price_rub > 0) {
          const disc = generateFixedBenchmarkDiscount(1.5, 3.0);
          const lowerPrice = Math.round(st.cost_price_rub * (1 - disc / 100) * 100) / 100;
          activateZeroPriceStmt.run(
            st.cost_price_rub,
            disc,
            lowerPrice,
            lowerPrice,
            lowerPrice,
            matched.id
          );
          activatedPriceless += 1;
        }
        continue;
      }

      // Позиции нет в базе — добавляем со склада с ценой ниже рынка (-1.5..-3%), если есть базовая цена > 0
      if (st.cost_price_rub <= 0) {
        skippedNoPrice += 1;
        continue;
      }

      const disc = generateFixedBenchmarkDiscount(1.5, 3.0);
      const lowerPrice = Math.round(st.cost_price_rub * (1 - disc / 100) * 100) / 100;
      const sku = `EL-${st.legacy_bitrix_id ?? st.id}`;
      const slug = `${slugify(st.legacy_name)}-${sku.toLowerCase()}`;

      const inserted = insertProductStmt.get({
        sku,
        slug,
        name: st.legacy_name,
        search_text: `${sku} ${attrs.searchText}`,
        diameter: attrs.diameter,
        length_mm: attrs.lengthMm,
        strength_class: attrs.strengthClass,
        hardness: attrs.hardness,
        is_high_strength: attrs.isHighStrength ? 1 : 0,
        coating: attrs.coating,
        material: attrs.material,
        benchmark_price_rub: st.cost_price_rub,
        discount_percent: disc,
        storefront_price_rub: lowerPrice,
        price_per_pack_rub: lowerPrice,
        price_per_piece_rub: lowerPrice,
      }) as { id: number } | undefined;

      if (inserted?.id) {
        linkStockStmt.run(inserted.id, st.id);
        addedFromWarehouse += 1;
      }
    }
  });

  tx();

  console.log(
    `✅ Сопоставление склада завершено: привязано к каталогу=${linkedExisting}, активировано без цены=${activatedPriceless}, добавлено новых со склада=${addedFromWarehouse}, пропущено без цены=${skippedNoPrice}`
  );
  closeDb();
}

if (require.main === module) {
  reconcileWarehouseWithCatalog();
}
