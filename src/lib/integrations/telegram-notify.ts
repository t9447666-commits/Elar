import type { SafetyAuditReport } from "@/lib/pricing/price-engine";
import type { InnScoringResult } from "./inn-scoring";
import { telegramApiRequest } from "./telegram-transport";

export interface OrderTelegramNotificationItem {
  sku: string;
  name: string;
  qty: number;
  lineTotalRub: number;
  sourceDecision?: string;
}

export interface OrderTelegramNotificationPayload {
  orderId: number;
  orderNumber: string;
  channel: "SITE" | "TELEGRAM" | "WHATSAPP" | "MAX";
  inn: string;
  entityType?: "UL" | "IP" | null;
  companyName: string;
  kpp?: string | null;
  ogrn?: string | null;
  address?: string | null;
  contactName?: string | null;
  contactPhone: string;
  contactEmail?: string | null;
  deliveryComment?: string | null;
  utmSummary?: string | null;
  totalRub: number;
  totalWeightKg: number;
  quoteUrl: string;
  scoring: InnScoringResult | null;
  items: OrderTelegramNotificationItem[];
}

function formatRub(n: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

function translateStatus(status: string | undefined): string {
  switch (status) {
    case "ACTIVE":
      return "Действующая";
    case "LIQUIDATING":
      return "В процессе ликвидации";
    case "LIQUIDATED":
      return "Ликвидирована";
    case "BANKRUPT":
      return "Банкротство";
    case "NOT_FOUND":
      return "Не найдена в ЕГРЮЛ/ЕГРИП";
    default:
      return status || "Требуется проверка";
  }
}

export function formatOrderTelegramMessage(
  p: OrderTelegramNotificationPayload
): string {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
  ).replace(/\/$/, "");
  const sc = p.scoring;
  const light =
    sc?.trafficLight === "GREEN"
      ? "🟢 НАДЁЖНЫЙ (GREEN)"
      : sc?.trafficLight === "YELLOW"
        ? "🟡 ВНИМАНИЕ (YELLOW)"
        : sc?.trafficLight === "RED"
          ? "🔴 РИСК (RED)"
          : "⚪ НЕ ПРОВЕРЕН";

  const entityLabel =
    (sc?.entityType || p.entityType) === "IP"
      ? "ИП"
      : (sc?.entityType || p.entityType) === "UL"
        ? "Юр. лицо"
        : p.inn.length === 12
          ? "ИП"
          : "Юр. лицо";

  const kpp = sc?.kpp || p.kpp;
  const ogrn = sc?.ogrn || p.ogrn;
  const regDate = sc?.regDate
    ? new Date(sc.regDate).toLocaleDateString("ru-RU")
    : null;
  const capital =
    typeof sc?.authorizedCapitalRub === "number" && sc.authorizedCapitalRub > 0
      ? `${sc.authorizedCapitalRub.toLocaleString("ru-RU")} ₽`
      : null;

  const lines: string[] = [
    `📥 НОВЫЙ ЗАКАЗ № ${p.orderNumber} (${p.channel})`,
    "",
    "🏢 КЛИЕНТ И РЕКВИЗИТЫ:",
    `• Организация: ${sc?.companyName || p.companyName || `ИНН ${p.inn}`}`,
    `• Тип: ${entityLabel} | ИНН: ${p.inn}${kpp ? ` | КПП: ${kpp}` : ""}${ogrn ? ` | ОГРН: ${ogrn}` : ""}`,
  ];

  if (p.address) {
    lines.push(`• Адрес (ЕГРЮЛ): ${p.address}`);
  }
  lines.push(
    "• Контакты (152-ФЗ): скрыты в Telegram — открыть в карточке /admin"
  );
  if (p.deliveryComment) {
    lines.push(`• Комментарий: ${p.deliveryComment}`);
  }
  if (p.utmSummary) {
    lines.push(`• Источник (UTM/yclid): ${p.utmSummary}`);
  }

  lines.push("", "🛡️ ИНН-СКОРИНГ (ФНС / ЕГРЮЛ):");
  lines.push(`• Светофор: ${light}`);
  lines.push(`• Статус: ${translateStatus(sc?.status)}`);
  if (regDate) lines.push(`• Дата регистрации: ${regDate}`);
  if (capital) lines.push(`• Уставный капитал: ${capital}`);

  if (sc?.riskFactors && sc.riskFactors.length > 0) {
    for (const rf of sc.riskFactors.slice(0, 5)) {
      lines.push(`  – ${rf}`);
    }
  } else if (sc?.trafficLight === "GREEN") {
    lines.push("  – Стоп-факторов и признаков ликвидации не выявлено");
  }

  lines.push("", `📦 СОСТАВ ЗАКАЗА (поз.: ${p.items.length}):`);
  for (const [idx, it] of p.items.slice(0, 10).entries()) {
    const srcTag =
      it.sourceDecision === "OWN_WAREHOUSE" ? "Склад ЭЛАР" : "Под закупку";
    lines.push(
      `${idx + 1}. ${it.name} — ${it.qty.toLocaleString("ru-RU")} шт. (${formatRub(it.lineTotalRub)} ₽) [${srcTag}]`
    );
  }
  if (p.items.length > 10) {
    lines.push(`... и ещё ${p.items.length - 10} поз.`);
  }

  lines.push(
    "",
    `⚖️ Вес (ТК): ${p.totalWeightKg} кг`,
    `💰 Итого с НДС 22%: ${formatRub(p.totalRub)} ₽`,
    `📄 КП: ${p.quoteUrl}`,
    `🔧 Админка заказа: ${siteUrl}/admin/orders/${p.orderId}`
  );

  return lines.join("\n").slice(0, 3900);
}

