import dns from "node:dns";
import type { InnScoringResult } from "./inn-scoring";

dns.setDefaultResultOrder("ipv4first");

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
    lines.push(`• Адрес: ${p.address}`);
  }
  lines.push(
    `• Контакт: ${p.contactName || "Не указан"} | Тел: ${p.contactPhone}${p.contactEmail ? ` | ${p.contactEmail}` : ""}`
  );
  if (p.deliveryComment) {
    lines.push(`• Комментарий: ${p.deliveryComment}`);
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
      `${idx + 1}. ${it.name} — ${it.qty} уп. (${formatRub(it.lineTotalRub)} ₽) [${srcTag}]`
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
  if (!token || !chatId) return false;

  const text = formatOrderTelegramMessage(payload);
  try {
    const res = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(8000),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
