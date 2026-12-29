import fs from "node:fs";
import path from "node:path";
import { closeDb, getDb } from "../../src/lib/db";
import { initializeSchema } from "../../src/lib/db/schema";
import { notifyPriceRadarSafetyToTelegram } from "../../src/lib/integrations/telegram-notify";
import { sanitizeHtmlForParser } from "../../src/lib/parser/html-sanitizer";
import { runOpenSuppliersSync } from "../../src/lib/parser/open-suppliers-sync";
import { runOpmSkladSync } from "../../src/lib/parser/opm-sklad-sync";
import { runSmetizSync } from "../../src/lib/parser/smetiz-sync";
import {
  importCompetitorPriceRows,
  recalculateLowestMarketPrices,
  type CompetitorPriceRowInput,
} from "../../src/lib/pricing/price-engine";

function loadLocalEnv(): void {
  const envPath = path.join(process.cwd(), ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf-8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}
loadLocalEnv();

/**
 * 1. Синхронизирует эталонные цены smetiz.ru из products.benchmark_price_rub
 *    в таблицу competitor_offers, чтобы менеджер в Закупочном радаре всегда видел
 *    актуальную цену и наличие у главного донора.
 */
function syncSmetizBenchmarkOffers(): number {
  const db = getDb();
  const smetiz = db
    .prepare("SELECT id FROM competitors WHERE code = 'smetiz' LIMIT 1")
    .get() as { id: number } | undefined;
  if (!smetiz) return 0;

  const info = db
    .prepare(
      `INSERT INTO competitor_offers (
        product_id, competitor_id, price_rub, in_stock, stock_qty_text, source_url, fetched_at
      )
      SELECT
        p.id,
        ?,
        p.benchmark_price_rub,
        p.benchmark_in_stock,
        CASE WHEN p.benchmark_in_stock = 1 THEN 'В наличии (СПб)' ELSE 'Под заказ' END,
        p.benchmark_url,
        datetime('now')
      FROM products p
      WHERE p.is_active = 1 AND p.benchmark_price_rub > 0
      ON CONFLICT(product_id, competitor_id) DO UPDATE SET
        price_rub = excluded.price_rub,
        in_stock = excluded.in_stock,
        stock_qty_text = excluded.stock_qty_text,
        source_url = excluded.source_url,
        fetched_at = datetime('now')`
    )
    .run(smetiz.id);

  return info.changes;
}

/**
 * 2. Живой парсер открытой оптовой таблицы Проминвест СПб (https://prominvest.spb.ru/price).
 *    Пропускает HTML через санитайзер (0 ханипотов), извлекает цены черного и оцинкованного
 *    крепежа (в руб/кг) и пересчитывает их под упаковки наших SKU.
 */
async function syncProminvestOpenPrice(): Promise<number> {
  const url = "https://prominvest.spb.ru/price";
  const res = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
    },
    signal: AbortSignal.timeout(12000),
  });

  if (res.status === 403 || res.status === 429 || !res.ok) {
    console.log(`⚠️ [prominvest] Пропуск (HTTP ${res.status}, Circuit Breaker)`);
    return 0;
  }

  const rawHtml = await res.text();
  if (
    /подтвердите, что вы не робот|__bot_check|just a moment/i.test(rawHtml) &&
    rawHtml.length < 35000
  ) {
    console.log("⚠️ [prominvest] Обнаружен защитный экран — мгновенный пропуск без зависания");
    return 0;
  }

  const { cleanedHtml, removedHiddenBlocks } = sanitizeHtmlForParser(rawHtml);
  const trRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let currentGroupHeader = "";
  const extractedRows: CompetitorPriceRowInput[] = [];

  let match: RegExpExecArray | null;
  while ((match = trRegex.exec(cleanedHtml)) !== null) {
    const rowHtml = match[1];
    const cells = Array.from(
      rowHtml.matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)
    ).map((m) =>
      m[1]
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/\s+/g, " ")
        .trim()
    );

    if (cells.length === 0) continue;

    // Заголовок секции стандарта ("Болт ГОСТ 7798/DIN 931. 933 класс прочности 5.8 (цена за кг)")
    const joined = cells.join(" ");
    if (/(?:ГОСТ|DIN|ISO)/i.test(joined) && cells.length <= 2) {
      currentGroupHeader = joined;
      continue;
    }

    // Строка размера с ценами: [Размер, Цена черн., Цена оцинк.]
    if (cells.length >= 2 && /[МM]\s*\d+/i.test(cells[0])) {
      const sizeTitle = `${currentGroupHeader} ${cells[0]}`.trim();
      const blackPrice = Number.parseFloat(
        (cells[1] || "").replace(/\s+/g, "").replace(",", ".")
      );
      const zincPrice = Number.parseFloat(
        (cells[2] || "").replace(/\s+/g, "").replace(",", ".")
      );

      if (Number.isFinite(blackPrice) && blackPrice > 10) {
        extractedRows.push({
          rawName: `${sizeTitle} черн`,
          priceRub: blackPrice,
          unit: "кг",
          inStock: true,
          stockQtyText: `В наличии СПб (${blackPrice} ₽/кг б/п)`,
          sourceUrl: url,
        });
      }

      if (Number.isFinite(zincPrice) && zincPrice > 10) {
        extractedRows.push({
          rawName: `${sizeTitle} цинк`,
          priceRub: zincPrice,
          unit: "кг",
          inStock: true,
          stockQtyText: `В наличии СПб (${zincPrice} ₽/кг цинк)`,
          sourceUrl: url,
        });
      }
    }
  }

  if (extractedRows.length === 0) {
    return 0;
  }

  const report = importCompetitorPriceRows("prominvest", extractedRows);
  console.log(
    `  🏭 [prominvest.spb.ru] Скрытых блоков удалено=${removedHiddenBlocks}, строк прайса=${report.totalRows}, сопоставлено SKU=${report.matchedOffers}`
  );
  return report.matchedOffers;
}

