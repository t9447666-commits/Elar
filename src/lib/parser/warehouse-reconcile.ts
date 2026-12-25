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

function detectStrictKind(text: string): string {
  const l = text.toLowerCase();
  if (/сверл/i.test(l)) return "сверло";
  if (/бур(?:\s|$)/i.test(l)) return "бур";
  if (/пресс-масленк/i.test(l)) return "пресс-масленка";
  if (/вставк/i.test(l)) return "вставка";
  if (/стяжк/i.test(l)) return "стяжка";
  if (/пробк/i.test(l)) return "пробка";
  if (/заглушк/i.test(l)) return "заглушка";
  if (/анкер/i.test(l)) return "анкер";
  if (/дюбел/i.test(l)) return "дюбель";
  if (/шпонк/i.test(l)) return "шпонка";
  if (/штифт/i.test(l)) return "штифт";
  if (/шплинт/i.test(l)) return "шплинт";
  if (/закл[её]пк/i.test(l)) return "заклепка";
  if (/шайб|гровер/i.test(l)) return "шайба";
  if (/кольц/i.test(l)) return "кольцо";
  if (/гайк/i.test(l)) return "гайка";
  if (/болт/i.test(l)) return "болт";
  if (/винт/i.test(l)) return "винт";
  if (/шпильк|штанг/i.test(l)) return "шпилька";
  if (/саморез|шуруп/i.test(l)) return "саморез";
  return "other";
}

function detectStrictFinish(text: string, coating?: string | null, material?: string | null): string {
  const l = `${text} ${coating ?? ""} ${material ?? ""}`.toLowerCase();
  if (/\ba4\b|\bа4\b/i.test(l)) return "A4";
  if (/\ba2\b|\bа2\b|нерж/i.test(l)) return "A2";
  if (/латун|\bms\b/i.test(l)) return "MS";
  if (/полиамид/i.test(l)) return "PA";
  if (/горяч.*цинк|\bhdg\b/i.test(l)) return "HDG";
  if (/желт.*цинк|\byzn\b/i.test(l)) return "YZN";
  if (/цинк|\bzn\b|цб/i.test(l)) return "ZN";
  return "ST";
}

/**
 * Строго сопоставляет собственный склад (warehouse_stock) с базой products:
 * 1) Сбрасывает старые неточные привязки и привязывает только при полном совпадении
 *    типа, стандарта, размера, класса прочности и материала/покрытия;
 * 2) Если позиции со склада нет в каталоге — добавляет её на витрину со старой ценой склада
 *    (без записи в benchmark_price_rub, чтобы не путать со сверкой конкурентов).
 */
export function reconcileWarehouseWithCatalog() {
  const db = getDb();
  initializeSchema(db);

  // Сбрасываем старые неточные привязки, чтобы исключить склейку разных шайб/болтов
  db.exec("UPDATE warehouse_stock SET product_id = NULL;");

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

  const productRows = db
    .prepare(
      `SELECT p.id, p.sku, p.name, p.diameter, p.length_mm, p.strength_class, p.coating, p.material, p.price_per_pack_rub, s.code AS standard_code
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
    coating: string | null;
    material: string | null;
    price_per_pack_rub: number;
    standard_code: string | null;
  }>;

  const byKind = new Map<string, typeof productRows>();
  for (const p of productRows) {
    const k = detectStrictKind(p.name);
    const arr = byKind.get(k) ?? [];
    arr.push(p);
    byKind.set(k, arr);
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
      const stKind = detectStrictKind(st.legacy_name);
      const stFinish = detectStrictFinish(st.legacy_name, attrs.coating, attrs.material);
      const stDia = (attrs.diameter ?? "").toUpperCase();
      const stLen = attrs.lengthMm ?? null;
      const stStr = (attrs.strengthClass ?? "").replace(".", ",");

      const candidates = byKind.get(stKind) ?? [];
      let matched: (typeof productRows)[number] | null = null;

      for (const c of candidates) {
        const cDia = (c.diameter ?? "").toUpperCase();
        if (stDia && cDia && stDia !== cDia) continue;
        if (stDia && !cDia && !c.name.toUpperCase().includes(stDia)) continue;

        if (stLen !== null) {
          if (c.length_mm === null || Math.abs(c.length_mm - stLen) > 0.2) continue;
        } else if (c.length_mm !== null && c.length_mm > 0) {
          continue;
        }

        if (stdDigits) {
          const cStdDigits = extractStdDigits(c.standard_code ?? c.name);
          if (cStdDigits && cStdDigits !== stdDigits) continue;
        }

        const cFinish = detectStrictFinish(c.name, c.coating, c.material);
        if (stFinish !== cFinish) continue;

        if (stStr && c.strength_class) {
          const cStr = c.strength_class.replace(".", ",");
          if (stStr !== cStr) continue;
        }

        matched = c;
        break;
      }

      if (matched) {
        linkStockStmt.run(matched.id, st.id);
        linkedExisting += 1;

        if (matched.price_per_pack_rub <= 0 && st.cost_price_rub > 0) {
          // Оставляем старую цену склада (benchmark_price_rub = 0, т.к. конкурентов нет)
          const oldPrice = Math.round(st.cost_price_rub * 100) / 100;
          activateZeroPriceStmt.run(
            0,
            0,
            oldPrice,
            oldPrice,
            oldPrice,
            matched.id
          );
          activatedPriceless += 1;
        }
        continue;
      }

      // Позиции нет в каталоге — добавляем со склада по старой цене (если цена > 0)
      if (st.cost_price_rub <= 0) {
        skippedNoPrice += 1;
        continue;
      }

      const oldPrice = Math.round(st.cost_price_rub * 100) / 100;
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
        benchmark_price_rub: 0,
        discount_percent: 0,
        storefront_price_rub: oldPrice,
        price_per_pack_rub: oldPrice,
        price_per_piece_rub: oldPrice,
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
