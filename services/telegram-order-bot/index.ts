import dns from "node:dns";
import fs from "node:fs";
import path from "node:path";

dns.setDefaultResultOrder("ipv4first");

import { closeDb, getDb } from "../../src/lib/db";
import { initializeSchema } from "../../src/lib/db/schema";
import { lookupCompanyByInn, validateRussianInn } from "../../src/lib/integrations/dadata";
import {
  createOrderQuoteToken,
  runAndCacheInnScoring,
} from "../../src/lib/integrations/inn-scoring";
import { notifyOrderToTelegramGroup } from "../../src/lib/integrations/telegram-notify";
import {
  matchSpecificationText,
  type SpecMatchSummary,
} from "../../src/lib/matcher/spec-matcher";
import {
  handleOwnerUpdate,
  type TgCallbackQuery,
} from "../telegram-owner-bot/index";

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

const TOKEN = process.env.TELEGRAM_ORDER_BOT_TOKEN?.trim();
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
const MIN_ORDER_RUB = 30000;
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group").replace(
  /\/$/,
  ""
);

interface TgUpdate {
  update_id: number;
  message?: {
    message_id: number;
    chat: { id: number; type?: string; first_name?: string; username?: string };
    from?: { first_name?: string; last_name?: string; username?: string };
    text?: string;
    document?: {
      file_id: string;
      file_name?: string;
      file_size?: number;
    };
  };
  callback_query?: TgCallbackQuery;
}

interface ChatDraft {
  step: "WAIT_SPEC" | "WAIT_INN" | "WAIT_COMPANY" | "WAIT_PHONE";
  summary?: SpecMatchSummary;
  inn?: string;
  entityType?: "UL" | "IP";
  companyName?: string;
  kpp?: string | null;
  ogrn?: string | null;
  address?: string | null;
  contactName?: string | null;
}

const chatStates = new Map<number, ChatDraft>();

async function tgCall<T>(method: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as { ok: boolean; result: T; description?: string };
  if (!json.ok) {
    throw new Error(`TG_API_${method}: ${json.description || "unknown"}`);
  }
  return json.result;
}

async function sendText(chatId: number, text: string) {
  await tgCall("sendMessage", {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
  });
}

async function downloadDocumentText(fileId: string): Promise<string> {
  const fileInfo = await tgCall<{ file_path?: string }>("getFile", {
    file_id: fileId,
  });
  if (!fileInfo.file_path) return "";
  const res = await fetch(
    `https://api.telegram.org/file/bot${TOKEN}/${fileInfo.file_path}`
  );
  if (!res.ok) return "";
  return await res.text();
}

