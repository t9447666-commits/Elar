import { getDb } from "./index";

export interface AdminOrderRow {
  id: number;
  orderNumber: string;
  channel: string;
  customerInn: string;
  customerName: string;
  contactName: string | null;
  contactPhone: string;
  contactEmail: string | null;
  totalRub: number;
  totalWeightKg: number;
  status: string;
  managerNote: string | null;
  createdAt: string;
  trafficLight: "GREEN" | "YELLOW" | "RED" | null;
  riskFactors: string[];
  itemsCount: number;
}

export interface AdminDiscountRow {
  id: number;
  scope: string;
  targetKey: string;
  discountPercent: number;
  comment: string | null;
  updatedBy: string;
  updatedAt: string;
}

export interface AdminWarehouseRow {
  id: number;
  productId: number | null;
  legacyArticle: string | null;
  legacyName: string;
  qtyAvailable: number;
  unit: string;
  costPriceRub: number;
  location: string;
  updatedAt: string;
}

export function getAdminOrders(limit = 50): AdminOrderRow[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT
        o.id,
        o.order_number AS orderNumber,
        o.channel,
        o.customer_inn AS customerInn,
        o.customer_name AS customerName,
        o.contact_name AS contactName,
        o.contact_phone AS contactPhone,
        o.contact_email AS contactEmail,
        o.total_rub AS totalRub,
        o.total_weight_kg AS totalWeightKg,
        o.status,
        o.manager_note AS managerNote,
        o.created_at AS createdAt,
        sc.traffic_light AS trafficLight,
        sc.risk_factors_json AS riskFactorsJson,
        (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS itemsCount
      FROM orders o
      LEFT JOIN inn_scoring_cache sc ON sc.inn = o.customer_inn
      ORDER BY o.id DESC
      LIMIT ?`
    )
    .all(limit) as Array<
    Omit<AdminOrderRow, "riskFactors"> & { riskFactorsJson: string | null }
  >;

  return rows.map((r) => {
    let riskFactors: string[] = [];
    if (r.riskFactorsJson) {
      try {
        riskFactors = JSON.parse(r.riskFactorsJson);
      } catch {
        riskFactors = [];
      }
    }
    return {
      ...r,
      riskFactors,
    };
  });
}

export function updateOrderStatusAndNote(
  orderId: number,
  status: string,
  managerNote: string | null
): void {
  const db = getDb();
  db.prepare(
    `UPDATE orders
     SET status = ?, manager_note = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(status, managerNote, orderId);
}

export function getManagerDiscounts(): AdminDiscountRow[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT id, scope, target_key AS targetKey, discount_percent AS discountPercent,
              comment, updated_by AS updatedBy, updated_at AS updatedAt
       FROM manager_discounts
       ORDER BY id DESC
       LIMIT 100`
    )
    .all() as AdminDiscountRow[];
}

export function applyManualDiscount(params: {
  scope: "SKU" | "CATEGORY";
  targetKey: string;
  discountPercent: number;
  comment: string;
  updatedBy: string;
}): number {
  const db = getDb();
  const cleanKey = params.targetKey.trim();
  const pct = Math.min(Math.max(params.discountPercent, -20), 50);

  db.prepare(
    `INSERT INTO manager_discounts (scope, target_key, discount_percent, comment, updated_by, updated_at)
     VALUES (?, ?, ?, ?, ?, datetime('now'))
     ON CONFLICT(scope, target_key) DO UPDATE SET
       discount_percent = excluded.discount_percent,
       comment = excluded.comment,
       updated_by = excluded.updated_by,
       updated_at = datetime('now')`
  ).run(params.scope, cleanKey, pct, params.comment, params.updatedBy);

  if (params.scope === "SKU") {
    const info = db
      .prepare(
        "UPDATE products SET manager_discount_percent = ?, updated_at = datetime('now') WHERE sku = ?"
      )
      .run(pct, cleanKey);
    return info.changes;
  }

  const info = db
    .prepare(
      `UPDATE products
       SET manager_discount_percent = ?, updated_at = datetime('now')
       WHERE category_id = (SELECT id FROM categories WHERE slug = ? LIMIT 1)`
    )
    .run(pct, cleanKey);
  return info.changes;
}

export function searchAdminWarehouseStock(
  q: string,
  limit = 60
): AdminWarehouseRow[] {
  const db = getDb();
  if (!q.trim()) {
    return db
      .prepare(
        `SELECT id, product_id AS productId, legacy_article AS legacyArticle,
                legacy_name AS legacyName, qty_available AS qtyAvailable,
                unit, cost_price_rub AS costPriceRub, location, updated_at AS updatedAt
         FROM warehouse_stock
         ORDER BY qty_available DESC
         LIMIT ?`
      )
      .all(limit) as AdminWarehouseRow[];
  }

  const pat = `%${q.trim().toLowerCase()}%`;
  return db
    .prepare(
      `SELECT id, product_id AS productId, legacy_article AS legacyArticle,
              legacy_name AS legacyName, qty_available AS qtyAvailable,
              unit, cost_price_rub AS costPriceRub, location, updated_at AS updatedAt
       FROM warehouse_stock
       WHERE LOWER(legacy_name) LIKE ? OR LOWER(COALESCE(legacy_article, '')) LIKE ?
       ORDER BY qty_available DESC
       LIMIT ?`
    )
    .all(pat, pat, limit) as AdminWarehouseRow[];
}

export function updateWarehouseStockRow(
  id: number,
  qtyAvailable: number,
  costPriceRub: number
): void {
  const db = getDb();
  db.prepare(
    `UPDATE warehouse_stock
     SET qty_available = ?, cost_price_rub = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(Math.max(0, qtyAvailable), Math.max(0, costPriceRub), id);
}

export function getAdminCompetitorsList() {
  const db = getDb();
  return db
    .prepare(
      "SELECT code, name, domain, city, priority, category_scope AS categoryScope FROM competitors WHERE is_active = 1 ORDER BY priority ASC, id ASC"
    )
    .all() as Array<{
    code: string;
    name: string;
    domain: string;
    city: string;
    priority: number;
    categoryScope?: string;
  }>;
}

export interface ProcurementOfferDTO {
  competitorCode: string;
  competitorName: string;
  domain: string;
  city: string;
  priority: number;
  priceRub: number;
  inStock: boolean;
  stockQtyText: string | null;
  sourceUrl: string | null;
  fetchedAt: string;
}

export interface OrderProcurementItemDTO {
  id: number;
  productId: number | null;
  sku: string;
  name: string;
  unit: string;
  packPieces: number;
  qtyPacks: number;
  orderedPieces: number;
  unitPriceRub: number;
  lineTotalRub: number;
  ownWarehouseQty: number;
  ownWarehouseCostRub: number;
  ownWarehousePackCostRub: number;
  ownWarehouseLocation: string | null;
  competitorOffers: ProcurementOfferDTO[];
  bestBuyoutPriceRub: number | null;
  bestBuyoutCompetitorName: string | null;
  estimatedProfitRub: number | null;
  estimatedMarginPct: number | null;
  riskLevel: "PROFIT" | "ALARM_10" | "KILL_20" | "NO_DATA";
}

export interface OrderProcurementRadarDTO {
  order: AdminOrderRow;
  items: OrderProcurementItemDTO[];
  totalRevenueRub: number;
  totalEstimatedCostRub: number;
  totalEstimatedProfitRub: number;
  totalMarginPct: number;
}

export function getAdminOrderProcurementRadar(
  orderId: number
): OrderProcurementRadarDTO | null {
  const db = getDb();
  const order = db
    .prepare(
      `SELECT
        o.id,
        o.order_number AS orderNumber,
        o.channel,
        o.customer_inn AS customerInn,
        o.customer_name AS customerName,
        o.contact_name AS contactName,
        o.contact_phone AS contactPhone,
        o.contact_email AS contactEmail,
        o.total_rub AS totalRub,
        o.total_weight_kg AS totalWeightKg,
        o.status,
        o.manager_note AS managerNote,
        o.created_at AS createdAt,
        sc.traffic_light AS trafficLight,
        sc.risk_factors_json AS riskFactorsJson,
        (SELECT COUNT(*) FROM order_items oi WHERE oi.order_id = o.id) AS itemsCount
      FROM orders o
      LEFT JOIN inn_scoring_cache sc ON sc.inn = o.customer_inn
      WHERE o.id = ?
      LIMIT 1`
    )
    .get(orderId) as
    | (Omit<AdminOrderRow, "riskFactors"> & { riskFactorsJson: string | null })
    | undefined;

  if (!order) return null;

  let riskFactors: string[] = [];
  if (order.riskFactorsJson) {
    try {
      riskFactors = JSON.parse(order.riskFactorsJson);
    } catch {
      riskFactors = [];
    }
  }

  const rawItems = db
    .prepare(
      `SELECT
        oi.id,
        oi.product_id AS productId,
        oi.sku,
        oi.name,
        oi.qty,
        oi.unit,
        oi.unit_price_rub AS unitPriceRub,
        oi.line_total_rub AS lineTotalRub,
        COALESCE(p.pack_pieces, 1) AS packPieces
       FROM order_items oi
       LEFT JOIN products p ON p.id = oi.product_id
       WHERE oi.order_id = ?
       ORDER BY oi.id ASC`
    )
    .all(orderId) as Array<{
    id: number;
    productId: number | null;
    sku: string;
    name: string;
    qty: number;
    unit: string;
    unitPriceRub: number;
    lineTotalRub: number;
    packPieces: number;
  }>;

  const stockStmt = db.prepare(
    `SELECT SUM(qty_available) AS totalQty, AVG(cost_price_rub) AS avgCost, MAX(location) AS location
     FROM warehouse_stock
     WHERE product_id = ? AND qty_available > 0`
  );

  const offersStmt = db.prepare(
    `SELECT
      c.code AS competitorCode,
      c.name AS competitorName,
      c.domain,
      c.city,
      c.priority,
      co.price_rub AS priceRub,
      co.in_stock AS inStock,
      co.stock_qty_text AS stockQtyText,
      co.source_url AS sourceUrl,
      co.fetched_at AS fetchedAt
     FROM competitor_offers co
     JOIN competitors c ON c.id = co.competitor_id
     WHERE co.product_id = ? AND co.price_rub > 0 AND c.is_active = 1
     ORDER BY co.in_stock DESC, co.price_rub ASC
     LIMIT 12`
  );

  let totalEstimatedCostRub = 0;

  const items: OrderProcurementItemDTO[] = rawItems.map((it) => {
    const stock = it.productId
      ? (stockStmt.get(it.productId) as
          | { totalQty: number | null; avgCost: number | null; location: string | null }
          | undefined)
      : undefined;

    const rawOffers = it.productId
      ? (offersStmt.all(it.productId) as Array<
          Omit<ProcurementOfferDTO, "inStock"> & { inStock: number }
        >)
      : [];

    const competitorOffers: ProcurementOfferDTO[] = rawOffers.map((o) => ({
      ...o,
      inStock: o.inStock === 1,
    }));

    const packPieces = Math.max(1, it.packPieces || 1);
    const ownWarehouseQty = stock?.totalQty ?? 0;
    const ownWarehouseCostRub = Math.round((stock?.avgCost ?? 0) * 100) / 100;
    const ownWarehousePackCostRub =
      Math.round(ownWarehouseCostRub * packPieces * 100) / 100;

    // Для перекупки берем самую дешевую цену среди конкурентов (приоритетно не smetiz, или лучшую в наличии)
    const bestOffer =
      competitorOffers.find((o) => o.inStock && o.competitorCode !== "smetiz") ??
      competitorOffers.find((o) => o.inStock) ??
      competitorOffers[0] ??
      null;

    const bestBuyoutPriceRub = bestOffer ? bestOffer.priceRub : null;
    const bestBuyoutCompetitorName = bestOffer ? bestOffer.competitorName : null;

    const isPieceUnit = (it.unit || "").toLowerCase().startsWith("шт");
    const orderedPieces = isPieceUnit ? it.qty : it.qty * packPieces;

    // Оценочная себестоимость всей строки (работает точно и для штучных заказов 'шт', и для архивных 'уп')
    const lineCost =
      ownWarehouseQty > 0 && ownWarehouseCostRub > 0
        ? ownWarehouseCostRub * orderedPieces
        : bestBuyoutPriceRub !== null && bestBuyoutPriceRub > 0
          ? (bestBuyoutPriceRub / packPieces) * orderedPieces
          : null;

    let estimatedProfitRub: number | null = null;
    let estimatedMarginPct: number | null = null;
    let riskLevel: OrderProcurementItemDTO["riskLevel"] = "NO_DATA";

    if (lineCost !== null && lineCost > 0) {
      totalEstimatedCostRub += lineCost;
      estimatedProfitRub = Math.round((it.lineTotalRub - lineCost) * 100) / 100;
      estimatedMarginPct =
        it.lineTotalRub > 0
          ? Math.round((estimatedProfitRub / it.lineTotalRub) * 1000) / 10
          : 0;

      if (estimatedMarginPct <= -20) riskLevel = "KILL_20";
      else if (estimatedMarginPct < -10) riskLevel = "ALARM_10";
      else riskLevel = "PROFIT";
    }

    return {
      id: it.id,
      productId: it.productId,
      sku: it.sku,
      name: it.name,
      unit: isPieceUnit ? "шт" : "уп",
      packPieces,
      qtyPacks: it.qty,
      orderedPieces,
      unitPriceRub: it.unitPriceRub,
      lineTotalRub: it.lineTotalRub,
      ownWarehouseQty,
      ownWarehouseCostRub,
      ownWarehousePackCostRub,
      ownWarehouseLocation: stock?.location ?? null,
      competitorOffers,
      bestBuyoutPriceRub,
      bestBuyoutCompetitorName,
      estimatedProfitRub,
      estimatedMarginPct,
      riskLevel,
    };
  });

  const totalRevenueRub = Math.round(order.totalRub * 100) / 100;
  totalEstimatedCostRub = Math.round(totalEstimatedCostRub * 100) / 100;
  const totalEstimatedProfitRub =
    Math.round((totalRevenueRub - totalEstimatedCostRub) * 100) / 100;
  const totalMarginPct =
    totalRevenueRub > 0
      ? Math.round((totalEstimatedProfitRub / totalRevenueRub) * 1000) / 10
      : 0;

  return {
    order: { ...order, riskFactors },
    items,
    totalRevenueRub,
    totalEstimatedCostRub,
    totalEstimatedProfitRub,
    totalMarginPct,
  };
}

export interface ManagerFeedbackRow {
  id: number;
  authorRole: string;
  area: string;
  comment: string;
  status: string;
  createdAt: string;
}

export function getManagerFeedbackList(limit = 50): ManagerFeedbackRow[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT id, author_role AS authorRole, area, comment, status, created_at AS createdAt
       FROM manager_feedback
       ORDER BY id DESC
       LIMIT ?`
    )
    .all(limit) as ManagerFeedbackRow[];
}

export function addManagerFeedback(
  authorRole: string,
  area: string,
  comment: string
): void {
  const db = getDb();
  db.prepare(
    "INSERT INTO manager_feedback (author_role, area, comment) VALUES (?, ?, ?)"
  ).run(authorRole, area, comment);
}

export function updateManagerFeedbackStatus(id: number, status: string): void {
  const db = getDb();
  db.prepare("UPDATE manager_feedback SET status = ? WHERE id = ?").run(
    status,
    id
  );
}
