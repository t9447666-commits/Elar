import type { PublicProductDTO } from "@/lib/db/public-queries";

export interface MessengerCartLine {
  product: PublicProductDTO;
  packs: number;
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
    const sum = (it.product.pricePerPackRub * it.packs).toFixed(2);
    return `${idx + 1}. ${it.product.name} (#${it.product.sku}) — ${it.packs} уп. (${sum} ₽)`;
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

export function getMessengerLinks(messageText: string) {
  const encoded = encodeURIComponent(messageText);

  const tgBase =
    process.env.NEXT_PUBLIC_TELEGRAM_ORDER_BOT_URL || "https://t.me/ELAR_service_bot";
  const waBase =
    process.env.NEXT_PUBLIC_WHATSAPP_URL || "https://wa.me/78005506442";
  const maxBase =
    process.env.NEXT_PUBLIC_MAX_URL || "https://max.ru";

  const tgSep = tgBase.includes("?") ? "&" : "?";
  const waSep = waBase.includes("?") ? "&" : "?";

  return {
    telegram: `${tgBase}${tgSep}text=${encoded}`,
    whatsapp: `${waBase}${waSep}text=${encoded}`,
    max: maxBase,
  };
}
