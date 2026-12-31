import { NextRequest, NextResponse } from "next/server";
import { getCurrentCustomerProfile } from "@/lib/auth/customer-auth";
import { getDb } from "@/lib/db";
import { validateRussianInn } from "@/lib/integrations/dadata";
import {
  createOrderQuoteToken,
  runAndCacheInnScoring,
} from "@/lib/integrations/inn-scoring";
import { sendOrderEmails } from "@/lib/integrations/smtp-mailer";
import { notifyOrderToTelegramGroup } from "@/lib/integrations/telegram-notify";
import { checkRateLimit, getClientIp, isIpBanned } from "@/lib/security/shield";

interface OrderPayload {
  inn?: string;
  kpp?: string;
  companyName?: string;
  contactName?: string;
  phone?: string;
  email?: string;
  deliveryComment?: string;
  utmSummary?: string;
  consent152fz?: boolean;
  website?: string; // honeypot
  formOpenedAt?: number;
  items?: Array<{ sku: string; pieces?: number; packs?: number }>;
}

const MIN_ORDER_RUB = 30000;

export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  if (isIpBanned(ip)) {
    return NextResponse.json({ error: "Доступ ограничен" }, { status: 403 });
  }

  const rl = checkRateLimit(`create_order:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Слишком много отправок. Повторите через ${rl.retryAfterSec} сек.` },
      { status: 429 }
    );
  }

  try {
    const body = (await request.json()) as OrderPayload;

    // 1. Защита без капчи: Honeypot и тайм-чек
    if (typeof body.website === "string" && body.website.trim().length > 0) {
      return NextResponse.json({ error: "Запрос отклонен" }, { status: 400 });
    }
    if (
      typeof body.formOpenedAt === "number" &&
      Date.now() - body.formOpenedAt < 2000
    ) {
      return NextResponse.json(
        { error: "Слишком быстрая отправка формы, проверьте данные" },
        { status: 400 }
      );
    }

    // 2. Обязательное согласие 152-ФЗ РФ
    if (body.consent152fz !== true) {
      return NextResponse.json(
        { error: "Необходимо подтвердить согласие на обработку данных (152-ФЗ)" },
        { status: 400 }
      );
    }

    // 3. Проверка ИНН (ЮЛ / ИП) и телефона
    const innCheck = validateRussianInn(body.inn || "");
    if (!innCheck.valid) {
      return NextResponse.json(
        { error: "Введите корректный ИНН юридического лица (10 цифр) или ИП (12 цифр)" },
        { status: 400 }
      );
    }

    const companyName = (body.companyName || "").trim();
    if (companyName.length < 2) {
      return NextResponse.json(
        { error: "Укажите наименование организации или ИП" },
        { status: 400 }
      );
    }

    const phone = (body.phone || "").trim();
    if (phone.replace(/\D/g, "").length < 10) {
      return NextResponse.json(
        { error: "Укажите корректный контактный телефон" },
        { status: 400 }
      );
    }

    const reqItems = Array.isArray(body.items) ? body.items : [];
    if (reqItems.length === 0) {
      return NextResponse.json(
        { error: "Ваш заказ пуст" },
        { status: 400 }
      );
    }

    // 4. Серверный пересчет штучных цен и веса из БД (никогда не верим ценам клиента)
    const db = getDb();
    const customerProfile = await getCurrentCustomerProfile().catch(() => null);
    const clientInnDiscountRow = db
      .prepare(
        "SELECT discount_percent AS pct FROM manager_discounts WHERE scope = 'CLIENT_INN' AND target_key = ? LIMIT 1"
      )
      .get(innCheck.inn) as { pct: number } | undefined;
    const clientInnDiscountPct = clientInnDiscountRow?.pct
      ? Math.min(Math.max(Number(clientInnDiscountRow.pct), 0), 40)
      : 0;
    const findProdStmt = db.prepare(`
      SELECT id, sku, name, pack_pieces, price_per_pack_rub, price_per_piece_rub,
             manager_discount_percent, pack_weight_kg, weight_per_1000_kg
      FROM products
      WHERE sku = ? AND is_active = 1 AND is_frozen = 0 AND price_per_pack_rub > 0
      LIMIT 1
    `);

    const findStockStmt = db.prepare(`
      SELECT SUM(qty_available) AS qty
      FROM warehouse_stock
      WHERE product_id = ? AND qty_available > 0
    `);

    let totalRub = 0;
    let totalWeightKg = 0;
    const verifiedLines: Array<{
      productId: number;
      sku: string;
      name: string;
      pieces: number;
      unitPriceRub: number;
      discountPct: number;
      lineTotalRub: number;
      sourceDecision: "OWN_WAREHOUSE" | "COMPETITOR_BUYOUT";
    }> = [];

    for (const line of reqItems) {
      if (!line.sku) continue;
      const prod = findProdStmt.get(String(line.sku).trim()) as
        | {
            id: number;
            sku: string;
            name: string;
            pack_pieces: number;
            price_per_pack_rub: number;
            price_per_piece_rub: number;
            manager_discount_percent: number;
            pack_weight_kg: number;
            weight_per_1000_kg: number;
          }
        | undefined;

      if (!prod) continue;

      const safePackPieces = Math.max(1, prod.pack_pieces || 1);
      const pieces =
        typeof line.pieces === "number" && Number.isFinite(line.pieces) && line.pieces > 0
          ? Math.floor(line.pieces)
          : Math.floor((Number(line.packs) || 0) * safePackPieces);

      if (!Number.isFinite(pieces) || pieces <= 0) continue;

      const effectiveDiscount = Math.max(
        prod.manager_discount_percent || 0,
        clientInnDiscountPct
      );
      const factor = Math.max(0, 1 - effectiveDiscount / 100);
      const rawPiecePrice =
        prod.price_per_piece_rub > 0
          ? prod.price_per_piece_rub
          : prod.price_per_pack_rub / safePackPieces;
      const unitPrice = Math.round(rawPiecePrice * factor * 10000) / 10000;
      const lineTotal = Math.round(unitPrice * pieces * 100) / 100;

      const pieceWeightKg =
        prod.weight_per_1000_kg > 0
          ? prod.weight_per_1000_kg / 1000
          : prod.pack_weight_kg > 0
            ? prod.pack_weight_kg / safePackPieces
            : 0;

      const stockRow = findStockStmt.get(prod.id) as { qty: number | null } | undefined;
      const onOwnWarehouse = (stockRow?.qty ?? 0) > 0;

      totalRub += lineTotal;
      totalWeightKg += pieceWeightKg * pieces;

      verifiedLines.push({
        productId: prod.id,
        sku: prod.sku,
        name: prod.name,
        pieces,
        unitPriceRub: unitPrice,
        discountPct: effectiveDiscount,
        lineTotalRub: lineTotal,
        sourceDecision: onOwnWarehouse ? "OWN_WAREHOUSE" : "COMPETITOR_BUYOUT",
      });
    }

    totalRub = Math.round(totalRub * 100) / 100;
    totalWeightKg = Math.round(totalWeightKg * 100) / 100;

    if (totalRub < MIN_ORDER_RUB) {
      return NextResponse.json(
        {
          error: `Минимальная сумма оптового заказа — ${MIN_ORDER_RUB.toLocaleString("ru-RU")} ₽ (сейчас ${totalRub.toLocaleString("ru-RU")} ₽)`,
        },
        { status: 400 }
      );
    }

    const now = new Date();
    const ymd = now.toISOString().slice(0, 10).replace(/-/g, "");
    const rand = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `EL-${ymd}-${rand}`;

    const cleanKpp = (body.kpp || "").replace(/\D/g, "").slice(0, 9) || null;
    const utmSummaryClean =
      typeof body.utmSummary === "string"
        ? body.utmSummary.trim().slice(0, 500) || null
        : null;
    const insertOrder = db.prepare(`
      INSERT INTO orders (
        order_number, channel, customer_inn, customer_kpp, customer_name,
        contact_name, contact_phone, contact_email, delivery_comment, utm_summary,
        total_rub, total_weight_kg, customer_id, status
      ) VALUES (
        @orderNumber, 'SITE', @inn, @kpp, @companyName,
        @contactName, @phone, @email, @deliveryComment, @utmSummary,
        @totalRub, @totalWeightKg, @customerId, 'NEW'
      )
      RETURNING id
    `);

    const insertItem = db.prepare(`
      INSERT INTO order_items (
        order_id, product_id, sku, name, qty, unit,
        unit_price_rub, manual_discount_percent, line_total_rub, source_decision
      ) VALUES (
        @orderId, @productId, @sku, @name, @qty, 'шт',
        @unitPriceRub, @discountPct, @lineTotalRub, @sourceDecision
      )
    `);

    const tx = db.transaction(() => {
      const orderRow = insertOrder.get({
        orderNumber,
        inn: innCheck.inn,
        kpp: cleanKpp,
        companyName,
        contactName: (body.contactName || "").trim() || null,
        phone,
        email: (body.email || "").trim() || null,
        deliveryComment: (body.deliveryComment || "").trim() || null,
        utmSummary: utmSummaryClean,
        totalRub,
        totalWeightKg,
        customerId: customerProfile?.id ?? null,
      }) as { id: number };

      for (const item of verifiedLines) {
        insertItem.run({
          orderId: orderRow.id,
          productId: item.productId,
          sku: item.sku,
          name: item.name,
          qty: item.pieces,
          unitPriceRub: item.unitPriceRub,
          discountPct: item.discountPct,
          lineTotalRub: item.lineTotalRub,
          sourceDecision: item.sourceDecision,
        });
      }
      return orderRow.id;
    });

    const orderId = tx();

    const quoteToken = createOrderQuoteToken(orderNumber);
    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
    ).replace(/\/$/, "");

    const contactNameClean = (body.contactName || "").trim() || null;
    const contactEmailClean = (body.email || "").trim() || null;
    const deliveryCommentClean = (body.deliveryComment || "").trim() || null;

    // Отправляем скоринг, Telegram и SMTP в фоне после фиксации заказа в SQLite,
    // чтобы клиент получил подтверждение и ссылку на КП за < 200 мс.
    void (async () => {
      try {
        const scoring = await runAndCacheInnScoring(innCheck.inn, companyName).catch(
          () => null
        );
        const orderNotifyPayload = {
          orderId,
          orderNumber,
          channel: "SITE" as const,
          inn: innCheck.inn,
          kpp: cleanKpp,
          entityType: innCheck.entityType,
          companyName,
          contactName: contactNameClean,
          contactPhone: phone,
          contactEmail: contactEmailClean,
          deliveryComment: deliveryCommentClean,
          utmSummary: utmSummaryClean,
          totalRub,
          totalWeightKg,
          quoteUrl: `${siteUrl}/orders/${orderNumber}/quote?token=${quoteToken}`,
          scoring,
          items: verifiedLines.map((it) => ({
            sku: it.sku,
            name: it.name,
            qty: it.pieces,
            lineTotalRub: it.lineTotalRub,
            sourceDecision: it.sourceDecision,
          })),
        };

        const [tgSent, emailResult] = await Promise.all([
          notifyOrderToTelegramGroup(orderNotifyPayload).catch((err) => {
            console.error(
              `[ORDER_NOTIFY] Исключение TG по заказу ${orderNumber}:`,
              err instanceof Error ? err.message : String(err)
            );
            return false;
          }),
          sendOrderEmails(orderNotifyPayload).catch((err) => {
            console.error(
              `[ORDER_NOTIFY] Исключение SMTP по заказу ${orderNumber}:`,
              err instanceof Error ? err.message : String(err)
            );
            return { managerSent: false, clientSent: false };
          }),
        ]);

        if (!tgSent) {
          console.error(`[ORDER_NOTIFY] Заказ ${orderNumber} НЕ доставлен в Telegram!`);
        }
        if (!emailResult.managerSent) {
          console.warn(`[ORDER_NOTIFY] Заказ ${orderNumber} НЕ доставлен менеджеру на email.`);
        }
      } catch (bgErr) {
        console.error(`[ORDER_NOTIFY] Ошибка фоновой обработки ${orderNumber}:`, bgErr);
      }
    })();

    return NextResponse.json({
      ok: true,
      orderId,
      orderNumber,
      quoteUrl: `/orders/${orderNumber}/quote?token=${quoteToken}`,
      totalRub,
      totalWeightKg,
    });
  } catch (err) {
    console.error("Ошибка создания заказа:", err);
    return NextResponse.json(
      { error: "Не удалось оформить заказ" },
      { status: 500 }
    );
  }
}
