import { getDb } from "@/lib/db";
import { sanitizeAndEstimateWeightPer1000Kg } from "@/lib/parser/fastener-normalizer";

function main() {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT id, sku, name, diameter, length_mm AS lengthMm,
              weight_per_1000_kg AS weightPer1000Kg,
              pack_pieces AS packPieces,
              pack_weight_kg AS packWeightKg,
              price_per_piece_rub AS pricePerPieceRub,
              price_per_kg_rub AS pricePerKgRub
       FROM products
       WHERE is_active = 1`
    )
    .all() as Array<{
    id: number;
    sku: string;
    name: string;
    diameter: string | null;
    lengthMm: number | null;
    weightPer1000Kg: number;
    packPieces: number;
    packWeightKg: number;
    pricePerPieceRub: number;
    pricePerKgRub: number;
  }>;

  const updateStmt = db.prepare(`
    UPDATE products
    SET weight_per_1000_kg = ?,
        pack_weight_kg = ?,
        price_per_kg_rub = ?
    WHERE id = ?
  `);

  let updated = 0;
  let fixedAnomalies = 0;
  let filledZeros = 0;

  const tx = db.transaction(() => {
    for (const r of rows) {
      const sanitized = sanitizeAndEstimateWeightPer1000Kg({
        name: r.name,
        diameter: r.diameter,
        lengthMm: r.lengthMm,
        rawWeightPer1000Kg: r.weightPer1000Kg,
        packPieces: r.packPieces,
      });

      if (sanitized <= 0) continue;

      const changed =
        Math.abs(sanitized - (r.weightPer1000Kg || 0)) > 0.001 ||
        (r.weightPer1000Kg > 500 && sanitized < r.weightPer1000Kg);

      if (!changed) continue;

      if ((r.weightPer1000Kg || 0) <= 0) filledZeros += 1;
      else if (r.weightPer1000Kg > 500) fixedAnomalies += 1;

      const safePackPieces = Math.max(1, r.packPieces || 1);
      const newPackWeight =
        Math.round(((sanitized * safePackPieces) / 1000) * 1000) / 1000;
      const newPricePerKg =
        r.pricePerPieceRub > 0
          ? Math.round(((r.pricePerPieceRub * 1000) / sanitized) * 100) / 100
          : r.pricePerKgRub;

      updateStmt.run(sanitized, newPackWeight, newPricePerKg, r.id);
      updated += 1;
    }
  });
  tx();

  console.log(
    JSON.stringify(
      {
        totalChecked: rows.length,
        updated,
        fixedAnomalies,
        filledZeros,
      },
      null,
      2
    )
  );
}

main();
