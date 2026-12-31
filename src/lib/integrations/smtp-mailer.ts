import nodemailer from "nodemailer";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import type { OrderTelegramNotificationPayload } from "./telegram-notify";

function formatRub(n: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

function createSmtpTransport() {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim() || COMPANY_REQUISITES.email;
  const pass = process.env.SMTP_PASS?.trim();
  const port = Number.parseInt(process.env.SMTP_PORT || "465", 10) || 465;

  if (!host || !user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
  });
}

export async function sendOrderEmails(
  payload: OrderTelegramNotificationPayload
): Promise<{ managerSent: boolean; clientSent: boolean }> {
  const transporter = createSmtpTransport();
  if (!transporter) {
    return { managerSent: false, clientSent: false };
  }

  const fromUser = process.env.SMTP_USER?.trim() || COMPANY_REQUISITES.email;
  const fromHeader = `${COMPANY_REQUISITES.brand} (${COMPANY_REQUISITES.shortName}) <${fromUser}>`;
  const notifyTo =
    process.env.SMTP_NOTIFY_TO?.trim() || COMPANY_REQUISITES.email;

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
  ).replace(/\/$/, "");

  const sc = payload.scoring;
  const lightLabel =
    sc?.trafficLight === "GREEN"
      ? "ЗЕЛЕНЫЙ (Надежный)"
      : sc?.trafficLight === "YELLOW"
        ? "ЖЕЛТЫЙ (Требует внимания)"
        : sc?.trafficLight === "RED"
          ? "КРАСНЫЙ (Высокий риск)"
          : "Не проверен";

  const itemsLines = payload.items
    .map(
      (it, idx) =>
        `${idx + 1}. ${it.name} (#${it.sku}) — ${it.qty.toLocaleString("ru-RU")} шт. = ${formatRub(it.lineTotalRub)} ₽ [${
          it.sourceDecision === "OWN_WAREHOUSE" ? "Склад ЭЛАР" : "Под закупку"
        }]`
    )
    .join("\n");

  const managerText = [
    `Новый оптовый заказ № ${payload.orderNumber} (канал: ${payload.channel})`,
    "",
    `Клиент: ${sc?.companyName || payload.companyName}`,
    `ИНН: ${payload.inn}${sc?.kpp ? ` | КПП: ${sc.kpp}` : ""}${sc?.ogrn ? ` | ОГРН: ${sc.ogrn}` : ""}`,
    `Скоринг ФНС/ЕГРЮЛ: ${lightLabel} (статус: ${sc?.status || "н/д"})`,
    ...(sc?.riskFactors?.length
      ? sc.riskFactors.map((r) => `  - ${r}`)
      : []),
    `Контакт: ${payload.contactName || "Не указан"} | Тел: ${payload.contactPhone}${
      payload.contactEmail ? ` | Email: ${payload.contactEmail}` : ""
    }`,
    payload.deliveryComment ? `Комментарий: ${payload.deliveryComment}` : "",
    "",
    "Состав заказа:",
    itemsLines,
    "",
    `Вес партии (ТК): ${payload.totalWeightKg} кг`,
    `Итого с НДС 22%: ${formatRub(payload.totalRub)} ₽`,
    `КП / Заявка на счет: ${payload.quoteUrl}`,
    `Карточка заказа в админке: ${siteUrl}/admin/orders/${payload.orderId}`,
  ]
    .filter(Boolean)
    .join("\n");

  let managerSent = false;
  let clientSent = false;

  try {
    await transporter.sendMail({
      from: fromHeader,
      to: notifyTo,
      subject: `[ELAR.GROUP] Новый заказ ${payload.orderNumber} на ${formatRub(payload.totalRub)} ₽ (ИНН ${payload.inn})`,
      text: managerText,
    });
    managerSent = true;
  } catch (err) {
    console.warn("SMTP manager notify error:", err);
  }

  if (payload.contactEmail && payload.contactEmail.includes("@")) {
    const clientText = [
      `Здравствуйте${payload.contactName ? `, ${payload.contactName}` : ""}!`,
      "",
      `Ваша оптовая заявка № ${payload.orderNumber} принята платформой ${COMPANY_REQUISITES.brand} (${COMPANY_REQUISITES.fullName}).`,
      `Сумма заказа с НДС 22%: ${formatRub(payload.totalRub)} ₽ (расчетный вес: ${payload.totalWeightKg} кг).`,
      "",
      `Ссылка на коммерческое предложение и заявку на счет:`,
      payload.quoteUrl,
      "",
      "Менеджер проверит наличие по позициям и свяжется с вами для выставления счета.",
      "",
      `С уважением, отдел оптовых продаж ${COMPANY_REQUISITES.brand}`,
      `Тел.: ${COMPANY_REQUISITES.phoneDisplay} | WhatsApp/MAX: ${COMPANY_REQUISITES.messengerPhoneDisplay}`,
      `E-mail: ${COMPANY_REQUISITES.email}`,
    ].join("\n");

    try {
      await transporter.sendMail({
        from: fromHeader,
        to: payload.contactEmail,
        subject: `Заявка № ${payload.orderNumber} принята — ${COMPANY_REQUISITES.brand}`,
        text: clientText,
      });
      clientSent = true;
    } catch (err) {
      console.warn("SMTP client notify error:", err);
    }
  }

  return { managerSent, clientSent };
}