export async function runPriceRadarCycle(options?: {
  withSmetizFullRefresh?: boolean;
  smetizPages?: number;
}) {
  const db = getDb();
  initializeSchema(db);

  console.log("📡 Запуск Ценового и Закупочного радара ELAR 2.0...");

  if (options?.withSmetizFullRefresh) {
    await runSmetizSync({
      startPage: 1,
      maxPages: options.smetizPages,
      delayMs: 400,
    });
  }

  const smetizLinked = syncSmetizBenchmarkOffers();
  console.log(`  📊 [smetiz.ru] Обновлено предложений в радаре: ${smetizLinked}`);

  await syncProminvestOpenPrice().catch((e) => {
    console.warn("  ⚠️ [prominvest] Ошибка обновления:", e);
  });

  await runOpmSkladSync({ maxPagesPerStandard: 1 }).catch((e) => {
    console.warn("  ⚠️ [opm] Ошибка обновления Онлайн-Склада ОПМ:", e);
  });

  await runOpenSuppliersSync().catch((e) => {
    console.warn("  ⚠️ [open-suppliers] Ошибка обновления открытых площадок:", e);
  });

  const recalc = recalculateLowestMarketPrices();
  console.log(
    `  💰 Пересчет «Ниже всех конкурентов»: оценено=${recalc.evaluatedProducts}, снижено/обновлено=${recalc.repricedProducts}, карантин(>40%)=${recalc.quarantinedOffers}`
  );
  console.log(
    `  🛡️ Аудит предохранителей (10% / 20%): проверено=${recalc.safety.checkedProducts}, алярмов(>10%)=${recalc.safety.alarms10Count}, заморожено новых(>=20%)=${recalc.safety.newlyFrozenCount}, всего(>=20%)=${recalc.safety.frozen20Count}`
  );

  if (recalc.safety.newlyFrozenCount > 0 || recalc.safety.alarms10Count > 0) {
    const sent = await notifyPriceRadarSafetyToTelegram(recalc.safety).catch(
      (err) => {
        console.error("  ⚠️ [TG_RADAR] Сбой отправки алерта:", err);
        return false;
      }
    );
    console.log(
      `  📣 Авто-пуш предохранителей в Telegram: ${sent ? "отправлен" : "пропущен/ошибка"}`
    );
  }

  closeDb();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const withSmetiz = args.includes("--with-smetiz");
  const pagesArg = args.find((a) => a.startsWith("--pages="));
  const smetizPages = pagesArg
    ? Number.parseInt(pagesArg.slice("--pages=".length), 10)
    : undefined;

  runPriceRadarCycle({
    withSmetizFullRefresh: withSmetiz,
    smetizPages,
  }).catch((err) => {
    console.error("Ошибка радара цен:", err);
    process.exit(1);
  });
}
