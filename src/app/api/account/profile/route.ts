import { NextRequest, NextResponse } from "next/server";
import {
  getCurrentCustomerProfile,
  type CustomerProfileDTO,
} from "@/lib/auth/customer-auth";
import { getDb } from "@/lib/db";
import type { PublicProductDTO } from "@/lib/db/public-queries";
import { createOrderQuoteToken } from "@/lib/integrations/inn-scoring";
import { getBlueprintPath } from "@/lib/media/blueprint-map";
import { getClientIp } from "@/lib/security/shield";

export interface CustomerOrderHistoryItem {
  sku: string;
  name: string;
  qty: number;
  unit: string;
  unitPriceRub: number;
  lineTotalRub: number;
  currentProduct: PublicProductDTO | null;
}

export interface CustomerOrderHistoryRow {
  id: number;
  orderNumber: string;
  status: string;
  totalRub: number;
  totalWeightKg: number;
  createdAt: string;
  quoteUrl: string;
  items: CustomerOrderHistoryItem[];
}

function getCustomerOrders(
  profile: CustomerProfileDTO
): CustomerOrderHistoryRow[] {
  const db = getDb();
  const whereClause = profile.isVerifiedInn
    ? "(o.customer_id = ? OR o.customer_inn = ?)"
    : "(o.customer_id = ? OR (o.customer_inn = ? AND LOWER(COALESCE(o.contact_email, '')) = ?))";
  const args = profile.isVerifiedInn
    ? [profile.id, profile.inn]
    : [profile.id, profile.inn, profile.email];

  const orders = db
    .prepare(
      `SELECT o.id, o.order_number AS orderNumber, o.status,
              o.total_rub AS totalRub, o.total_weight_kg AS totalWeightKg,
              o.created_at AS createdAt
       FROM orders o
       WHERE ${whereClause}
       ORDER BY o.id DESC
       LIMIT 30`
    )
    .all(...args) as Array<{
    id: number;
    orderNumber: string;
    status: string;
    totalRub: number;
    totalWeightKg: number;
    createdAt: string;
  }>;

  if (orders.length === 0) return [];

  const itemsStmt = db.prepare(
    `SELECT oi.sku, oi.name, oi.qty, oi.unit,
            oi.unit_price_rub AS unitPriceRub, oi.line_total_rub AS lineTotalRub,
            p.id AS pId, p.slug AS pSlug, p.name AS pName,
            c.slug AS catSlug, c.name AS catName, s.code AS stdCode,
            p.diameter, p.length_mm AS lengthMm, p.strength_class AS strengthClass,
            p.hardness, p.is_high_strength AS isHighStrength, p.coating, p.material,
            p.pack_pieces AS packPieces, p.pack_weight_kg AS packWeightKg,
            p.weight_per_1000_kg AS weightPer1000Kg,
            p.price_per_pack_rub AS pricePerPackRub,
            p.price_per_piece_rub AS pricePerPieceRub,
            p.price_per_kg_rub AS pricePerKgRub,
            p.manager_discount_percent AS managerDiscountPercent,
            p.benchmark_in_stock AS benchmarkInStock,
            p.remote_stock_label AS remoteStockLabel,
            p.is_active AS pActive, p.is_frozen AS pFrozen
     FROM order_items oi
     LEFT JOIN products p ON p.sku = oi.sku
     LEFT JOIN categories c ON c.id = p.category_id
     LEFT JOIN standards s ON s.id = p.standard_id
     WHERE oi.order_id = ?
     ORDER BY oi.id ASC`
  );

  const clientDiscountFactor = Math.max(
    0,
    1 - (profile.personalDiscountPercent || 0) / 100
  );

  return orders.map((ord) => {
    const rawItems = itemsStmt.all(ord.id) as Array<{
      sku: string;
      name: string;
      qty: number;
      unit: string;
      unitPriceRub: number;
      lineTotalRub: number;
      pId: number | null;
      pSlug: string | null;
      pName: string | null;
      catSlug: string | null;
      catName: string | null;
      stdCode: string | null;
      diameter: string | null;
      lengthMm: number | null;
      strengthClass: string | null;
      hardness: string | null;
      isHighStrength: number | null;
      coating: string | null;
      material: string | null;
      packPieces: number | null;
      packWeightKg: number | null;
      weightPer1000Kg: number | null;
      pricePerPackRub: number | null;
      pricePerPieceRub: number | null;
      pricePerKgRub: number | null;
      managerDiscountPercent: number | null;
      benchmarkInStock: number | null;
      remoteStockLabel: string | null;
      pActive: number | null;
      pFrozen: number | null;
    }>;

    const items: CustomerOrderHistoryItem[] = rawItems.map((it) => {
      let currentProduct: PublicProductDTO | null = null;
      if (
        it.pId &&
        it.pSlug &&
        it.pName &&
        it.pActive === 1 &&
        it.pFrozen === 0 &&
        (it.pricePerPackRub ?? 0) > 0
      ) {
        const safePackPieces = Math.max(1, it.packPieces || 1);
        const skuFactor = Math.max(0, 1 - (it.managerDiscountPercent || 0) / 100);
        const totalFactor = Math.min(skuFactor, clientDiscountFactor);
        const basePiece =
          (it.pricePerPieceRub ?? 0) > 0
            ? it.pricePerPieceRub!
            : it.pricePerPackRub! / safePackPieces;
        const pieceWeightKg =
          (it.weightPer1000Kg ?? 0) > 0
            ? it.weightPer1000Kg! / 1000
            : (it.packWeightKg ?? 0) > 0
              ? it.packWeightKg! / safePackPieces
              : 0;

        currentProduct = {
          id: it.pId,
          sku: it.sku,
          slug: it.pSlug,
          name: it.pName,
          categorySlug: it.catSlug,
          categoryName: it.catName,
          standardCode: it.stdCode,
          analogCodes: [],
          diameter: it.diameter,
          lengthMm: it.lengthMm,
          strengthClass: it.strengthClass,
          hardness: it.hardness,
          isHighStrength: it.isHighStrength === 1,
          coating: it.coating,
          material: it.material,
          unit: "шт",
          packPieces: safePackPieces,
          packWeightKg: it.packWeightKg || 0,
          pieceWeightKg: Math.round(pieceWeightKg * 100000) / 100000,
          weightPer1000Kg: it.weightPer1000Kg || 0,
          pricePerPackRub: Math.round(it.pricePerPackRub! * totalFactor * 100) / 100,
          pricePerPieceRub: Math.round(basePiece * totalFactor * 10000) / 10000,
          pricePerKgRub: Math.round((it.pricePerKgRub ?? 0) * totalFactor * 100) / 100,
          inStock: it.benchmarkInStock === 1 || Boolean(it.remoteStockLabel),
          lomonosovQty: 0,
          remoteInStock: it.benchmarkInStock === 1 || Boolean(it.remoteStockLabel),
          remoteStockLabel:
            it.remoteStockLabel ?? (it.benchmarkInStock === 1 ? "в наличии" : null),
          blueprintPath: getBlueprintPath(it.pName, it.catName),
          packVariants: [],
        };
      }

      return {
        sku: it.sku,
        name: it.name,
        qty: it.qty,
        unit: it.unit,
        unitPriceRub: it.unitPriceRub,
        lineTotalRub: it.lineTotalRub,
        currentProduct,
      };
    });

    const token = createOrderQuoteToken(ord.orderNumber);
    return {
      ...ord,
      quoteUrl: `/orders/${ord.orderNumber}/quote?token=${token}`,
      items,
    };
  });
}

