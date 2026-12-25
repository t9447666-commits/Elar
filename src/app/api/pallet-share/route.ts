import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { initializeSchema } from "@/lib/db/schema";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      items?: Array<{
        sku: string;
        name: string;
        packs: number;
        packPieces: number;
        packWeightKg: number;
        pricePerPackRub: number;
      }>;
      totalRub?: number;
      totalWeightKg?: number;
    };

    const items = Array.isArray(body.items) ? body.items.slice(0, 50) : [];
    if (items.length === 0) {
      return NextResponse.json(
        { error: "Корзина пуста" },
        { status: 400 }
      );
    }

    const db = getDb();
    initializeSchema(db);

    const token = `p_${crypto.randomBytes(5).toString("hex")}`;
    db.prepare(
      `INSERT INTO pallet_shares (token, items_json, total_rub, total_weight_kg)
       VALUES (?, ?, ?, ?)`
    ).run(
      token,
      JSON.stringify(items),
      Number(body.totalRub) || 0,
      Number(body.totalWeightKg) || 0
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