export async function notifyOrderToTelegramGroup(
  payload: OrderTelegramNotificationPayload
): Promise<boolean> {
  const token =
    process.env.TELEGRAM_OWNER_BOT_TOKEN?.trim() ||
    process.env.TELEGRAM_ORDER_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
  if (!token || !chatId) {
    console.error(
      `[TG_NOTIFY] Пропуск уведомления по заказу ${payload.orderNumber}: не задан ${!token ? "TELEGRAM_*_BOT_TOKEN" : "TELEGRAM_ADMIN_CHAT_ID"}`
    );
    return false;
  }

  const text = formatOrderTelegramMessage(payload);
  const delaysMs = [0, 1000, 2500];
  let lastErr: unknown;

  for (let attempt = 0; attempt < delaysMs.length; attempt++) {
    if (delaysMs[attempt] > 0) {
      await new Promise((r) => setTimeout(r, delaysMs[attempt]));
    }
    try {
      await telegramApiRequest(
        token,
        "sendMessage",
        {
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        },
        15000
      );
      if (attempt > 0) {
        console.log(
          `[TG_NOTIFY] Заказ ${payload.orderNumber} доставлен в Telegram с попытки ${attempt + 1}/${delaysMs.length}`
        );
      }
      return true;
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.error(
        `[TG_NOTIFY] Ошибка отправки заказа ${payload.orderNumber} (попытка ${attempt + 1}/${delaysMs.length}): ${msg}`
      );
    }
  }

  console.error(
    `[TG_NOTIFY] НЕ УДАЛОСЬ доставить заказ ${payload.orderNumber} в Telegram после ${delaysMs.length} попыток:`,
    lastErr instanceof Error ? lastErr.message : String(lastErr)
  );
  return false;
}

/**
 * Авто-пуш в закрытую группу Telegram при срабатывании предохранителей Ценового радара (10% / 20%).
 */
export async function notifyPriceRadarSafetyToTelegram(
  report: SafetyAuditReport
): Promise<boolean> {
  if (report.newlyFrozenCount === 0 && report.alarms10Count === 0) {
    return false;
  }

  const token =
    process.env.TELEGRAM_OWNER_BOT_TOKEN?.trim() ||
    process.env.TELEGRAM_ORDER_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
  if (!token || !chatId) {
    console.error(
      "[TG_RADAR] Пропуск алерта предохранителей 10%/20%: не задан токен или TELEGRAM_ADMIN_CHAT_ID"
    );
    return false;
  }

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
  ).replace(/\/$/, "");

  const lines: string[] = [
    "🛡️ ЦЕНОВОЙ РАДАР ELAR — ПРЕДОХРАНИТЕЛИ (10% / 20%)",
    `• Проверено SKU: ${report.checkedProducts}`,
    `• Заморожено новых (>=20% убытка): ${report.newlyFrozenCount} (всего в заморозке: ${report.frozen20Count})`,
    `• Алярмов (>10% убытка): ${report.alarms10Count}`,
  ];

  if (report.sampleFrozen.length > 0) {
    lines.push("", "🔴 Новые заморозки (>=20%):");
    for (const it of report.sampleFrozen.slice(0, 5)) {
      const src = it.costSource === "OWN_WAREHOUSE" ? "склад" : "закупка";
      lines.push(
        `– ${it.sku} ${it.name}: витрина ${formatRub(it.sellPrice)} ₽ vs ${src} ${formatRub(it.costPrice)} ₽ (-${it.lossPct}%)`
      );
    }
  }

  if (report.sampleAlarms.length > 0) {
    lines.push("", "🟡 Алярмы (>10%):");
    for (const it of report.sampleAlarms.slice(0, 5)) {
      const src = it.costSource === "OWN_WAREHOUSE" ? "склад" : "закупка";
      lines.push(
        `– ${it.sku} ${it.name}: витрина ${formatRub(it.sellPrice)} ₽ vs ${src} ${formatRub(it.costPrice)} ₽ (-${it.lossPct}%)`
      );
    }
  }

  lines.push("", `🔧 Админка: ${siteUrl}/admin`);
  const text = lines.join("\n").slice(0, 3900);

  const delaysMs = [0, 1500, 3000];
  for (let attempt = 0; attempt < delaysMs.length; attempt++) {
    if (delaysMs[attempt] > 0) {
      await new Promise((r) => setTimeout(r, delaysMs[attempt]));
    }
    try {
      await telegramApiRequest(
        token,
        "sendMessage",
        {
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        },
        15000
      );
      return true;
    } catch (err) {
      console.error(
        `[TG_RADAR] Ошибка отправки алерта 10%/20% (попытка ${attempt + 1}/${delaysMs.length}):`,
        err instanceof Error ? err.message : String(err)
      );
    }
  }
  return false;
}
