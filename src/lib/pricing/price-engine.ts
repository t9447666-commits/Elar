import { getDb } from "@/lib/db";
import {
  getAnalogCodes,
  parseFastenerAttributes,
} from "@/lib/parser/fastener-normalizer";

export interface CompetitorPriceRowInput {
  rawName: string;
  priceRub: number;
  unit?: "уп" | "кг" | "шт" | "1000шт";
  inStock?: boolean;
  stockQtyText?: string;
  sourceUrl?: string;
}

export interface PriceImportReport {
  competitorCode: string;
  totalRows: number;
  matchedOffers: number;
  skippedRows: number;
}

export interface SafetyAuditReport {
  checkedProducts: number;
  alarms10Count: number;
  frozen20Count: number;
  emergencyStopActive: boolean;
}

function extractStdTokens(text: string): string[] {
  const matches = Array.from(
    text.matchAll(/(?:DIN|ISO|ГОСТ(?:\s*Р)?)\s*(\d{2,6})/gi)
  ).map((m) => m[1]);
  // Добавляем также цифры применимых аналогов
  const firstFull = /(?:DIN|ISO|ГОСТ(?:\s*Р)?)\s*\d{2,6}(?:-\d{2,4})?/i.exec(text);
  if (firstFull) {
    for (const an of getAnalogCodes(firstFull[0])) {
      const d = /\d{2,6}/.exec(an);
      if (d) matches.push(d[0]);
    }
  }
  return Array.from(new Set(matches));
}

function detectBaseKind(text: string): string | null {
  const l = text.toLowerCase();
  if (/рым[-\s]*болт/.test(l)) return "рым-болт";
  if (/рым[-\s]*гайк/.test(l)) return "рым-гайка";
  if (/(?:^|\s)болт/.test(l)) return "болт";
  if (/(?:^|\s)гайк/.test(l)) return "гайка";
  if (/(?:^|\s)(?:шайб|гровер)/.test(l)) return "шайба";
  if (/(?:^|\s)винт/.test(l)) return "винт";
  if (/(?:^|\s)(?:шпильк|штанг)/.test(l)) return "шпилька";
  if (/(?:^|\s)(?:саморез|шуруп)/.test(l)) return "саморез";
  if (/(?:^|\s)анкер/.test(l)) return "анкер";
  if (/(?:^|\s)гвозд/.test(l)) return "гвоздь";
  return null;
}

/**
 * Универсальный импортер прайс-листа любого из 18 конкурентов в competitor_offers.
 * Автоматически приводит цену конкурента (за кг / за 1000 шт / за шт)
 * к цене эквивалентной упаковки нашего SKU для честного сравнения в Закупочном радаре!
 */
