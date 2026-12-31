import { NextRequest, NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import { getDb } from "@/lib/db";
import {
  getNewsletterCampaigns,
  getWarehouseArrivalCandidates,
  type NewsletterArrivalItem,
} from "@/lib/db/admin-queries";
import { sendNewsletterEmail } from "@/lib/integrations/smtp-mailer";

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildArrivalsWorkbookBuffer(
  items: NewsletterArrivalItem[],
  personalDiscountPct = 0
): Buffer {
  const factor = Math.max(0, 1 - personalDiscountPct / 100);
  const rows: Array<Array<string | number>> = [
    ["ELAR.GROUP — Новые поступления крепежа и метизов (Склад Ломоносов / Петергоф)"],
    [
      `Поставщик: ${COMPANY_REQUISITES.shortName} | Тел: ${COMPANY_REQUISITES.phoneDisplay} | E-mail: ${COMPANY_REQUISITES.email}`,
    ],
    ["Только ЮЛ и ИП · с НДС 22% · минимальный заказ от 30 000 ₽"],
    [],
    ["№", "Артикул", "Наименование", "Стандарт", "Цена за 1 шт. с НДС (₽)", "Наличие Ломоносов/Петергоф (шт.)", "Ссылка"],
  ];

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
  ).replace(/\/$/, "");

  items.forEach((it, idx) => {
    const price = Math.round(it.pricePerPieceRub * factor * 10000) / 10000;
    rows.push([
      idx + 1,
      it.sku,
      it.name,
      it.standardCode || "",
      price,
      it.lomonosovQty > 0 ? it.lomonosovQty : "Под заказ (1-2 дн.)",
      `${siteUrl}/product/${it.slug}`,
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws["!cols"] = [
    { wch: 5 },
    { wch: 12 },
    { wch: 46 },
    { wch: 16 },
    { wch: 22 },
    { wch: 26 },
    { wch: 42 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Поступления ELAR");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

function buildEmailContent(params: {
  subject: string;
  introText: string;
  items: NewsletterArrivalItem[];
  unsubscribeUrl: string;
  personalDiscountPct?: number;
  companyName?: string;
}): { html: string; text: string } {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
  ).replace(/\/$/, "");
  const factor = Math.max(0, 1 - (params.personalDiscountPct || 0) / 100);

  const tableRowsHtml = params.items
    .map((it, idx) => {
      const price = Math.round(it.pricePerPieceRub * factor * 10000) / 10000;
      return `<tr style="border-bottom:1px solid #e2e8f0;">
        <td style="padding:8px 10px;font-size:13px;color:#475569;">${idx + 1}</td>
        <td style="padding:8px 10px;font-size:13px;font-family:monospace;color:#0f172a;">#${escapeHtml(it.sku)}</td>
        <td style="padding:8px 10px;font-size:13px;"><a href="${siteUrl}/product/${encodeURIComponent(it.slug)}" style="color:#1d4ed8;text-decoration:none;font-weight:600;">${escapeHtml(it.name)}</a></td>
        <td style="padding:8px 10px;font-size:13px;font-family:monospace;text-align:right;font-weight:700;color:#0f172a;">${formatRub(price)} ₽/шт</td>
        <td style="padding:8px 10px;font-size:13px;font-family:monospace;text-align:right;color:#15803d;">${it.lomonosovQty > 0 ? `${it.lomonosovQty.toLocaleString("ru-RU")} шт.` : "1–2 дн."}</td>
      </tr>`;
    })
    .join("");

  const html = `<!doctype html>
<html lang="ru">
<body style="margin:0;padding:24px;background:#f8fafc;font-family:system-ui,-apple-system,sans-serif;color:#0f172a;">
  <div style="max-width:760px;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
    <div style="background:#0f172a;color:#fff;padding:18px 24px;">
      <div style="font-family:monospace;font-weight:700;font-size:18px;">ELAR<span style="color:#fbbf24;">.GROUP</span></div>
      <div style="font-size:13px;color:#cbd5e1;margin-top:4px;">Новые поступления крепежа и метизов · Склад Ломоносов / Петергоф</div>
    </div>
    <div style="padding:24px;">
      ${params.companyName ? `<p style="margin:0 0 10px;font-size:14px;">Здравствуйте, <strong>${escapeHtml(params.companyName)}</strong>!</p>` : ""}
      ${params.introText ? `<p style="margin:0 0 16px;font-size:14px;line-height:1.5;color:#334155;">${escapeHtml(params.introText)}</p>` : ""}
      ${params.personalDiscountPct && params.personalDiscountPct > 0 ? `<div style="margin-bottom:14px;padding:10px 12px;background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;font-size:13px;color:#065f46;">В ценах ниже уже учтена ваша персональная скидка постоянного клиента: <strong>−${params.personalDiscountPct}%</strong></div>` : ""}
      <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;">
        <thead>
          <tr style="background:#f1f5f9;text-align:left;font-size:12px;color:#475569;">
            <th style="padding:8px 10px;">№</th>
            <th style="padding:8px 10px;">SKU</th>
            <th style="padding:8px 10px;">Наименование</th>
            <th style="padding:8px 10px;text-align:right;">Цена с НДС</th>
            <th style="padding:8px 10px;text-align:right;">Склад</th>
          </tr>
        </thead>
        <tbody>${tableRowsHtml}</tbody>
      </table>
      <p style="margin:16px 0 0;font-size:13px;color:#475569;">Полный список с ценами также во вложенном Excel-файле. Работаем с ЮЛ и ИП с НДС 22%, минимальный заказ от 30 000 ₽.</p>
      <div style="margin-top:18px;">
        <a href="${siteUrl}/" style="display:inline-block;background:#d97706;color:#fff;text-decoration:none;padding:10px 20px;border-radius:8px;font-size:14px;font-weight:600;">Перейти в каталог ELAR.GROUP →</a>
      </div>
    </div>
    <div style="padding:14px 24px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
      ${COMPANY_REQUISITES.shortName} · Тел.: ${COMPANY_REQUISITES.phoneDisplay} · ${COMPANY_REQUISITES.email}<br>
      <a href="${escapeHtml(params.unsubscribeUrl)}" style="color:#64748b;">Отписаться от рассылки новых поступлений в 1 клик</a>
    </div>
  </div>
</body>
</html>`;

  const textLines = [
    `ELAR.GROUP — ${params.subject}`,
    params.introText || "",
    "",
    ...params.items.map((it, idx) => {
      const price = Math.round(it.pricePerPieceRub * factor * 10000) / 10000;
      return `${idx + 1}. ${it.name} (#${it.sku}) — ${formatRub(price)} ₽/шт (${it.lomonosovQty > 0 ? `${it.lomonosovQty} шт.` : "1-2 дн."})`;
    }),
    "",
    `Отписаться от рассылки: ${params.unsubscribeUrl}`,
  ];

  return { html, text: textLines.join("\n") };
}

export async function GET(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const q = request.nextUrl.searchParams.get("q") || "";
  const db = getDb();
  const subscribersCount = (
    db
      .prepare(
        "SELECT COUNT(*) AS cnt FROM b2b_customers WHERE is_active = 1 AND newsletter_subscribed = 1"
      )
      .get() as { cnt: number }
  ).cnt;

  return NextResponse.json({
    candidates: getWarehouseArrivalCandidates(q, 45),
    campaigns: getNewsletterCampaigns(20),
    subscribersCount,
  });
}

export async function POST(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      action?: "test" | "send";
      subject?: string;
      introText?: string;
      skus?: string[];
      testEmail?: string;
    };

    const subject = (body.subject || "Новые поступления крепежа на склад Ломоносов / Петергоф").trim().slice(0, 180);
    const introText = (body.introText || "").trim().slice(0, 1000);
    const skus = Array.isArray(body.skus)
      ? body.skus.map((s) => String(s).trim()).filter(Boolean).slice(0, 40)
      : [];

    if (skus.length === 0) {
      return NextResponse.json(
        { error: "Выберите хотя бы 1 позицию для рассылки" },
        { status: 400 }
      );
    }

    const db = getDb();
    const placeholders = skus.map(() => "?").join(",");
    const items = db
      .prepare(
        `SELECT
          p.sku, p.slug, p.name, s.code AS standardCode,
          CASE
            WHEN p.price_per_piece_rub > 0 THEN p.price_per_piece_rub
            ELSE p.price_per_pack_rub / MAX(1, COALESCE(p.pack_pieces, 1))
          END AS pricePerPieceRub,
          COALESCE(SUM(ws.qty_available), 0) AS lomonosovQty
         FROM products p
         LEFT JOIN standards s ON s.id = p.standard_id
         LEFT JOIN warehouse_stock ws ON ws.product_id = p.id AND ws.qty_available > 0
         WHERE p.sku IN (${placeholders}) AND p.is_active = 1 AND p.is_frozen = 0
         GROUP BY p.id`
      )
      .all(...skus) as NewsletterArrivalItem[];

    if (items.length === 0) {
      return NextResponse.json(
        { error: "Выбранные позиции не найдены" },
        { status: 400 }
      );
    }

    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
    ).replace(/\/$/, "");

    if (body.action === "test") {
      const targetEmail = (body.testEmail || COMPANY_REQUISITES.email).trim();
      const xlsxBuf = buildArrivalsWorkbookBuffer(items, 0);
      const unsubUrl = `${siteUrl}/account`;
      const content = buildEmailContent({
        subject,
        introText,
        items,
        unsubscribeUrl: unsubUrl,
      });
      const res = await sendNewsletterEmail({
        to: targetEmail,
        subject: `[ТЕСТ] ${subject}`,
        text: content.text,
        html: content.html,
        unsubscribeUrl: unsubUrl,
        attachment: {
          filename: `ELAR_postupleniya_${new Date().toISOString().slice(0, 10)}.xlsx`,
          content: xlsxBuf,
        },
      });
      if (!res.ok) {
        return NextResponse.json(
          { error: res.error || "Не удалось отправить тестовое письмо" },
          { status: 500 }
        );
      }
      return NextResponse.json({
        ok: true,
        message: `Тестовое письмо с Excel отправлено на ${targetEmail}`,
      });
    }

    // Боевая рассылка подписанным клиентам
    const subscribers = db
      .prepare(
        `SELECT bc.id, bc.email, bc.company_name AS companyName, bc.inn,
                bc.unsubscribe_token AS unsubscribeToken,
                COALESCE((SELECT md.discount_percent FROM manager_discounts md WHERE md.scope = 'CLIENT_INN' AND md.target_key = bc.inn LIMIT 1), 0) AS discountPct
         FROM b2b_customers bc
         WHERE bc.is_active = 1 AND bc.newsletter_subscribed = 1`
      )
      .all() as Array<{
      id: number;
      email: string;
      companyName: string;
      inn: string;
      unsubscribeToken: string;
      discountPct: number;
    }>;

    if (subscribers.length === 0) {
      return NextResponse.json(
        { error: "Нет подписчиков с подтверждённым согласием на рассылку" },
        { status: 400 }
      );
    }

    const campRow = db
      .prepare(
        `INSERT INTO newsletter_campaigns (
          subject, intro_text, items_json, recipients_count, status, created_by
        ) VALUES (?, ?, ?, ?, 'SENDING', ?)
        RETURNING id`
      )
      .get(
        subject,
        introText,
        JSON.stringify(items.map((i) => i.sku)),
        subscribers.length,
        role
      ) as { id: number };

    const logDelivery = db.prepare(
      `INSERT OR IGNORE INTO newsletter_deliveries (campaign_id, customer_id, email, status, error_text)
       VALUES (?, ?, ?, ?, ?)`
    );

    // Запускаем фоновую рассылку с плавным троттлингом (600 мс между письмами)
    void (async () => {
      let sentCount = 0;
      let failedCount = 0;
      const baseWorkbook = buildArrivalsWorkbookBuffer(items, 0);

      for (const sub of subscribers) {
        const unsubUrl = `${siteUrl}/api/account/unsubscribe?token=${encodeURIComponent(
          sub.unsubscribeToken
        )}`;
        const content = buildEmailContent({
          subject,
          introText,
          items,
          unsubscribeUrl: unsubUrl,
          personalDiscountPct: sub.discountPct,
          companyName: sub.companyName,
        });
        const workbook =
          sub.discountPct > 0
            ? buildArrivalsWorkbookBuffer(items, sub.discountPct)
            : baseWorkbook;

        const res = await sendNewsletterEmail({
          to: sub.email,
          subject,
          text: content.text,
          html: content.html,
          unsubscribeUrl: unsubUrl,
          attachment: {
            filename: `ELAR_postupleniya_${new Date().toISOString().slice(0, 10)}.xlsx`,
            content: workbook,
          },
        });

        if (res.ok) {
          sentCount += 1;
          logDelivery.run(campRow.id, sub.id, sub.email, "SENT", null);
        } else {
          failedCount += 1;
          logDelivery.run(
            campRow.id,
            sub.id,
            sub.email,
            "FAILED",
            res.error || "Ошибка SMTP"
          );
        }

        await new Promise((r) => setTimeout(r, 600));
      }

      db.prepare(
        `UPDATE newsletter_campaigns
         SET sent_count = ?, failed_count = ?, status = 'COMPLETED'
         WHERE id = ?`
      ).run(sentCount, failedCount, campRow.id);
    })();

    return NextResponse.json({
      ok: true,
      campaignId: campRow.id,
      recipientsCount: subscribers.length,
      campaigns: getNewsletterCampaigns(20),
      message: `Рассылка запущена для ${subscribers.length} подписчиков`,
    });
  } catch (err) {
    console.error("newsletter error:", err);
    return NextResponse.json(
      { error: "Ошибка запуска рассылки" },
      { status: 500 }
    );
  }
}
