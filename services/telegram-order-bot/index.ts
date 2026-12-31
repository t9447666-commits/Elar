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
import { sendOrderEmails } from "../../src/lib/integrations/smtp-mailer";
import { notifyOrderToTelegramGroup } from "../../src/lib/integrations/telegram-notify";
import {
  telegramApiRequest,
  telegramDownloadText,
} from "../../src/lib/integrations/telegram-transport";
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
  if (!TOKEN) throw new Error("TELEGRAM_TOKEN_MISSING");
  return telegramApiRequest<T>(TOKEN, method, body, 35000);
}

async function sendText(chatId: number, text: string) {
  await tgCall("sendMessage", {
    chat_id: chatId,
    text,
    disable_web_page_preview: true,
  });
}

async function downloadDocumentText(fileId: string): Promise<string> {
  if (!TOKEN) return "";
  const fileInfo = await tgCall<{ file_path?: string }>("getFile", {
    file_id: fileId,
  });
  if (!fileInfo.file_path) return "";
  return telegramDownloadText(TOKEN, fileInfo.file_path);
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
      @orderId, @productId, @sku, @name, @qty, 'шт',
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
      if (!item.matchedProduct || item.resultingPieces <= 0) continue;
      const prodRow = findProdId.get(item.matchedProduct.sku) as
        | { id: number }
        | undefined;
      const stockRow = prodRow
        ? (findStock.get(prodRow.id) as { qty: number | null } | undefined)
        : undefined;
      const onOwn = (stockRow?.qty ?? 0) > 0;
      const sourceDecision = onOwn ? "OWN_WAREHOUSE" : "COMPETITOR_BUYOUT";
      const piecePrice =
        item.matchedProduct.pricePerPieceRub > 0
          ? item.matchedProduct.pricePerPieceRub
          : item.matchedProduct.pricePerPackRub /
            Math.max(1, item.matchedProduct.packPieces || 1);

      insertItem.run({
        orderId: row.id,
        productId: prodRow?.id ?? null,
        sku: item.matchedProduct.sku,
        name: item.matchedProduct.name,
        qty: item.resultingPieces,
        unitPriceRub: Math.round(piecePrice * 10000) / 10000,
        lineTotalRub: item.lineTotalRub,
        sourceDecision,
      });

      savedItems.push({
        sku: item.matchedProduct.sku,
        name: item.matchedProduct.name,
        qty: item.resultingPieces,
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

  if (text.startsWith("/start") || text === "/help") {
    const payload = text.replace(/^\/start\s*/i, "").trim();
    if (payload.startsWith("p_")) {
      try {
        const db = getDb();
        const share = db
          .prepare(
            "SELECT items_json, total_rub, total_weight_kg FROM pallet_shares WHERE token = ? LIMIT 1"
          )
          .get(payload) as
          | { items_json: string; total_rub: number; total_weight_kg: number }
          | undefined;

        if (share) {
          const items = JSON.parse(share.items_json) as Array<{
            sku: string;
            name: string;
            pieces?: number;
            packs: number;
            packPieces: number;
            pieceWeightKg?: number;
            packWeightKg: number;
            pricePerPieceRub?: number;
            pricePerPackRub: number;
          }>;
          const summary: SpecMatchSummary = {
            totalLines: items.length,
            matchedCount: items.length,
            exactCount: items.length,
            analogCount: 0,
            notFoundCount: 0,
            totalPacks: items.reduce((s, it) => s + (it.packs || 1), 0),
            totalPieces: items.reduce(
              (s, it) => s + (it.pieces ?? it.packs * Math.max(1, it.packPieces || 1)),
              0
            ),
            totalRub: share.total_rub,
            totalWeightKg: share.total_weight_kg,
            items: items.map((it, idx) => {
              const pcs = it.pieces ?? it.packs * Math.max(1, it.packPieces || 1);
              const pcPrice =
                it.pricePerPieceRub && it.pricePerPieceRub > 0
                  ? it.pricePerPieceRub
                  : it.packPieces > 0
                    ? it.pricePerPackRub / it.packPieces
                    : it.pricePerPackRub;
              const pcWeight =
                it.pieceWeightKg && it.pieceWeightKg > 0
                  ? it.pieceWeightKg
                  : it.packPieces > 0
                    ? it.packWeightKg / it.packPieces
                    : 0;
              return {
                lineNumber: idx + 1,
                rawLine: it.name,
                parsed: {
                  itemKind: null,
                  standardCode: null,
                  diameter: null,
                  lengthMm: null,
                  strengthClass: null,
                  requestedQty: pcs,
                  requestedUnit: "шт" as const,
                  hasExplicitQty: true,
                },
                confidence: "EXACT" as const,
                score: 100,
                alternatives: [],
                note: null,
                resultingPieces: pcs,
                resultingWeightKg: Math.round(pcWeight * pcs * 100) / 100,
                recommendedPacks: Math.max(
                  1,
                  Math.ceil(pcs / Math.max(1, it.packPieces || 1))
                ),
                lineTotalRub: Math.round(pcPrice * pcs * 100) / 100,
                matchedProduct: {
                  id: 0,
                  sku: it.sku,
                  slug: it.sku.toLowerCase(),
                  name: it.name,
                  categorySlug: null,
                  categoryName: null,
                  standardCode: null,
                  analogCodes: [],
                  diameter: null,
                  lengthMm: null,
                  strengthClass: null,
                  hardness: null,
                  isHighStrength: false,
                  coating: null,
                  material: null,
                  unit: "шт",
                  packPieces: Math.max(1, it.packPieces || 1),
                  packWeightKg: it.packWeightKg,
                  pieceWeightKg: pcWeight,
                  weightPer1000Kg: 0,
                  pricePerPackRub: it.pricePerPackRub,
                  pricePerPieceRub: pcPrice,
                  pricePerKgRub: 0,
                  inStock: true,
                  lomonosovQty: 0,
                  remoteInStock: true,
                  remoteStockLabel: "в наличии",
                  blueprintPath: "/images/blueprints/bolty.svg",
                  packVariants: [],
                },
              };
            }),
          };

          const lines = items.slice(0, 15).map((it, idx) => {
            const pcs = it.pieces ?? it.packs * Math.max(1, it.packPieces || 1);
            const pcPrice =
              it.pricePerPieceRub && it.pricePerPieceRub > 0
                ? it.pricePerPieceRub
                : it.packPieces > 0
                  ? it.pricePerPackRub / it.packPieces
                  : it.pricePerPackRub;
            return `${idx + 1}. ${it.name} — ${pcs.toLocaleString("ru-RU")} шт. (${(pcPrice * pcs).toFixed(2)} ₽)`;
          });

          if (share.total_rub >= MIN_ORDER_RUB) {
            chatStates.set(chatId, { step: "WAIT_INN", summary });
            await sendText(
              chatId,
              [
                `📦 Получен ваш заказ с сайта ELAR.GROUP (${items.length} поз.):`,
                ...lines,
                "",
                `💰 Итого с НДС 22%: ${share.total_rub.toFixed(2)} ₽`,
                `⚖️ Вес партии (ТК): ${share.total_weight_kg.toFixed(1)} кг`,
                "",
                "Введите ваш ИНН (10 цифр для ЮЛ или 12 цифр для ИП) для оформления счета:",
              ].join("\n")
            );
          } else {
            chatStates.set(chatId, { step: "WAIT_SPEC" });
            await sendText(
              chatId,
              [
                `📦 Получен ваш заказ с сайта ELAR.GROUP (${items.length} поз.):`,
                ...lines,
                "",
                `💰 Итого с НДС 22%: ${share.total_rub.toFixed(2)} ₽`,
                `⚠️ Минимальный оптовый заказ — 30 000 ₽. Отправьте дополнительные позиции текстом или свяжитесь с менеджером: +7 (812) 467-86-20.`,
              ].join("\n")
            );
          }
          return;
        }
      } catch (e) {
        console.error("pallet_shares lookup error:", e);
      }
    }

    if (payload === "spec") {
      chatStates.set(chatId, { step: "WAIT_SPEC" });
      await sendText(
        chatId,
        [
          "📎 Отправьте вашу спецификацию прямо сюда — файлом (.csv / .tsv / .txt) или текстом (до 150 позиций).",
          "",
          "Я сразу подберу аналоги и позиции из наличия, посчитаю вес партии для ТК и сумму с НДС 22% (мин. заказ 30 000 ₽).",
          "Для сброса нажмите /cancel",
        ].join("\n")
      );
      return;
    }

    chatStates.set(chatId, { step: "WAIT_SPEC" });
    await sendText(
      chatId,
      [
        "🔩 Бот оптовых заказов ELAR.GROUP (только ЮЛ и ИП с НДС 22%, от 30 000 ₽).",
        "",
        "Отправьте список крепежа текстом (или файл .xlsx / .xls / .pdf / .csv / .txt), например:",
        "Болт М12х50 DIN 933 8.8 цб - 500 шт",
        "Гайка М12 DIN 934 - 1500 шт",
        "",
        `Продолжая оформление заявки, вы соглашаетесь с Политикой обработки ПДн (152-ФЗ): ${SITE_URL}/privacy`,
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
      const isOfficeOrPdf =
        fname.endsWith(".xlsx") || fname.endsWith(".xls") || fname.endsWith(".pdf");
      if (isOfficeOrPdf) {
        if (ADMIN_CHAT_ID) {
          const senderLabel = msg.from?.username
            ? `@${msg.from.username}`
            : `ID ${chatId}`;
          await tgCall("sendDocument", {
            chat_id: ADMIN_CHAT_ID,
            document: msg.document.file_id,
            caption: `📎 Заявка файлом (${msg.document.file_name || "спецификация"}) от ${senderLabel} (chat_id: ${chatId})`,
          }).catch((err) => {
            console.error("[TG_BOT] Не удалось переслать файл менеджеру:", err);
          });
        }
        await sendText(
          chatId,
          `Файл «${msg.document.file_name || "спецификация"}» принят и передан менеджеру отдела продаж ELAR.GROUP. В ближайшее время подготовим расчёт и счёт с НДС 22%.\n\nЧтобы получить мгновенный подбор прямо здесь, можете также вставить позиции текстом или прислать .csv / .tsv / .txt.`
        );
        return;
      }
      if (!fname.endsWith(".txt") && !fname.endsWith(".csv") && !fname.endsWith(".tsv")) {
        await sendText(
          chatId,
          "Пожалуйста, отправьте список текстом или файл .xlsx / .xls / .pdf / .csv / .tsv / .txt."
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
          `${idx + 1}. ${i.matchedProduct!.name} — ${i.resultingPieces.toLocaleString("ru-RU")} шт. (${i.lineTotalRub.toFixed(2)} ₽)`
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
        `Организация: ${company.name}\nВведите контактный телефон для связи и отправки счета.\n\nОтправляя номер телефона, вы подтверждаете согласие на обработку ПДн по Политике ELAR.GROUP: ${SITE_URL}/privacy`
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
      `Организация: ${text}\nВведите контактный телефон для связи и отправки счета.\n\nОтправляя номер телефона, вы подтверждаете согласие на обработку ПДн по Политике ELAR.GROUP: ${SITE_URL}/privacy`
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

    const tgNotifyPayload = {
      orderId: saved.orderId,
      orderNumber: saved.orderNumber,
      channel: "TELEGRAM" as const,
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
    };

    await Promise.all([
      notifyOrderToTelegramGroup(tgNotifyPayload).catch(() => null),
      sendOrderEmails(tgNotifyPayload).catch(() => null),
    ]);
  }
}

async function registerBotUi(): Promise<void> {
  try {
    await tgCall("setMyCommands", {
      commands: [
        { command: "start", description: "Новая заявка / расчёт по списку" },
        { command: "cancel", description: "Сбросить текущий черновик" },
        { command: "help", description: "Инструкция и контакты ЭЛАР" },
      ],
    });
    await tgCall("setChatMenuButton", {
      menu_button: { type: "commands" },
    });
    await tgCall("setMyShortDescription", {
      short_description:
        "Оптовый крепёж ELAR.GROUP с НДС 22% (ЮЛ и ИП, от 30 000 ₽). Расчёт по списку или файлу .csv/.txt.",
    });
    await tgCall("setMyDescription", {
      description:
        "Официальный бот оптовых заказов ELAR.GROUP (ООО «Система ресурсов»).\n\n• Только ЮЛ и ИП, НДС 22%, от 30 000 ₽\n• Подбор по тексту или файлу .xlsx / .xls / .pdf / .csv / .tsv / .txt\n• Расчёт веса для ТК и счёт по ИНН\n\nТел.: +7 (812) 467-86-20 | sale@elar.group", // tq:off
    });
    console.log("✅ Меню команд и описание Telegram-бота обновлены.");
  } catch (err) {
    console.warn(
      "⚠️ Не удалось обновить меню/описание бота:",
      err instanceof Error ? err.message : String(err)
    );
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
  await registerBotUi();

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