export function importCompetitorPriceRows(
  competitorCode: string,
  rows: CompetitorPriceRowInput[]
): PriceImportReport {
  const db = getDb();
  const comp = db
    .prepare("SELECT id, code FROM competitors WHERE code = ? LIMIT 1")
    .get(competitorCode) as { id: number; code: string } | undefined;

  if (!comp) {
    throw new Error(`Конкурент с кодом "${competitorCode}" не найден в БД`);
  }

  const products = db
    .prepare(
      `SELECT p.id, p.sku, p.name, p.diameter, p.length_mm, p.strength_class,
              p.coating, p.pack_pieces, p.pack_weight_kg, s.code AS std_code
       FROM products p
       LEFT JOIN standards s ON s.id = p.standard_id
       WHERE p.is_active = 1`
    )
    .all() as Array<{
    id: number;
    sku: string;
    name: string;
    diameter: string | null;
    length_mm: number | null;
    strength_class: string | null;
    coating: string | null;
    pack_pieces: number;
    pack_weight_kg: number;
    std_code: string | null;
  }>;

  // Индекс по диаметру для мгновенного сопоставления
  const byDia = new Map<string, typeof products>();
  for (const p of products) {
    const key = (p.diameter ?? "").toUpperCase();
    if (!key) continue;
    const list = byDia.get(key) ?? [];
    list.push(p);
    byDia.set(key, list);
  }

  const upsertOffer = db.prepare(`
    INSERT INTO competitor_offers (
      product_id, competitor_id, price_rub, in_stock, stock_qty_text, source_url, fetched_at
    ) VALUES (
      @productId, @competitorId, @priceRub, @inStock, @stockQtyText, @sourceUrl, datetime('now')
    )
    ON CONFLICT(product_id, competitor_id) DO UPDATE SET
      price_rub = excluded.price_rub,
      in_stock = excluded.in_stock,
      stock_qty_text = excluded.stock_qty_text,
      source_url = excluded.source_url,
      fetched_at = datetime('now')
  `);

  let matchedOffers = 0;
  let skippedRows = 0;

  const tx = db.transaction(() => {
    for (const row of rows) {
      if (!row.rawName || !Number.isFinite(row.priceRub) || row.priceRub <= 0) {
        skippedRows += 1;
        continue;
      }

      const attrs = parseFastenerAttributes(row.rawName, null);
      if (!attrs.diameter) {
        skippedRows += 1;
        continue;
      }

      // Проверяем, не задан ли в прайсе диапазон длин ("Болт М10х130-160")
      const rangeMatch =
        /[МM]\s*\d+(?:[.,]\d+)?\s*[xх*]\s*(\d+)\s*[-–]\s*(\d+)/i.exec(
          row.rawName
        );
      const lenMin = rangeMatch
        ? Number.parseFloat(rangeMatch[1])
        : attrs.lengthMm;
      const lenMax = rangeMatch
        ? Number.parseFloat(rangeMatch[2])
        : attrs.lengthMm;

      const rowKind = detectBaseKind(row.rawName);
      const stdTokens = extractStdTokens(row.rawName);
      const candidates = byDia.get(attrs.diameter.toUpperCase()) ?? [];
      if (candidates.length === 0) {
        skippedRows += 1;
        continue;
      }

      const wantsZinc = /цинк|оц|цб/i.test(row.rawName);
      const wantsBlack = /черн|б\/п|без покр/i.test(row.rawName);

      let matchedForThisRow = 0;
      for (const cand of candidates) {
        if (rowKind) {
          const candKind = detectBaseKind(cand.name);
          if (candKind && candKind !== rowKind) continue;
        }

        if (lenMin !== null && lenMax !== null) {
          if (
            cand.length_mm === null ||
            cand.length_mm < lenMin - 0.05 ||
            cand.length_mm > lenMax + 0.05
          ) {
            continue;
          }
        } else if (rowKind === "болт" || rowKind === "винт" || rowKind === "шпилька") {
          // Для длинномерного крепежа без указания длины не склеиваем вслепую
          continue;
        }

        if (stdTokens.length > 0) {
          if (
            !cand.std_code ||
            !stdTokens.some((tok) => cand.std_code!.includes(tok))
          ) {
            continue;
          }
        }
        if (
          attrs.strengthClass &&
          cand.strength_class &&
          cand.strength_class !== attrs.strengthClass
        ) {
          continue;
        }

        const candZinc =
          /цинк/i.test(cand.name) || /цинк/i.test(cand.coating ?? "");
        if (wantsZinc && !candZinc) continue;
        if (wantsBlack && candZinc) continue;

        // Пересчитываем цену конкурента в стоимость эквивалентной упаковки нашего SKU
        let equivalentPackPrice = row.priceRub;
        const unit = row.unit ?? "уп";
        if (unit === "кг") {
          if (cand.pack_weight_kg <= 0) continue;
          equivalentPackPrice =
            Math.round(row.priceRub * cand.pack_weight_kg * 100) / 100;
        } else if (unit === "шт") {
          equivalentPackPrice =
            Math.round(row.priceRub * Math.max(1, cand.pack_pieces) * 100) / 100;
        } else if (unit === "1000шт") {
          equivalentPackPrice =
            Math.round(
              (row.priceRub / 1000) * Math.max(1, cand.pack_pieces) * 100
            ) / 100;
        }

        if (equivalentPackPrice <= 0) continue;

        upsertOffer.run({
          productId: cand.id,
          competitorId: comp.id,
          priceRub: equivalentPackPrice,
          inStock: row.inStock === false ? 0 : 1,
          stockQtyText: row.stockQtyText ?? `по прайсу (${unit})`,
          sourceUrl: row.sourceUrl ?? null,
        });
        matchedOffers += 1;
        matchedForThisRow += 1;
      }

      if (matchedForThisRow === 0) {
        skippedRows += 1;
      }
    }
  });

  tx();

  return {
    competitorCode,
    totalRows: rows.length,
    matchedOffers,
    skippedRows,
  };
}

/**
 * Распаковка текстового CSV / TSV прайс-листа конкурента для 1-клик загрузки в /admin.
 * Формат строк: "Наименование ; Цена ; Ед.изм (кг/шт/1000шт/уп) ; Остаток"
 */
export function parseCompetitorCsvText(csvText: string): CompetitorPriceRowInput[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const out: CompetitorPriceRowInput[] = [];
  for (const line of lines) {
    const parts = line.split(/\t|;/).map((p) => p.trim());
    if (parts.length < 2) continue;
    const rawName = parts[0];
    const priceNum = Number.parseFloat(
      parts[1].replace(/\s+/g, "").replace(",", ".")
    );
    if (!Number.isFinite(priceNum) || priceNum <= 0) continue;

    const unitRaw = (parts[2] || "уп").toLowerCase();
    const unit: CompetitorPriceRowInput["unit"] = unitRaw.includes("1000")
      ? "1000шт"
      : unitRaw.includes("кг")
        ? "кг"
        : unitRaw.startsWith("шт")
          ? "шт"
          : "уп";

    out.push({
      rawName,
      priceRub: priceNum,
      unit,
      inStock: true,
      stockQtyText: parts[3] || "В наличии",
    });
  }
  return out;
}

