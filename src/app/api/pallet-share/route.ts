import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface ShareInputItem {
  sku?: string;
  pieces?: number;
  packs?: number;
}

interface ProductRow {
  sku: string;
  name: string;
  packPieces: number;
  packWeightKg: number;
  weightPer1000Kg: number;
  pricePerPackRub: number;
  pricePerPieceRub: number;
  managerDiscountPercent: number;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      items?: ShareInputItem[];
    };

    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 80) : [];
    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "Ваш заказ пуст" },
        { status: 400 }
      );
    }

    const db = getDb();
    const findProd = db.prepare(
      `SELECT
         sku,
         name,
         pack_pieces AS packPieces,
         pack_weight_kg AS packWeightKg,
         weight_per_1000_kg AS weightPer1000Kg,
         price_per_pack_rub AS pricePerPackRub,
         price_per_piece_rub AS pricePerPieceRub,
         manager_discount_percent AS managerDiscountPercent
       FROM products
       WHERE sku = ? AND is_active = 1 AND is_frozen = 0 AND price_per_pack_rub > 0
       LIMIT 1`
    );

    const verifiedItems: Array<{
      sku: string;
      name: string;
      pieces: number;
      packs: number;
      packPieces: number;
      pieceWeightKg: number;
      packWeightKg: number;
      pricePerPieceRub: number;
      pricePerPackRub: number;
    }> = [];
    let totalRub = 0;
    let totalWeightKg = 0;

    for (const raw of rawItems) {
      const sku = typeof raw.sku === "string" ? raw.sku.trim() : "";
      if (!sku) continue;

      const prod = findProd.get(sku) as ProductRow | undefined;
      if (!prod) continue;

      const safePackPieces = Math.max(1, prod.packPieces || 1);
      const pieces =
        typeof raw.pieces === "number" && Number.isFinite(raw.pieces) && raw.pieces > 0
          ? Math.floor(raw.pieces)
          : Math.floor((Number(raw.packs) || 0) * safePackPieces);

      if (pieces < 1 || pieces > 50_000_000) continue;

      const discount = Math.min(Math.max(Number(prod.managerDiscountPercent) || 0, 0), 40);
      const factor = 1 - discount / 100;
      const basePiecePrice =
        prod.pricePerPieceRub > 0
          ? prod.pricePerPieceRub
          : prod.pricePerPackRub / safePackPieces;
      const effectivePiecePrice = Number((basePiecePrice * factor).toFixed(4));
      const effectivePackPrice = Number((prod.pricePerPackRub * factor).toFixed(2));
      const pieceWeightKg =
        prod.weightPer1000Kg > 0
          ? prod.weightPer1000Kg / 1000
          : prod.packWeightKg > 0
            ? prod.packWeightKg / safePackPieces
            : 0;

      verifiedItems.push({
        sku: prod.sku,
        name: prod.name,
        pieces,
        packs: Math.max(1, Math.ceil(pieces / safePackPieces)),
        packPieces: safePackPieces,
        pieceWeightKg,
        packWeightKg: Number(prod.packWeightKg) || 0,
        pricePerPieceRub: effectivePiecePrice,
        pricePerPackRub: effectivePackPrice,
      });

      totalRub += effectivePiecePrice * pieces;
      totalWeightKg += pieceWeightKg * pieces;
    }

    if (verifiedItems.length === 0) {
      return NextResponse.json(
        { error: "Нет доступных товаров для сохранения заказа" },
        { status: 400 }
      );
    }

    const token = `p_${crypto.randomBytes(5).toString("hex")}`;
    db.prepare(
      `INSERT INTO pallet_shares (token, items_json, total_rub, total_weight_kg)
       VALUES (?, ?, ?, ?)`
    ).run(
      token,
      JSON.stringify(verifiedItems),
      Number(totalRub.toFixed(2)),
      Number(totalWeightKg.toFixed(2))
    );

    return NextResponse.json({ token });
  } catch (err) {
    console.error("pallet-share error:", err);
    return NextResponse.json(
      { error: "Не удалось сохранить паллету" },
      { status: 500 }
    );
  }
}
