import { closeDb, getDb } from "../../src/lib/db";
import { initializeSchema } from "../../src/lib/db/schema";
import { runSafetyKillswitchAudit } from "../../src/lib/pricing/price-engine";

const TOKEN = process.env.TELEGRAM_OWNER_BOT_TOKEN?.trim();
const ADMIN_CHAT_ID = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();

export interface TgCallbackQuery {
  id: string;
  data?: string;
  message?: { chat: { id: number }; message_id: number };
}

export interface TgOwnerUpdate {
  update_id: number;
  message?: {
    chat: { id: number; type?: string };
    text?: string;
  };
  callback_query?: TgCallbackQuery;
}

export type TgCallFn = <T>(
  method: string,
  body: Record<string, unknown>
) => Promise<T>;

async function tgCall<T>(method: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as { ok: boolean; result: T; description?: string };
  if (!json.ok) {
    throw new Error(`TG_OWNER_${method}: ${json.description || "unknown"}`);
  }
  return json.result;
}

function getEmergencyStopState(): boolean {
  const db = getDb();
  const row = db
    .prepare("SELECT value FROM system_settings WHERE key = 'EMERGENCY_STOP_ENABLED'")
    .get() as { value: string } | undefined;
  return row?.value === "true";
}

function setEmergencyStopState(enabled: boolean): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO system_settings (key, value, updated_at)
     VALUES ('EMERGENCY_STOP_ENABLED', ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  ).run(enabled ? "true" : "false");

  db.prepare(
    `INSERT INTO price_engine_logs (event_type, message)
     VALUES ('EMERGENCY_STOP', ?)`
  ).run(
    enabled
      ? "Включен глобальный EMERGENCY_STOP через Telegram-пульт владельца"
      : "Снят глобальный EMERGENCY_STOP через Telegram-пульт владельца"
  );
}

function buildMainMenuKeyboard() {
  const stopped = getEmergencyStopState();
  return {
    inline_keyboard: [
      [
        { text: "📊 Статус и статистика", callback_data: "status" },
        { text: "🛡️ Аудит 10% / 20%", callback_data: "run_audit" },
      ],
      [
        {
          text: stopped
            ? "🟢 СНЯТЬ EMERGENCY_STOP"
            : "🛑 ВКЛЮЧИТЬ EMERGENCY_STOP",
          callback_data: "toggle_emergency",
        },
      ],
    ],
  };
}

function buildStatusText(): string {
  const db = getDb();
  const activeSkus = (
    db
      .prepare(
        "SELECT COUNT(*) c FROM products WHERE is_active = 1 AND is_frozen = 0 AND price_per_pack_rub > 0"
      )
      .get() as { c: number }
  ).c;
  const frozenSkus = (
    db.prepare("SELECT COUNT(*) c FROM products WHERE is_frozen = 1").get() as {
      c: number;
    }
  ).c;
  const ordersNew = (
    db.prepare("SELECT COUNT(*) c FROM orders WHERE status = 'NEW'").get() as {
      c: number;
    }
  ).c;
  const stopped = getEmergencyStopState();

  return [
    "🎛️ ПУЛЬТ ВЛАДЕЛЬЦА ELAR.GROUP",
    "",
    `Красный рубильник: ${stopped ? "🛑 ОСТАНОВЛЕН (EMERGENCY_STOP)" : "🟢 РАБОТАЕТ В ШТАТНОМ РЕЖИМЕ"}`,
    `Активных SKU на витрине: ${activeSkus.toLocaleString("ru-RU")}`,
    `Заморожено авто-рубильником (≥20%): ${frozenSkus}`,
    `Новых заказов в ожидании: ${ordersNew}`,
  ].join("\n");
}

async function sendFrozenAlertCards(
  chatId: number,
  callApi: TgCallFn = tgCall
) {
  const db = getDb();
  const frozen = db
    .prepare(
      `SELECT id, sku, name, price_per_pack_rub AS price, freeze_reason AS reason
       FROM products
       WHERE is_frozen = 1
       ORDER BY updated_at DESC
       LIMIT 5`
    )
    .all() as Array<{
    id: number;
    sku: string;
    name: string;
    price: number;
    reason: string | null;
  }>;

  if (frozen.length === 0) {
    await callApi("sendMessage", {
      chat_id: chatId,
      text: "🟢 Замороженных позиций (≥ 20% убытка) сейчас нет.",
    });
    return;
  }

  for (const item of frozen) {
    await callApi("sendMessage", {
      chat_id: chatId,
      text: `⚠️ АВТО-РУБИЛЬНИК (≥20%)\n#${item.sku} ${item.name}\nЦена витрины: ${item.price} ₽\nПричина: ${item.reason || "Превышен порог убытка"}`,
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: "✅ Разморозить (разрешить)",
              callback_data: `unfreeze:${item.id}`,
            },
            {
              text: "🔒 Оставить на паузе",
              callback_data: `keep_frozen:${item.id}`,
            },
          ],
        ],
      },
    });
  }
}

