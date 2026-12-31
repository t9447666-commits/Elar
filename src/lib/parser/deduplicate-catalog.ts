import { closeDb, getDb } from "../db";
import { rebuildProductsFts } from "../db/fts";
import { initializeSchema } from "../db/schema";
import { recalculateLowestMarketPrices } from "../pricing/price-engine";
import { canonizeToElarStandard } from "./elar-naming-canonizer";
import { getAnalogCodes } from "./fastener-normalizer";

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

interface ProductRow {
  id: number;
  sku: string;
  name: string;
  rawName: string | null;
  diameter: string | null;
  lengthMm: number | null;
  strengthClass: string | null;
  hardness: string | null;
  isHighStrength: number;
  coating: string | null;
  material: string | null;
  categoryId: number | null;
  categorySlug: string | null;
  standardCode: string | null;
  isActive: number;
  isFrozen: number;
  benchmarkInStock: number;
  packPieces: number;
  packWeightKg: number;
  pricePerPackRub: number;
  pricePerPieceRub: number;
  hasWarehouse: number;
  hasOrderItems: number;
}

export function runCatalogDeduplication() {
  const db = getDb();
  initializeSchema(db);
  // Отключаем построчные FTS-триггеры на время пакетной переканонизации и склейки (в конце вызывается полный rebuildProductsFts)
  db.exec(`
    DROP TRIGGER IF EXISTS trg_products_fts_au;
    DROP TRIGGER IF EXISTS trg_products_fts_ad;
  `);

  const beforeTotal = (
    db.prepare("SELECT COUNT(*) AS cnt FROM products").get() as { cnt: number }
  ).cnt;
  const beforeActive = (
    db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM products WHERE is_active = 1 AND is_frozen = 0 AND price_per_pack_rub > 0"
      )
      .get() as { cnt: number }
  ).cnt;

  // Обновляем таблицу соответствия стандартов DIN <-> ГОСТ <-> ISO по актуальному справочнику
  const allStds = db
    .prepare("SELECT id, code FROM standards")
    .all() as Array<{ id: number; code: string }>;
  const updStdAnalogs = db.prepare(
    "UPDATE standards SET analog_codes = ? WHERE id = ?"
  );
  const txStds = db.transaction(() => {
    for (const st of allStds) {
      updStdAnalogs.run(JSON.stringify(getAnalogCodes(st.code)), st.id);
    }
  });
  txStds();

  // Фаза 1: Точная переканонизация из supplier_raw_name
  const rows = db
    .prepare(
      `SELECT
        p.id, p.sku, p.name,
        (SELECT m.supplier_raw_name FROM supplier_sku_map m WHERE m.product_id = p.id ORDER BY CASE WHEN m.supplier_code = 'smetiz' THEN 0 ELSE 1 END, m.id ASC LIMIT 1) AS rawName,
        p.diameter, p.length_mm AS lengthMm,
        p.strength_class AS strengthClass, p.hardness, p.is_high_strength AS isHighStrength,
        p.coating, p.material, p.category_id AS categoryId,
        c.slug AS categorySlug, s.code AS standardCode,
        p.is_active AS isActive, p.is_frozen AS isFrozen,
        p.benchmark_in_stock AS benchmarkInStock,
        p.pack_pieces AS packPieces,
        p.pack_weight_kg AS packWeightKg,
        p.price_per_pack_rub AS pricePerPackRub,
        p.price_per_piece_rub AS pricePerPieceRub,
        EXISTS(SELECT 1 FROM warehouse_stock w WHERE w.product_id = p.id) AS hasWarehouse,
        EXISTS(SELECT 1 FROM order_items oi WHERE oi.product_id = p.id) AS hasOrderItems
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN standards s ON s.id = p.standard_id`
    )
    .all() as ProductRow[];

  const updCanon = db.prepare(
    `UPDATE products SET name = ?, slug = ?, search_text = ?, diameter_mm = ?, updated_at = datetime('now') WHERE id = ?`
  );

  let recanonized = 0;
  const txPhase1 = db.transaction(() => {
    for (const r of rows) {
      const sourceName = r.rawName || r.name;
      const res = canonizeToElarStandard({
        rawName: sourceName,
        standardCode: r.standardCode,
        diameter: r.diameter,
        lengthMm: r.lengthMm,
        strengthClass: r.strengthClass,
        hardness: r.hardness,
        coating: r.coating,
        material: r.material,
        categorySlug: r.categorySlug,
      });
      if (!res.ok) continue;

      r.name = res.canonicalName;
      const searchText = [
        r.sku,
        res.canonicalName,
        r.standardCode ?? "",
        r.diameter ?? "",
        r.diameter && r.lengthMm ? `${r.diameter}x${r.lengthMm}` : "",
        r.diameter && r.lengthMm
          ? `${r.diameter.replace(/^M/i, "")}x${r.lengthMm}`
          : "",
        r.strengthClass ?? "",
        r.hardness ?? "",
        r.isHighStrength ? "высокопрочный" : "",
        r.coating ?? "",
        r.material ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .replace(/х/g, "x")
        .replace(/м(?=\d)/g, "m")
        .replace(/\s+/g, " ")
        .trim();

      const parsedDiaNum = r.diameter
        ? Number.parseFloat(r.diameter.replace(/[^0-9.,]/g, "").replace(",", "."))
        : Number.NaN;
      const diaMm = Number.isFinite(parsedDiaNum) && parsedDiaNum > 0 ? parsedDiaNum : null;

      const tempSlug = `${slugify(res.canonicalName)}-${r.sku.toLowerCase()}`;
      updCanon.run(res.canonicalName, tempSlug, searchText, diaMm, r.id);
      recanonized += 1;
    }
  });
  txPhase1();
  // Фаза 2: Группировка истинных дублей по точному имени и перепривязка связей на Master SKU
  const groups = new Map<string, ProductRow[]>();
  for (const r of rows) {
    const key = r.name.trim().toLowerCase();
    const list = groups.get(key);
    if (list) list.push(r);
    else groups.set(key, [r]);
  }

  const updWarehouse = db.prepare("UPDATE warehouse_stock SET product_id = ? WHERE product_id = ?");
  const updOrderItems = db.prepare("UPDATE order_items SET product_id = ? WHERE product_id = ?");
  const updSupplierMap = db.prepare("UPDATE supplier_sku_map SET product_id = ? WHERE product_id = ?");
  const getOffers = db.prepare(
    "SELECT id, competitor_id AS competitorId, price_rub AS priceRub, in_stock AS inStock FROM competitor_offers WHERE product_id = ?"
  );
  const updOfferProductAndPrice = db.prepare(
    "UPDATE competitor_offers SET product_id = ?, price_rub = ? WHERE id = ?"
  );
  const updOfferPrice = db.prepare(
    "UPDATE competitor_offers SET price_rub = ?, in_stock = MAX(in_stock, ?) WHERE id = ?"
  );
  const delOffer = db.prepare("DELETE FROM competitor_offers WHERE id = ?");
  const delProduct = db.prepare("DELETE FROM products WHERE id = ?");
  const updPackVariants = db.prepare("UPDATE products SET pack_variants_json = ? WHERE id = ?");

  let mergedGroups = 0;
  let removedDuplicates = 0;

  const txPhase2 = db.transaction(() => {
    for (const [, list] of groups) {
      if (list.length <= 1) {
        const single = list[0];
        if (single && single.packPieces > 0 && single.pricePerPackRub > 0) {
          const singleVariant = [
            {
              packPieces: single.packPieces,
              packWeightKg: Math.round((single.packWeightKg || 0) * 100) / 100,
              pricePerPackRub: Math.round(single.pricePerPackRub * 100) / 100,
              pricePerPieceRub: Math.round(single.pricePerPieceRub * 10000) / 10000,
            },
          ];
          updPackVariants.run(JSON.stringify(singleVariant), single.id);
        }
        continue;
      }

      list.sort((a, b) => {
        if (a.hasWarehouse !== b.hasWarehouse) return b.hasWarehouse - a.hasWarehouse;
        if (a.hasOrderItems !== b.hasOrderItems) return b.hasOrderItems - a.hasOrderItems;
        const aOk = a.isActive === 1 && a.isFrozen === 0 && a.pricePerPackRub > 0 ? 1 : 0;
        const bOk = b.isActive === 1 && b.isFrozen === 0 && b.pricePerPackRub > 0 ? 1 : 0;
        if (aOk !== bOk) return bOk - aOk;
        if (a.benchmarkInStock !== b.benchmarkInStock) return b.benchmarkInStock - a.benchmarkInStock;
        const aPrice = a.pricePerPieceRub > 0 ? a.pricePerPieceRub : 99999999;
        const bPrice = b.pricePerPieceRub > 0 ? b.pricePerPieceRub : 99999999;
        if (Math.abs(aPrice - bPrice) > 0.0001) return aPrice - bPrice;
        return a.id - b.id;
      });

      const master = list[0];
      mergedGroups += 1;

      // Собираем все уникальные варианты фасовки (1 кг / 5 кг / 25 кг и т.д.) для переключателя на витрине
      const variantsMap = new Map<
        number,
        {
          packPieces: number;
          packWeightKg: number;
          pricePerPackRub: number;
          pricePerPieceRub: number;
        }
      >();
      for (const item of list) {
        if (item.packPieces > 0 && item.pricePerPackRub > 0) {
          const existingVar = variantsMap.get(item.packPieces);
          if (!existingVar || item.pricePerPackRub < existingVar.pricePerPackRub) {
            variantsMap.set(item.packPieces, {
              packPieces: item.packPieces,
              packWeightKg: Math.round((item.packWeightKg || 0) * 100) / 100,
              pricePerPackRub: Math.round(item.pricePerPackRub * 100) / 100,
              pricePerPieceRub: Math.round(item.pricePerPieceRub * 10000) / 10000,
            });
          }
        }
      }
      const packVariants = Array.from(variantsMap.values()).sort(
        (a, b) => a.packPieces - b.packPieces
      );
      updPackVariants.run(JSON.stringify(packVariants), master.id);

      const masterOffers = new Map<number, { id: number; priceRub: number; inStock: number }>();
      for (const mo of getOffers.all(master.id) as Array<{
        id: number;
        competitorId: number;
        priceRub: number;
        inStock: number;
      }>) {
        masterOffers.set(mo.competitorId, {
          id: mo.id,
          priceRub: mo.priceRub,
          inStock: mo.inStock,
        });
      }

      for (let i = 1; i < list.length; i++) {
        const dup = list[i];
        updWarehouse.run(master.id, dup.id);
        updOrderItems.run(master.id, dup.id);
        updSupplierMap.run(master.id, dup.id);

        const dupOffers = getOffers.all(dup.id) as Array<{
          id: number;
          competitorId: number;
          priceRub: number;
          inStock: number;
        }>;
        for (const doff of dupOffers) {
          const dupPack = Math.max(1, dup.packPieces || 1);
          const masterPack = Math.max(1, master.packPieces || 1);
          const scaledPriceRub =
            doff.priceRub > 0
              ? Math.round((doff.priceRub / dupPack) * masterPack * 100) / 100
              : 0;

          const existing = masterOffers.get(doff.competitorId);
          if (!existing) {
            if (scaledPriceRub > 0) {
              updOfferProductAndPrice.run(master.id, scaledPriceRub, doff.id);
              masterOffers.set(doff.competitorId, {
                id: doff.id,
                priceRub: scaledPriceRub,
                inStock: doff.inStock,
              });
            } else {
              delOffer.run(doff.id);
            }
          } else {
            if (
              scaledPriceRub > 0 &&
              (existing.priceRub <= 0 || scaledPriceRub < existing.priceRub)
            ) {
              updOfferPrice.run(scaledPriceRub, doff.inStock, existing.id);
              existing.priceRub = scaledPriceRub;
            }
            delOffer.run(doff.id);
          }
        }

        delProduct.run(dup.id);
        removedDuplicates += 1;
      }
    }
  });
  txPhase2();

  db.exec(`
    UPDATE warehouse_stock
    SET product_id = NULL
    WHERE product_id IS NOT NULL AND product_id NOT IN (SELECT id FROM products);
    DELETE FROM competitor_offers WHERE product_id NOT IN (SELECT id FROM products);
    DELETE FROM supplier_sku_map WHERE product_id NOT IN (SELECT id FROM products);
    DELETE FROM competitor_offers
    WHERE (
      LOWER(COALESCE(source_url, '')) LIKE '%ankern%'
      OR LOWER(COALESCE(source_url, '')) LIKE '%sormat%'
      OR LOWER(COALESCE(source_url, '')) LIKE '%termoclip%'
      OR LOWER(COALESCE(source_url, '')) LIKE '%stalmax%'
    )
    AND product_id IN (
      SELECT id FROM products
      WHERE LOWER(name) NOT LIKE '%анкер%' AND LOWER(name) NOT LIKE '%дюбел%'
    );
  `);
  const recalc = recalculateLowestMarketPrices();
  console.log(
    `💰 Пересчет цен после склейки: оценено=${recalc.evaluatedProducts}, обновлено=${recalc.repricedProducts}, карантин=${recalc.quarantinedOffers}`
  );

  const ftsRes = rebuildProductsFts(db);
  console.log(
    `🔎 Пересобран FTS5-индекс: ${ftsRes.indexedCount} SKU за ${ftsRes.elapsedMs} мс`
  );

  db.exec("PRAGMA optimize;");

  const afterTotal = (
    db.prepare("SELECT COUNT(*) AS cnt FROM products").get() as { cnt: number }
  ).cnt;
  const afterActive = (
    db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM products WHERE is_active = 1 AND is_frozen = 0 AND price_per_pack_rub > 0"
      )
      .get() as { cnt: number }
  ).cnt;

  console.log(
    `✅ Дедупликация завершена:\n` +
      `   • Переканонизировано из исходников: ${recanonized}\n` +
      `   • Объединено групп дублей: ${mergedGroups}\n` +
      `   • Удалено лишних дублей: ${removedDuplicates}\n` +
      `   • Всего SKU: ${beforeTotal} → ${afterTotal}\n` +
      `   • Активных SKU с ценой: ${beforeActive} → ${afterActive}`
  );
  closeDb();
}

if (require.main === module) {
  runCatalogDeduplication();
}