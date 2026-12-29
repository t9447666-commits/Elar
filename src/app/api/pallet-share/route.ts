import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

interface ShareInputItem {
  sku?: string;
  packs?: number;
}

interface ProductRow {
  sku: string;
  name: string;
  packPieces: number;
  packWeightKg: number;
  pricePerPackRub: number;
  managerDiscountPercent: number;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      items?: ShareInputItem[];
    };

    const rawItems = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "Корзина пуста" },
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
         price_per_pack_rub AS pricePerPackRub,
         manager_discount_percent AS managerDiscountPercent
       FROM products
       WHERE sku = ? AND is_active = 1 AND is_frozen = 0 AND price_per_pack_rub > 0
       LIMIT 1`
    );

    const verifiedItems: Array<{
      sku: string;
      name: string;
      packs: number;
      packPieces: number;
      packWeightKg: number;
      pricePerPackRub: number;
    }> = [];
    let totalRub = 0;
    let totalWeightKg = 0;

    for (const raw of rawItems) {
      const sku = typeof raw.sku === "string" ? raw.sku.trim() : "";
      const packs = Math.floor(Number(raw.packs) || 0);
      if (!sku || packs < 1 || packs > 100000) continue;

      const prod = findProd.get(sku) as ProductRow | undefined;
      if (!prod) continue;

      const discount = Math.min(Math.max(Number(prod.managerDiscountPercent) || 0, 0), 40);
      const effectivePrice = Number(
        (prod.pricePerPackRub * (1 - discount / 100)).toFixed(2)
      );
      const weightKg = Number(prod.packWeightKg) || 0;

      verifiedItems.push({
        sku: prod.sku,
        name: prod.name,
        packs,
        packPieces: prod.packPieces,
        packWeightKg: weightKg,
        pricePerPackRub: effectivePrice,
      });

      totalRub += effectivePrice * packs;
      totalWeightKg += weightKg * packs;
    }

    if (verifiedItems.length === 0) {
      return NextResponse.json(
        { error: "Нет доступных товаров для сохранения паллеты" },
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