export async function GET() {
  const profile = await getCurrentCustomerProfile();
  if (!profile) {
    return NextResponse.json({ authenticated: false, profile: null, orders: [] });
  }
  const orders = getCustomerOrders(profile);
  return NextResponse.json({ authenticated: true, profile, orders });
}

export async function PATCH(request: NextRequest) {
  const profile = await getCurrentCustomerProfile();
  if (!profile) {
    return NextResponse.json({ error: "Требуется вход в кабинет" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      contactName?: string;
      contactPhone?: string;
      defaultDeliveryAddress?: string;
      newsletterSubscribed?: boolean;
      newsletterCategories?: string[];
    };

    const db = getDb();
    const contactName =
      typeof body.contactName === "string"
        ? body.contactName.trim().slice(0, 120) || null
        : profile.contactName;
    const contactPhone =
      typeof body.contactPhone === "string"
        ? body.contactPhone.trim().slice(0, 40)
        : profile.contactPhone;
    const defaultDeliveryAddress =
      typeof body.defaultDeliveryAddress === "string"
        ? body.defaultDeliveryAddress.trim().slice(0, 300) || null
        : profile.defaultDeliveryAddress;

    const subFlag =
      typeof body.newsletterSubscribed === "boolean"
        ? body.newsletterSubscribed
          ? 1
          : 0
        : profile.newsletterSubscribed
          ? 1
          : 0;

    const categoriesJson = Array.isArray(body.newsletterCategories)
      ? JSON.stringify(body.newsletterCategories.slice(0, 20).map(String))
      : JSON.stringify(profile.newsletterCategories);

    const ip = getClientIp(request);
    db.prepare(
      `UPDATE b2b_customers
       SET contact_name = ?,
           contact_phone = ?,
           default_delivery_address = ?,
           newsletter_subscribed = ?,
           newsletter_categories_json = ?,
           newsletter_consent_at = CASE WHEN ? = 1 AND newsletter_subscribed = 0 THEN ? ELSE newsletter_consent_at END,
           newsletter_consent_ip = CASE WHEN ? = 1 AND newsletter_subscribed = 0 THEN ? ELSE newsletter_consent_ip END
       WHERE id = ?`
    ).run(
      contactName,
      contactPhone,
      defaultDeliveryAddress,
      subFlag,
      categoriesJson,
      subFlag,
      new Date().toISOString(),
      subFlag,
      ip,
      profile.id
    );

    const updated = await getCurrentCustomerProfile();
    return NextResponse.json({ ok: true, profile: updated });
  } catch (err) {
    console.error("profile update error:", err);
    return NextResponse.json(
      { error: "Не удалось обновить профиль" },
      { status: 500 }
    );
  }
}
