import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import type { PublicProductDTO } from "@/lib/db/public-queries";

export interface MessengerCartLine {
  product: PublicProductDTO;
  pieces: number;
}

export function buildPalletMessageText(
  items: MessengerCartLine[],
  totalRub: number,
  totalWeightKg: number
): string {
  if (items.length === 0) {
    return "Здравствуйте! Хочу рассчитать оптовый заказ крепежа на ELAR.GROUP.";
  }

  const lines = items.slice(0, 20).map((it, idx) => {
    const piecePrice =
      it.product.pricePerPieceRub > 0
        ? it.product.pricePerPieceRub
        : it.product.pricePerPackRub / Math.max(1, it.product.packPieces || 1);
    const sum = (piecePrice * it.pieces).toFixed(2);
    return `${idx + 1}. ${it.product.name} (#${it.product.sku}) — ${it.pieces.toLocaleString("ru-RU")} шт. (${sum} ₽)`;
  });

  if (items.length > 20) {
    lines.push(`... и ещё ${items.length - 20} поз.`);
  }

  lines.push("");
  lines.push(`Итого с НДС 22%: ${totalRub.toFixed(2)} ₽`);
  lines.push(`Вес партии: ${totalWeightKg.toFixed(1)} кг`);
  lines.push("Прошу выставить счет (готов сообщить ИНН).");

  return lines.join("\n");
}

function sanitizeTelegramStartParam(raw: string): string {
  const cleaned = raw.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  return cleaned || "site";
}

export function getMessengerLinks(
  messageText: string,
  telegramStartParam = "site"
) {
  const encoded = encodeURIComponent(messageText);

  const tgBase =
    process.env.NEXT_PUBLIC_TELEGRAM_ORDER_BOT_URL || COMPANY_REQUISITES.telegramBotUrl;
  const waBase =
    process.env.NEXT_PUBLIC_WHATSAPP_URL || COMPANY_REQUISITES.whatsappUrl;
  const maxBase =
    process.env.NEXT_PUBLIC_MAX_URL || COMPANY_REQUISITES.maxUrl;

  const tgSep = tgBase.includes("?") ? "&" : "?";
  const waSep = waBase.includes("?") ? "&" : "?";
  const maxSep = maxBase.includes("?") ? "&" : "?";

  const isTelegramBot = /bot(?:$|[/?#])/i.test(tgBase);
  const tgUrl = isTelegramBot
    ? `${tgBase}${tgSep}start=${encodeURIComponent(sanitizeTelegramStartParam(telegramStartParam))}`
    : `${tgBase}${tgSep}text=${encoded}`;

  return {
    telegram: tgUrl,
    whatsapp: `${waBase}${waSep}text=${encoded}`,
    max: `${maxBase}${maxSep}text=${encoded}`,
  };
}
