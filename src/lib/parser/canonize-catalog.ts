import { closeDb, getDb } from "../db";
import { initializeSchema } from "../db/schema";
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

export function runCatalogCanonization() {
  const db = getDb();
  initializeSchema(db);

  // 1. Удаляем непрофильные позиции чужого бренда из warehouse_stock
  const delInfo = db
    .prepare(
      "DELETE FROM warehouse_stock WHERE LOWER(legacy_name) LIKE '%screpa%' OR LOWER(legacy_name) LIKE '%скрепа%'"
    )
    .run();
  console.log(`🧹 Удалено чужих/непрофильных позиций из warehouse_stock: ${delInfo.changes}`);

  const rows = db
    .prepare(
      `SELECT
        p.id, p.sku, p.name, p.diameter, p.length_mm AS lengthMm,
        p.strength_class AS strengthClass, p.hardness, p.is_high_strength AS isHighStrength,
        p.coating, p.material,
        c.slug AS categorySlug,
        s.code AS standardCode
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN standards s ON s.id = p.standard_id`
    )
    .all() as Array<{
    id: number;
    sku: string;
    name: string;
    diameter: string | null;
    lengthMm: number | null;
    strengthClass: string | null;
    hardness: string | null;
    isHighStrength: number;
    coating: string | null;
    material: string | null;
    categorySlug: string | null;
    standardCode: string | null;
  }>;

  const insertSupplierMap = db.prepare(`
    INSERT INTO supplier_sku_map (product_id, supplier_code, supplier_sku, supplier_raw_name, updated_at)
    VALUES (?, 'smetiz', ?, ?, datetime('now'))
    ON CONFLICT(supplier_code, supplier_sku) DO UPDATE SET
      product_id = excluded.product_id,
      updated_at = datetime('now')
  `);

  const updateProduct = db.prepare(`
    UPDATE products
    SET sku = ?,
        slug = ?,
        name = ?,
        search_text = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `);

  const rejectProduct = db.prepare(`
    UPDATE products
    SET is_active = 0,
        is_frozen = 1,
        freeze_reason = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `);

  let canonized = 0;
  let rejected = 0;

  const tx = db.transaction(() => {
    for (const r of rows) {
      const isDonorSku = !r.sku.startsWith("EL-");
      const elarSku = isDonorSku ? `EL-${100000 + r.id}` : r.sku;

      if (isDonorSku) {
        insertSupplierMap.run(r.id, r.sku, r.name);
      }

      const res = canonizeToElarStandard({
        rawName: r.name,
        standardCode: r.standardCode,
        diameter: r.diameter,
        lengthMm: r.lengthMm,
        strengthClass: r.strengthClass,
        hardness: r.hardness,
        coating: r.coating,
        material: r.material,
        categorySlug: r.categorySlug,
      });

      if (!res.ok) {
        rejectProduct.run(res.rejectReason || "Отклонено шлюзом ЭЛАР", r.id);
        rejected += 1;
        continue;
      }

      const analogs = getAnalogCodes(r.standardCode ?? null);
      const searchText = [
        elarSku,
        res.canonicalName,
        r.standardCode ?? "",
        analogs.join(" "),
        r.diameter ?? "",
        r.diameter && r.lengthMm ? `${r.diameter}x${r.lengthMm}` : "",
        r.diameter && r.lengthMm
          ? `${r.diameter.replace(/^M/i, "")}x${r.lengthMm}`
          : "",
        r.strengthClass ?? "",
        r.hardness ?? "",
        r.isHighStrength ? "высокопрочный" : "",
        r.coating ?? "",
        /\bHDG\b/.test(res.canonicalName) ? "горячий цинк hdg" : "",
        /\bYZN\b/.test(res.canonicalName) ? "желтый цинк yzn" : "",
        r.material ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .replace(/х/g, "x")
        .replace(/м(?=\d)/g, "m")
        .replace(/\s+/g, " ")
        .trim();

      const newSlug = `${slugify(res.canonicalName)}-${elarSku.toLowerCase()}`;
      updateProduct.run(elarSku, newSlug, res.canonicalName, searchText, r.id);
      canonized += 1;
    }
  });

  tx();

  console.log(
    `✅ Канонизация базы ЭЛАР завершена: приведено к стандарту=${canonized}, отклонено шлюзом=${rejected}`
  );
  closeDb();
}

if (require.main === module) {
  runCatalogCanonization();
}