export async function handleOwnerUpdate(
  upd: TgOwnerUpdate,
  adminChatId: string | undefined = ADMIN_CHAT_ID,
  callApi: TgCallFn = tgCall
): Promise<boolean> {
  if (upd.message) {
    const chatId = upd.message.chat.id;
    if (adminChatId && String(chatId) !== adminChatId) {
      await callApi("sendMessage", {
        chat_id: chatId,
        text: "⛔ Доступ разрешен только владельцу в закрытом контуре.",
      });
      return true;
    }

    const txt = (upd.message.text || "").trim().toLowerCase();
    // В общей рабочей группе реагируем только на явные команды пульта ЭЛАР, чтобы не мешать переписке
    if (
      upd.message.chat.type !== "private" &&
      !/^\/(?:start|owner|status|audit|stop|resume|elar)\b/i.test(txt)
    ) {
      return false;
    }

    if (txt.startsWith("/stop")) {
      setEmergencyStopState(true);
    } else if (txt.startsWith("/resume")) {
      setEmergencyStopState(false);
    }

    await callApi("sendMessage", {
      chat_id: chatId,
      text: buildStatusText(),
      reply_markup: buildMainMenuKeyboard(),
    });
    return true;
  }

  if (upd.callback_query) {
    const cb = upd.callback_query;
    const chatId = cb.message?.chat.id;
    if (!chatId || (adminChatId && String(chatId) !== adminChatId)) {
      await callApi("answerCallbackQuery", {
        callback_query_id: cb.id,
        text: "Нет доступа",
      });
      return true;
    }

    const data = cb.data || "";
    const db = getDb();

    if (data === "status") {
      await callApi("answerCallbackQuery", { callback_query_id: cb.id });
      await callApi("sendMessage", {
        chat_id: chatId,
        text: buildStatusText(),
        reply_markup: buildMainMenuKeyboard(),
      });
    } else if (data === "toggle_emergency") {
      const next = !getEmergencyStopState();
      setEmergencyStopState(next);
      await callApi("answerCallbackQuery", {
        callback_query_id: cb.id,
        text: next ? "🛑 EMERGENCY_STOP включен" : "🟢 EMERGENCY_STOP снят",
      });
      await callApi("sendMessage", {
        chat_id: chatId,
        text: buildStatusText(),
        reply_markup: buildMainMenuKeyboard(),
      });
    } else if (data === "run_audit") {
      const report = runSafetyKillswitchAudit();
      await callApi("answerCallbackQuery", { callback_query_id: cb.id });
      await callApi("sendMessage", {
        chat_id: chatId,
        text: `🛡️ Аудит предохранителей завершен:\nПроверено: ${report.checkedProducts}\nАлярмов (>10%): ${report.alarms10Count}\nЗаморожено (≥20%): ${report.frozen20Count}`,
      });
      await sendFrozenAlertCards(chatId, callApi);
    } else if (data.startsWith("unfreeze:")) {
      const prodId = Number.parseInt(data.slice("unfreeze:".length), 10);
      if (Number.isFinite(prodId)) {
        db.prepare(
          "UPDATE products SET is_frozen = 0, freeze_reason = NULL, updated_at = datetime('now') WHERE id = ?"
        ).run(prodId);
      }
      await callApi("answerCallbackQuery", {
        callback_query_id: cb.id,
        text: "✅ Позиция разморожена",
      });
      await callApi("sendMessage", {
        chat_id: chatId,
        text: `✅ Позиция ID=${prodId} разморожена по решению владельца.`,
      });
    } else if (data.startsWith("keep_frozen:")) {
      await callApi("answerCallbackQuery", {
        callback_query_id: cb.id,
        text: "🔒 Оставлено на паузе",
      });
    }
    return true;
  }

  return false;
}

async function main() {
  if (!TOKEN) {
    console.log(
      "⚠️ TELEGRAM_OWNER_BOT_TOKEN не задан в .env — пульт владельца ожидает настройки токена и SOCKS5 прокси."
    );
    return;
  }

  if (TOKEN === process.env.TELEGRAM_ORDER_BOT_TOKEN?.trim()) {
    console.log(
      "ℹ️ Используется единый бот для заказов и пульта владельца — запускайте `npm run bot:orders`."
    );
    return;
  }

  const db = getDb();
  initializeSchema(db);

  let offset = 0;
  console.log("🎛️ Telegram-пульт владельца ELAR.GROUP запущен...");

  process.on("SIGINT", () => {
    closeDb();
    process.exit(0);
  });

  while (true) {
    try {
      const updates = await tgCall<TgOwnerUpdate[]>("getUpdates", {
        offset,
        timeout: 25,
      });
      for (const u of updates) {
        offset = u.update_id + 1;
        await handleOwnerUpdate(u, ADMIN_CHAT_ID, tgCall);
      }
    } catch (err) {
      console.error("Ошибка Telegram Owner Bot:", err);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
