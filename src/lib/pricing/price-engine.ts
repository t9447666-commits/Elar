import { getDb } from "@/lib/db";
import { refreshAnonymizedRemoteStockTiers } from "@/lib/db/schema";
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

export interface SafetyAuditSampleItem {
  sku: string;
  name: string;
  sellPrice: number;
  costPrice: number;
  lossPct: number;
  costSource: "OWN_WAREHOUSE" | "COMPETITOR";
}

export interface SafetyAuditReport {
  checkedProducts: number;
  alarms10Count: number;
  frozen20Count: number;
  newlyFrozenCount: number;
  emergencyStopActive: boolean;
  sampleFrozen: SafetyAuditSampleItem[];
  sampleAlarms: SafetyAuditSampleItem[];
}

export interface LowestMarketRecalcReport {
  evaluatedProducts: number;
  repricedProducts: number;
  quarantinedOffers: number;
  emergencyStopActive: boolean;
  safety: SafetyAuditReport;
}

export function isShpilkaFastener(text: string): boolean {
  const l = text.toLowerCase();
  if (/(?:^|\s)(?:шпильк|штанг)/i.test(l)) return true;
  if (
    /(?:din\s*(?:975|976|938|939|835)|гост\s*(?:2203[2-9]|2204[0-3]|9066))/i.test(
      l
    )
  ) {
    return true;
  }
  return false;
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
  if (/анкер|sormat|termoclip|stalmax/i.test(l)) return "анкер";
  if (/дюбел/i.test(l)) return "дюбель";
  if (/рым[-\s]*болт/.test(l)) return "рым-болт";
  if (/рым[-\s]*гайк/.test(l)) return "рым-гайка";
  if (/(?:^|\s)болт/.test(l)) return "болт";
  if (/(?:^|\s)гайк/.test(l)) return "гайка";
  if (/(?:^|\s)(?:шайб|гровер)/.test(l)) return "шайба";
  if (/(?:^|\s)винт/.test(l)) return "винт";
  if (/(?:^|\s)(?:шпильк|штанг)/.test(l)) return "шпилька";
  if (/(?:^|\s)(?:саморез|шуруп)/.test(l)) return "саморез";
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
    .prepare(
      "SELECT id, code, category_scope AS categoryScope FROM competitors WHERE code = ? AND is_active = 1 LIMIT 1"
    )
    .get(competitorCode) as
    | { id: number; code: string; categoryScope: string }
    | undefined;

  if (!comp) {
    throw new Error(`Конкурент с кодом "${competitorCode}" не найден в БД`);
  }

  const shpilkiOnly = comp.categoryScope === "SHPILKI_ONLY";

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

      if (shpilkiOnly && !isShpilkaFastener(row.rawName)) {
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

      const wantsZinc = /цинк|оц|цб|\bzn\b/i.test(row.rawName);
      const wantsBlack = /черн|б\/п|без покр|\bst\b/i.test(row.rawName);
      const wantsA2 = /\ba2(?:-\d+)?\b|12х18н/i.test(row.rawName);
      const wantsA4 = /\ba4(?:-\d+)?\b|10х17н/i.test(row.rawName);

      let matchedForThisRow = 0;
      for (const cand of candidates) {
        if (shpilkiOnly && !isShpilkaFastener(cand.name)) {
          continue;
        }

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

        const candA2 = /\ba2(?:-\d+)?\b/i.test(cand.name);
        const candA4 = /\ba4(?:-\d+)?\b/i.test(cand.name);
        if (wantsA2 !== candA2 || wantsA4 !== candA4) continue;

        const candZinc =
          /цинк|\bzn\b/i.test(cand.name) ||
          /цинк|\bzn\b/i.test(cand.coating ?? "");
        if (!wantsA2 && !wantsA4) {
          if (wantsZinc && !candZinc) continue;
          if (wantsBlack && candZinc) continue;
        }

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

  if (matchedOffers > 0) {
    recalculateLowestMarketPrices();
  }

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

  // Сравниваем цену витрины с лучшей известной себестоимостью: свой склад (cost_price_rub × pack_pieces) или лучшая перекупка
  const rows = db
    .prepare(
      `SELECT
        p.id,
        p.sku,
        p.name,
        COALESCE(p.pack_pieces, 1) AS packPieces,
        p.price_per_pack_rub AS sellPrice,
        p.is_frozen AS isFrozen,
        (
          SELECT MIN(co.price_rub)
          FROM competitor_offers co
          WHERE co.product_id = p.id AND co.in_stock = 1 AND co.price_rub > 0
        ) AS bestCompetitorPrice,
        (
          SELECT AVG(ws.cost_price_rub)
          FROM warehouse_stock ws
          WHERE ws.product_id = p.id AND ws.qty_available > 0 AND ws.cost_price_rub > 0
        ) AS ownPieceCost,
        (
          SELECT MAX(COALESCE(ws.allow_negative_margin, 0))
          FROM warehouse_stock ws
          WHERE ws.product_id = p.id AND ws.qty_available > 0
        ) AS isOwnLiquidation
      FROM products p
      WHERE p.is_active = 1 AND p.price_per_pack_rub > 0`
    )
    .all() as Array<{
    id: number;
    sku: string;
    name: string;
    packPieces: number;
    sellPrice: number;
    isFrozen: number;
    bestCompetitorPrice: number | null;
    ownPieceCost: number | null;
    isOwnLiquidation: number | null;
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

  let checkedProducts = 0;
  let alarms10Count = 0;
  let frozen20Count = 0;
  let newlyFrozenCount = 0;
  const sampleFrozen: SafetyAuditSampleItem[] = [];
  const sampleAlarms: SafetyAuditSampleItem[] = [];

  const tx = db.transaction(() => {
    for (const r of rows) {
      const packPieces = Math.max(1, r.packPieces || 1);
      const ownPackCost =
        r.ownPieceCost && r.ownPieceCost > 0
          ? Math.round(r.ownPieceCost * packPieces * 100) / 100
          : null;
      const compPackCost =
        r.bestCompetitorPrice && r.bestCompetitorPrice > 0
          ? Math.round(r.bestCompetitorPrice * 100) / 100
          : null;

      let effectiveCost: number | null = null;
      let costSource: "OWN_WAREHOUSE" | "COMPETITOR" = "COMPETITOR";
      if (ownPackCost !== null && compPackCost !== null) {
        if (ownPackCost <= compPackCost) {
          effectiveCost = ownPackCost;
          costSource = "OWN_WAREHOUSE";
        } else {
          effectiveCost = compPackCost;
          costSource = "COMPETITOR";
        }
      } else if (ownPackCost !== null) {
        effectiveCost = ownPackCost;
        costSource = "OWN_WAREHOUSE";
      } else if (compPackCost !== null) {
        effectiveCost = compPackCost;
        costSource = "COMPETITOR";
      }

      if (effectiveCost === null || effectiveCost <= 0) continue;
      checkedProducts += 1;
      if (effectiveCost <= r.sellPrice) continue;

      const lossPct = ((effectiveCost - r.sellPrice) / effectiveCost) * 100;
      const roundedLoss = Math.round(lossPct * 10) / 10;
      const srcLabel =
        costSource === "OWN_WAREHOUSE" ? "себест. склада" : "закупка";

      if (lossPct >= killPct && r.isOwnLiquidation !== 1) {
        if (r.isFrozen === 0) {
          const reason = `Авто-рубильник: убыток ${lossPct.toFixed(1)}% (витрина ${r.sellPrice} ₽ vs ${srcLabel} ${effectiveCost} ₽)`;
          freezeStmt.run(reason, r.id);
          logStmt.run(
            "KILLSWITCH_20",
            r.id,
            `#${r.sku} ${r.name}: ${reason}`,
            JSON.stringify({
              sku: r.sku,
              sellPrice: r.sellPrice,
              bestBuyoutPrice: effectiveCost,
              costSource,
              lossPct: roundedLoss,
            })
          );
          newlyFrozenCount += 1;
          if (sampleFrozen.length < 10) {
            sampleFrozen.push({
              sku: r.sku,
              name: r.name,
              sellPrice: r.sellPrice,
              costPrice: effectiveCost,
              lossPct: roundedLoss,
              costSource,
            });
          }
        }
        frozen20Count += 1;
      } else if (lossPct > alarmPct && r.isFrozen === 0) {
        alarms10Count += 1;
        logStmt.run(
          "ALARM_10",
          r.id,
          `#${r.sku} ${r.name}: убыток ${lossPct.toFixed(1)}% (витрина ${r.sellPrice} ₽ vs ${srcLabel} ${effectiveCost} ₽)`,
          JSON.stringify({
            sku: r.sku,
            sellPrice: r.sellPrice,
            bestBuyoutPrice: effectiveCost,
            costSource,
            lossPct: roundedLoss,
          })
        );
        if (sampleAlarms.length < 10) {
          sampleAlarms.push({
            sku: r.sku,
            name: r.name,
            sellPrice: r.sellPrice,
            costPrice: effectiveCost,
            lossPct: roundedLoss,
            costSource,
          });
        }
      }
    }
  });

  tx();

  return {
    checkedProducts,
    alarms10Count,
    frozen20Count,
    newlyFrozenCount,
    emergencyStopActive,
    sampleFrozen,
    sampleAlarms,
  };
}

/**
 * Пересчет цен витрины ЭЛАР по правилу «Гарантированно ниже всех утвержденных конкурентов на 1–3%»
 * (с учетом ограничения Проминвеста только на шпильки и карантина технических сбоев > 40% от медианы).
 */
export function recalculateLowestMarketPrices(): LowestMarketRecalcReport {
  const db = getDb();

  const getSetting = (key: string, fallback: string): string => {
    const row = db
      .prepare("SELECT value FROM system_settings WHERE key = ?")
      .get(key) as { value: string } | undefined;
    return row?.value ?? fallback;
  };

  const emergencyStopActive =
    getSetting("EMERGENCY_STOP_ENABLED", "false") === "true";
  if (emergencyStopActive) {
    return {
      evaluatedProducts: 0,
      repricedProducts: 0,
      quarantinedOffers: 0,
      emergencyStopActive: true,
      safety: runSafetyKillswitchAudit(),
    };
  }

  const minDisc = Number.parseFloat(
    getSetting("BENCHMARK_DISCOUNT_MIN_PERCENT", "1.0")
  );
  const maxDisc = Number.parseFloat(
    getSetting("BENCHMARK_DISCOUNT_MAX_PERCENT", "3.0")
  );
  const anomalyDropPct = Number.parseFloat(
    getSetting("ANOMALY_DROP_PERCENT", "40")
  );
  // По ОПМ (sklad.opm.ru) в кабинете показана дилерская цена Лерчика:
  // для витрины ЭЛАР считаем от общего прайса (закупка * коэффициент, по умолчанию 1.25),
  // а сама дилерская цена остается в Закупочном радаре и предохранителях 10%/20%.
  const opmGeneralMultiplier = Number.parseFloat(
    getSetting("OPM_GENERAL_PRICE_MULTIPLIER", "1.25")
  );

  const products = db
    .prepare(
      `SELECT
        id, sku, name, pack_pieces, pack_weight_kg,
        benchmark_price_rub, discount_percent,
        price_per_pack_rub, is_frozen
       FROM products
       WHERE is_active = 1`
    )
    .all() as Array<{
    id: number;
    sku: string;
    name: string;
    pack_pieces: number;
    pack_weight_kg: number;
    benchmark_price_rub: number;
    discount_percent: number;
    price_per_pack_rub: number;
    is_frozen: number;
  }>;

  const offersRows = db
    .prepare(
      `SELECT
        co.product_id AS productId,
        co.price_rub AS packPriceRub,
        c.code AS competitorCode,
        c.category_scope AS categoryScope
       FROM competitor_offers co
       JOIN competitors c ON c.id = co.competitor_id
       WHERE c.is_active = 1 AND co.in_stock = 1 AND co.price_rub > 0`
    )
    .all() as Array<{
    productId: number;
    packPriceRub: number;
    competitorCode: string;
    categoryScope: string;
  }>;

  const offersByProduct = new Map<number, typeof offersRows>();
  for (const o of offersRows) {
    const list = offersByProduct.get(o.productId) ?? [];
    list.push(o);
    offersByProduct.set(o.productId, list);
  }

  const updateStmt = db.prepare(`
    UPDATE products
    SET storefront_price_rub = @packPrice,
        price_per_pack_rub = @packPrice,
        price_per_piece_rub = @piecePrice,
        price_per_kg_rub = @kgPrice,
        updated_at = datetime('now')
    WHERE id = @id
  `);

  const logQuarantineStmt = db.prepare(`
    INSERT INTO price_engine_logs (event_type, product_id, message, details_json)
    VALUES ('QUARANTINE_40', ?, ?, ?)
  `);

  let evaluatedProducts = 0;
  let repricedProducts = 0;
  let quarantinedOffers = 0;

  const tx = db.transaction(() => {
    for (const p of products) {
      if (p.is_frozen === 1) continue;

      const packPieces = Math.max(1, p.pack_pieces || 1);
      const isShpilka = isShpilkaFastener(p.name);
      const prodOffers = offersByProduct.get(p.id) ?? [];

      const openMarketCandidates: Array<{
        source: string;
        packRub: number;
        pieceRub: number;
      }> = [];
      let opmGeneralCandidate: {
        source: string;
        packRub: number;
        pieceRub: number;
      } | null = null;
      let hasSmetizOffer = false;

      for (const o of prodOffers) {
        if (o.categoryScope === "SHPILKI_ONLY" && !isShpilka) {
          continue;
        }
        if (o.competitorCode === "opm") {
          if (o.packPriceRub > 0) {
            const generalPack =
              Math.round(o.packPriceRub * opmGeneralMultiplier * 100) / 100;
            opmGeneralCandidate = {
              source: "opm_general",
              packRub: generalPack,
              pieceRub: generalPack / packPieces,
            };
          }
          continue;
        }
        if (o.competitorCode === "smetiz") {
          hasSmetizOffer = true;
        }
        if (o.packPriceRub > 0) {
          openMarketCandidates.push({
            source: o.competitorCode,
            packRub: o.packPriceRub,
            pieceRub: o.packPriceRub / packPieces,
          });
        }
      }

      if (!hasSmetizOffer && p.benchmark_price_rub > 0) {
        openMarketCandidates.push({
          source: "smetiz",
          packRub: p.benchmark_price_rub,
          pieceRub: p.benchmark_price_rub / packPieces,
        });
      }

      const candidates =
        openMarketCandidates.length > 0
          ? openMarketCandidates
          : opmGeneralCandidate
            ? [opmGeneralCandidate]
            : [];

      if (candidates.length === 0) continue;
      evaluatedProducts += 1;

      candidates.sort((a, b) => a.pieceRub - b.pieceRub);

      // Эталон smetiz.ru никогда не выбрасываем в карантин из-за более дорогих офферов.
      // Карантин QUARANTINE_40 отсекает только аномальные провалы вниз у сторонних поставщиков.
      const smetizCandidate = candidates.find((c) => c.source === "smetiz") ?? null;
      let validCandidates = candidates;
      if (smetizCandidate) {
        const minAllowedPiece = smetizCandidate.pieceRub * (1 - anomalyDropPct / 100);
        const passed: typeof candidates = [];
        for (const c of candidates) {
          if (c.source !== "smetiz" && c.pieceRub < minAllowedPiece) {
            quarantinedOffers += 1;
            logQuarantineStmt.run(
              p.id,
              `#${p.sku}: карантин аномальной цены ${c.source} (${c.packRub.toFixed(2)} ₽/уп ниже эталона более чем на ${anomalyDropPct}%)`,
              JSON.stringify({
                sku: p.sku,
                source: c.source,
                offerPackRub: c.packRub,
                smetizPieceRub: Math.round(smetizCandidate.pieceRub * 10000) / 10000,
              })
            );
          } else {
            passed.push(c);
          }
        }
        if (passed.length > 0) {
          validCandidates = passed;
        }
      } else if (candidates.length >= 3) {
        const mid = Math.floor(candidates.length / 2);
        const medianPiece =
          candidates.length % 2 === 1
            ? candidates[mid].pieceRub
            : (candidates[mid - 1].pieceRub + candidates[mid].pieceRub) / 2;
        const minAllowedPiece = medianPiece * (1 - anomalyDropPct / 100);

        const passed: typeof candidates = [];
        for (const c of candidates) {
          if (c.pieceRub < minAllowedPiece) {
            quarantinedOffers += 1;
            logQuarantineStmt.run(
              p.id,
              `#${p.sku}: карантин аномальной цены ${c.source} (${c.packRub.toFixed(2)} ₽/уп ниже медианы более чем на ${anomalyDropPct}%)`,
              JSON.stringify({
                sku: p.sku,
                source: c.source,
                offerPackRub: c.packRub,
                medianPieceRub: Math.round(medianPiece * 10000) / 10000,
              })
            );
          } else {
            passed.push(c);
          }
        }
        if (passed.length > 0) {
          validCandidates = passed;
        }
      }

      const lowestMarket = validCandidates[0];
      const disc = Math.min(
        maxDisc,
        Math.max(minDisc, p.discount_percent || 2.0)
      );

      const newPackPrice = Math.max(
        0.01,
        Math.round(lowestMarket.packRub * (1 - disc / 100) * 100) / 100
      );
      const newPiecePrice =
        Math.round((newPackPrice / packPieces) * 10000) / 10000;
      const newKgPrice =
        p.pack_weight_kg > 0
          ? Math.round((newPackPrice / p.pack_weight_kg) * 100) / 100
          : 0;

      if (Math.abs(newPackPrice - p.price_per_pack_rub) >= 0.01) {
        updateStmt.run({
          id: p.id,
          packPrice: newPackPrice,
          piecePrice: newPiecePrice,
          kgPrice: newKgPrice,
        });
        repricedProducts += 1;
      }
    }
  });

  tx();

  refreshAnonymizedRemoteStockTiers(db);
  const safety = runSafetyKillswitchAudit();

  return {
    evaluatedProducts,
    repricedProducts,
    quarantinedOffers,
    emergencyStopActive: false,
    safety,
  };
}