function saveTelegramOrder(
  draft: ChatDraft,
  phone: string
): {
  orderId: number;
  orderNumber: string;
  quoteUrl: string;
  totalRub: number;
  items: Array<{
    sku: string;
    name: string;
    qty: number;
    lineTotalRub: number;
    sourceDecision: string;
  }>;
} {
  const db = getDb();
  const summary = draft.summary!;
  const ymd = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const orderNumber = `EL-${ymd}-${Math.floor(1000 + Math.random() * 9000)}`;

  const findProdId = db.prepare("SELECT id FROM products WHERE sku = ? LIMIT 1");
  const findStock = db.prepare(
    "SELECT SUM(qty_available) AS qty FROM warehouse_stock WHERE product_id = ? AND qty_available > 0"
  );

  const insertOrder = db.prepare(`
    INSERT INTO orders (
      order_number, channel, customer_inn, customer_name,
      contact_name, contact_phone, total_rub, total_weight_kg, status
    ) VALUES (
      @orderNumber, 'TELEGRAM', @inn, @companyName,
      @contactName, @phone, @totalRub, @totalWeightKg, 'NEW'
    )
    RETURNING id
  `);

  const insertItem = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, sku, name, qty, unit,
      unit_price_rub, manual_discount_percent, line_total_rub, source_decision
    ) VALUES (
      @orderId, @productId, @sku, @name, @qty, 'уп',
      @unitPriceRub, 0, @lineTotalRub, @sourceDecision
    )
  `);

  const savedItems: Array<{
    sku: string;
    name: string;
    qty: number;
    lineTotalRub: number;
    sourceDecision: string;
  }> = [];

  const tx = db.transaction(() => {
    const row = insertOrder.get({
      orderNumber,
      inn: draft.inn!,
      companyName: draft.companyName || `ИНН ${draft.inn}`,
      contactName: draft.contactName || null,
      phone,
      totalRub: summary.totalRub,
      totalWeightKg: summary.totalWeightKg,
    }) as { id: number };

    for (const item of summary.items) {
      if (!item.matchedProduct || item.recommendedPacks <= 0) continue;
      const prodRow = findProdId.get(item.matchedProduct.sku) as
        | { id: number }
        | undefined;
      const stockRow = prodRow
        ? (findStock.get(prodRow.id) as { qty: number | null } | undefined)
        : undefined;
      const onOwn = (stockRow?.qty ?? 0) > 0;
      const sourceDecision = onOwn ? "OWN_WAREHOUSE" : "COMPETITOR_BUYOUT";

      insertItem.run({
        orderId: row.id,
        productId: prodRow?.id ?? null,
        sku: item.matchedProduct.sku,
        name: item.matchedProduct.name,
        qty: item.recommendedPacks,
        unitPriceRub: item.matchedProduct.pricePerPackRub,
        lineTotalRub: item.lineTotalRub,
        sourceDecision,
      });

      savedItems.push({
        sku: item.matchedProduct.sku,
        name: item.matchedProduct.name,
        qty: item.recommendedPacks,
        lineTotalRub: item.lineTotalRub,
        sourceDecision,
      });
    }
    return row.id;
  });
  const orderId = tx();

  const token = createOrderQuoteToken(orderNumber);
  return {
    orderId,
    orderNumber,
    quoteUrl: `${SITE_URL}/orders/${orderNumber}/quote?token=${token}`,
    totalRub: summary.totalRub,
    items: savedItems,
  };
}

async function handleUpdate(upd: TgUpdate) {
  // 1. Callback-кнопки и команды внутри закрытой группы команды -> Пульт владельца
  if (upd.callback_query) {
    await handleOwnerUpdate(upd, ADMIN_CHAT_ID, tgCall);
    return;
  }

  const msg = upd.message;
  if (!msg) return;
  const chatId = msg.chat.id;

  if (ADMIN_CHAT_ID && String(chatId) === ADMIN_CHAT_ID) {
    await handleOwnerUpdate(upd, ADMIN_CHAT_ID, tgCall);
    return;
  }

  // В сторонних группах (не ADMIN_CHAT_ID) не работаем — прием заказов только в ЛС
  if (msg.chat.type && msg.chat.type !== "private") {
    return;
  }

  const text = (msg.text || "").trim();

  if (text === "/start" || text === "/help") {
    chatStates.set(chatId, { step: "WAIT_SPEC" });
    await sendText(
      chatId,
      [
        "🔩 Бот оптовых заказов ELAR.GROUP (только ЮЛ и ИП с НДС 22%, от 30 000 ₽).",
        "",
        "Отправьте список крепежа текстом (или файл .csv / .txt), например:",
        "Болт М12х50 DIN 933 8.8 цб - 500 шт",
        "Гайка М12 DIN 934 - 1500 шт",
        "",
        "Для сброса нажмите /cancel",
      ].join("\n")
    );
    return;
  }

  if (text === "/cancel") {
    chatStates.set(chatId, { step: "WAIT_SPEC" });
    await sendText(chatId, "Черновик очищен. Отправьте новую спецификацию.");
    return;
  }

  const state = chatStates.get(chatId) || { step: "WAIT_SPEC" as const };

  if (state.step === "WAIT_SPEC") {
    let specInput = text;
    if (msg.document) {
      const fname = (msg.document.file_name || "").toLowerCase();
      if (!fname.endsWith(".txt") && !fname.endsWith(".csv") && !fname.endsWith(".tsv")) {
        await sendText(
          chatId,
          "Пожалуйста, отправьте список текстом или файл .csv / .tsv / .txt (до 150 позиций)."
        );
        return;
      }
      specInput = await downloadDocumentText(msg.document.file_id);
    }

    if (!specInput.trim()) {
      await sendText(chatId, "Не удалось прочитать список. Пришлите текст заявки.");
      return;
    }

    const summary = matchSpecificationText(specInput, 150);
    if (summary.matchedCount === 0) {
      await sendText(
        chatId,
        "Не удалось подобрать позиции по этой строке. Укажите стандарт, диаметр и длину (например: Болт М12х50 DIN 933 8.8 - 500 шт)."
      );
      return;
    }

    const lines = summary.items
      .filter((i) => i.matchedProduct)
      .slice(0, 15)
      .map(
        (i, idx) =>
          `${idx + 1}. ${i.matchedProduct!.name} — ${i.recommendedPacks} уп. (${i.lineTotalRub.toFixed(2)} ₽)`
      );

    if (summary.totalRub < MIN_ORDER_RUB) {
      await sendText(
        chatId,
        [
          ...lines,
          "",
          `Итого с НДС 22%: ${summary.totalRub.toFixed(2)} ₽ (вес ${summary.totalWeightKg} кг).`,
          `⚠️ Минимальный оптовый заказ — 30 000 ₽. Добавьте позиций и отправьте полный список заново.`,
        ].join("\n")
      );
      return;
    }

    chatStates.set(chatId, { step: "WAIT_INN", summary });
    await sendText(
      chatId,
      [
        "✅ Подобрано позиций: " + summary.matchedCount,
        ...lines,
        "",
        `💰 Итого с НДС 22%: ${summary.totalRub.toFixed(2)} ₽`,
        `📦 Вес партии (ТК): ${summary.totalWeightKg} кг`,
        "",
        "Введите ваш ИНН (10 цифр для ЮЛ или 12 цифр для ИП) для оформления счета:",
      ].join("\n")
    );
    return;
  }

  if (state.step === "WAIT_INN") {
    const check = validateRussianInn(text);
    if (!check.valid || !check.entityType) {
      await sendText(
        chatId,
        "Некорректный ИНН. Введите 10 цифр (ЮЛ) или 12 цифр (ИП):"
      );
      return;
    }
    const tgUserLabel = [
      msg.from?.first_name,
      msg.from?.last_name,
      msg.from?.username ? `@${msg.from.username}` : null,
    ]
      .filter(Boolean)
      .join(" ");
    const company = await lookupCompanyByInn(check.inn);

    if (company?.name) {
      chatStates.set(chatId, {
        ...state,
        step: "WAIT_PHONE",
        inn: check.inn,
        entityType: check.entityType,
        companyName: company.name,
        kpp: company.kpp,
        ogrn: company.ogrn,
        address: company.address,
        contactName: tgUserLabel || null,
      });
      await sendText(
        chatId,
        `Организация: ${company.name}\nВведите контактный телефон для связи и отправки счета:`
      );
      return;
    }

    chatStates.set(chatId, {
      ...state,
      step: "WAIT_COMPANY",
      inn: check.inn,
      entityType: check.entityType,
      contactName: tgUserLabel || null,
    });
    await sendText(
      chatId,
      "ИНН принят. Укажите наименование вашей организации (например, ООО «Вектор» или ИП Иванов И.И.):"
    );
    return;
  }

  if (state.step === "WAIT_COMPANY") {
    if (text.length < 3) {
      await sendText(chatId, "Введите полное или краткое название вашей организации / ИП:");
      return;
    }
    chatStates.set(chatId, {
      ...state,
      step: "WAIT_PHONE",
      companyName: text,
    });
    await sendText(
      chatId,
      `Организация: ${text}\nВведите контактный телефон для связи и отправки счета:`
    );
    return;
  }

  if (state.step === "WAIT_PHONE") {
    if (text.replace(/\D/g, "").length < 10) {
      await sendText(chatId, "Введите корректный номер телефона (минимум 10 цифр):");
      return;
    }
    const saved = saveTelegramOrder(state, text);
    const scoring = await runAndCacheInnScoring(
      state.inn!,
      state.companyName
    ).catch(() => null);
    chatStates.set(chatId, { step: "WAIT_SPEC" });
    await sendText(
      chatId,
      [
        `🎉 Заявка № ${saved.orderNumber} принята!`,
        `Сумма с НДС 22%: ${saved.totalRub.toFixed(2)} ₽`,
        `КП / Заявка на счет: ${saved.quoteUrl}`,
        "",
        "Менеджер ЭЛАР проверит наличие и выставит счет. Для нового заказа просто пришлите следующий список.",
      ].join("\n")
    );

    await notifyOrderToTelegramGroup({
      orderId: saved.orderId,
      orderNumber: saved.orderNumber,
      channel: "TELEGRAM",
      inn: state.inn!,
      entityType: state.entityType ?? null,
      companyName: state.companyName || `ИНН ${state.inn}`,
      kpp: state.kpp ?? null,
      ogrn: state.ogrn ?? null,
      address: state.address ?? null,
      contactName: state.contactName ?? null,
      contactPhone: text,
      totalRub: saved.totalRub,
      totalWeightKg: state.summary?.totalWeightKg ?? 0,
      quoteUrl: saved.quoteUrl,
      scoring,
      items: saved.items,
    }).catch(() => null);
  }
}

async function main() {
  if (!TOKEN) {
    console.log(
      "⚠️ TELEGRAM_ORDER_BOT_TOKEN не задан в .env — добавьте токен от @BotFather для запуска бота заказов."
    );
    return;
  }

  const db = getDb();
  initializeSchema(db);

  let offset = 0;
  console.log("🤖 Telegram-бот заказов ELAR.GROUP запущен (long-polling)...");

  process.on("SIGINT", () => {
    closeDb();
    process.exit(0);
  });

  while (true) {
    try {
      const updates = await tgCall<TgUpdate[]>("getUpdates", {
        offset,
        timeout: 25,
      });
      for (const u of updates) {
        offset = u.update_id + 1;
        await handleUpdate(u);
      }
    } catch (err) {
      console.error("Ошибка Telegram polling:", err);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