/**
 * Проверка всех активных цен витрины предохранителями владельца (Закон 2):
 * - Убыток > 10% от лучшей закупки / склада -> ALARM_10 в price_engine_logs
 * - Убыток >= 20% (если не включена принудительная ликвидация склада) -> авто-рубильник KILLSWITCH_20
 */
export function runSafetyKillswitchAudit(): SafetyAuditReport {
  const db = getDb();

  const stopRow = db
    .prepare(
      "SELECT value FROM system_settings WHERE key = 'EMERGENCY_STOP_ENABLED'"
    )
    .get() as { value: string } | undefined;
  const emergencyStopActive = stopRow?.value === "true";

  const alarmRow = db
    .prepare("SELECT value FROM system_settings WHERE key = 'LOSS_ALARM_PERCENT'")
    .get() as { value: string } | undefined;
  const killRow = db
    .prepare(
      "SELECT value FROM system_settings WHERE key = 'LOSS_KILLSWITCH_PERCENT'"
    )
    .get() as { value: string } | undefined;

  const alarmPct = Number.parseFloat(alarmRow?.value || "10");
  const killPct = Number.parseFloat(killRow?.value || "20");

  // Сравниваем цену витрины с лучшей известной закупочной ценой среди конкурентов
  const rows = db
    .prepare(
      `SELECT
        p.id,
        p.sku,
        p.name,
        p.price_per_pack_rub AS sellPrice,
        p.is_frozen AS isFrozen,
        MIN(co.price_rub) AS bestBuyoutPrice,
        MAX(COALESCE(ws.allow_negative_margin, 0)) AS isOwnLiquidation
      FROM products p
      JOIN competitor_offers co ON co.product_id = p.id AND co.in_stock = 1 AND co.price_rub > 0
      LEFT JOIN warehouse_stock ws ON ws.product_id = p.id AND ws.qty_available > 0
      WHERE p.is_active = 1 AND p.price_per_pack_rub > 0
      GROUP BY p.id`
    )
    .all() as Array<{
    id: number;
    sku: string;
    name: string;
    sellPrice: number;
    isFrozen: number;
    bestBuyoutPrice: number;
    isOwnLiquidation: number;
  }>;

  const freezeStmt = db.prepare(`
    UPDATE products
    SET is_frozen = 1,
        freeze_reason = ?,
        updated_at = datetime('now')
    WHERE id = ?
  `);

  const logStmt = db.prepare(`
    INSERT INTO price_engine_logs (event_type, product_id, message, details_json)
    VALUES (?, ?, ?, ?)
  `);

  let alarms10Count = 0;
  let frozen20Count = 0;

  const tx = db.transaction(() => {
    for (const r of rows) {
      if (r.bestBuyoutPrice <= r.sellPrice) continue;

      const lossPct =
        ((r.bestBuyoutPrice - r.sellPrice) / r.bestBuyoutPrice) * 100;

      if (lossPct >= killPct && r.isOwnLiquidation !== 1) {
        if (r.isFrozen === 0) {
          const reason = `Авто-рубильник: убыток ${lossPct.toFixed(1)}% (витрина ${r.sellPrice} ₽ vs закупка ${r.bestBuyoutPrice} ₽)`;
          freezeStmt.run(reason, r.id);
          logStmt.run(
            "KILLSWITCH_20",
            r.id,
            `#${r.sku} ${r.name}: ${reason}`,
            JSON.stringify({
              sku: r.sku,
              sellPrice: r.sellPrice,
              bestBuyoutPrice: r.bestBuyoutPrice,
              lossPct: Math.round(lossPct * 10) / 10,
            })
          );
        }
        frozen20Count += 1;
      } else if (lossPct > alarmPct) {
        alarms10Count += 1;
        logStmt.run(
          "ALARM_10",
          r.id,
          `#${r.sku} ${r.name}: убыток ${lossPct.toFixed(1)}% (витрина ${r.sellPrice} ₽ vs закупка ${r.bestBuyoutPrice} ₽)`,
          JSON.stringify({
            sku: r.sku,
            sellPrice: r.sellPrice,
            bestBuyoutPrice: r.bestBuyoutPrice,
            lossPct: Math.round(lossPct * 10) / 10,
          })
        );
      }
    }
  });

  tx();

  return {
    checkedProducts: rows.length,
    alarms10Count,
    frozen20Count,
    emergencyStopActive,
  };
}
