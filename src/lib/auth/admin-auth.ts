import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { telegramApiRequest } from "@/lib/integrations/telegram-transport";
import { getRuntimeSessionSecret } from "@/lib/security/shield";

export type AdminRole = "OWNER" | "MANAGER";

export const ADMIN_SESSION_COOKIE = "elar_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 часов
const OTP_TTL_MS = 5 * 60 * 1000; // 5 минут

let otpTableReady = false;

function ensureOtpTable(): void {
  if (otpTableReady) return;
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_otp_challenges (
      challenge_id TEXT PRIMARY KEY,
      code_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('OWNER', 'MANAGER')),
      expires_at INTEGER NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  otpTableReady = true;
}

function getSessionSecret(): string {
  return getRuntimeSessionSecret();
}

function hashOtpCode(challengeId: string, code: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(`${challengeId}:${code.trim()}`)
    .digest("hex");
}

/**
 * Проверяет пароль владельца или менеджера.
 * Поддерживает scrypt-хэш вида "salt:hash" либо прямое сравнение в dev-режиме
 * (если ADMIN_PASSWORD_HASH в .env еще не задан — используется локальный dev-пароль "elar-admin-2026").
 */
export function verifyAdminPassword(role: AdminRole, inputPassword: string): boolean {
  const configured =
    role === "OWNER"
      ? process.env.ADMIN_PASSWORD_HASH?.trim()
      : process.env.MANAGER_PASSWORD_HASH?.trim();

  if (!configured) {
    // Безопасно только в локальной разработке; в продакшн обязательно задать в .env
    if (process.env.NODE_ENV === "production") {
      return false;
    }
    const devPass =
      role === "OWNER" ? "elar-owner-2026" : "elar-manager-2026";
    return inputPassword === devPass;
  }

  if (configured.includes(":")) {
    const [salt, expectedHex] = configured.split(":");
    try {
      const derived = crypto.scryptSync(inputPassword, salt, 64).toString("hex");
      return crypto.timingSafeEqual(
        Buffer.from(derived, "hex"),
        Buffer.from(expectedHex, "hex")
      );
    } catch {
      return false;
    }
  }

  try {
    const a = Buffer.from(inputPassword);
    const b = Buffer.from(configured);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Создает 6-значный код 2FA и отправляет его в закрытую группу Telegram
 * (при TELEGRAM_2FA_STUB=true или отсутствии токена работает в режиме заглушки).
 */
export async function issueTwoFactorChallenge(role: AdminRole): Promise<{
  challengeId: string;
  stubMode: boolean;
  devCodePreview?: string;
  deliveryNote: string;
}> {
  const challengeId = crypto.randomBytes(16).toString("hex");
  const code = String(crypto.randomInt(100000, 999999));
  const now = Date.now();
  const expiresAt = now + OTP_TTL_MS;

  ensureOtpTable();
  const db = getDb();
  db.prepare("DELETE FROM admin_otp_challenges WHERE expires_at < ?").run(now);
  db.prepare(
    `INSERT INTO admin_otp_challenges (challenge_id, code_hash, role, expires_at, attempts)
     VALUES (?, ?, ?, ?, 0)`
  ).run(challengeId, hashOtpCode(challengeId, code), role, expiresAt);

  const botToken = process.env.TELEGRAM_OWNER_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
  const isProd = process.env.NODE_ENV === "production";
  const allowDevStub = !isProd && process.env.TELEGRAM_2FA_STUB !== "false";
  const socksProxy = process.env.TELEGRAM_SOCKS5_PROXY?.trim();

  if (allowDevStub || (!isProd && (!botToken || !chatId))) {
    console.log(
      `🔐 [2FA ЗАГЛУШКА ELAR /admin] Роль=${role} | Одноразовый код=${code}`
    );
    return {
      challengeId,
      stubMode: true,
      devCodePreview: code,
      deliveryNote: socksProxy
        ? "Заглушка 2FA активна (SOCKS5-прокси настроен в .env)"
        : "Заглушка 2FA активна (до настройки Telegram-бота и SOCKS5 прокси)",
    };
  }

  if (!botToken || !chatId) {
    db.prepare("DELETE FROM admin_otp_challenges WHERE challenge_id = ?").run(
      challengeId
    );
    throw new Error("TELEGRAM_2FA_NOT_CONFIGURED");
  }

  // Реальная отправка в закрытую группу Telegram через SOCKS5 (в продакшне код никогда не отдается в браузер)
  try {
    await telegramApiRequest(
      botToken,
      "sendMessage",
      {
        chat_id: chatId,
        text: `🔐 Код входа в Админку ELAR.GROUP (${role}): ${code}\nДействителен 5 минут.`,
      },
      10000
    );
  } catch (err) {
    db.prepare("DELETE FROM admin_otp_challenges WHERE challenge_id = ?").run(
      challengeId
    );
    throw err;
  }

  return {
    challengeId,
    stubMode: false,
    deliveryNote: "Код 2FA отправлен в закрытую группу Telegram",
  };
}

export function verifyTwoFactorChallenge(
  challengeId: string,
  codeInput: string
): { ok: true; role: AdminRole } | { ok: false; error: string } {
  ensureOtpTable();
  const db = getDb();
  const rec = db
    .prepare(
      `SELECT challenge_id, code_hash, role, expires_at, attempts
       FROM admin_otp_challenges WHERE challenge_id = ? LIMIT 1`
    )
    .get(challengeId) as
    | {
        challenge_id: string;
        code_hash: string;
        role: AdminRole;
        expires_at: number;
        attempts: number;
      }
    | undefined;

  if (!rec) {
    return { ok: false, error: "Сессия 2FA не найдена или истекла" };
  }

  if (Date.now() > rec.expires_at) {
    db.prepare("DELETE FROM admin_otp_challenges WHERE challenge_id = ?").run(
      challengeId
    );
    return { ok: false, error: "Срок действия кода 2FA истек" };
  }

  const nextAttempts = rec.attempts + 1;
  if (nextAttempts > 5) {
    db.prepare("DELETE FROM admin_otp_challenges WHERE challenge_id = ?").run(
      challengeId
    );
    return { ok: false, error: "Превышено число попыток ввода кода" };
  }

  db.prepare(
    "UPDATE admin_otp_challenges SET attempts = ? WHERE challenge_id = ?"
  ).run(nextAttempts, challengeId);

  const expectedHash = hashOtpCode(challengeId, codeInput);
  let matched = false;
  try {
    matched = crypto.timingSafeEqual(
      Buffer.from(rec.code_hash, "hex"),
      Buffer.from(expectedHash, "hex")
    );
  } catch {
    matched = false;
  }

  if (!matched) {
    return { ok: false, error: "Неверный 6-значный код 2FA" };
  }

  db.prepare("DELETE FROM admin_otp_challenges WHERE challenge_id = ?").run(
    challengeId
  );
  return { ok: true, role: rec.role };
}

export function signAdminSessionToken(role: AdminRole): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `${role}.${exp}`;
  const sig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(payload)
    .digest("hex")
    .slice(0, 32);
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): AdminRole | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [roleRaw, expStr, sig] = parts;
  if (roleRaw !== "OWNER" && roleRaw !== "MANAGER") return null;

  const exp = Number.parseInt(expStr, 10);
  if (!Number.isFinite(exp) || Date.now() > exp) return null;

  const expectedSig = crypto
    .createHmac("sha256", getSessionSecret())
    .update(`${roleRaw}.${expStr}`)
    .digest("hex")
    .slice(0, 32);

  try {
    const valid = crypto.timingSafeEqual(
      Buffer.from(sig),
      Buffer.from(expectedSig)
    );
    return valid ? roleRaw : null;
  } catch {
    return null;
  }
}

export async function getCurrentAdminRole(): Promise<AdminRole | null> {
  const store = await cookies();
  const token = store.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}
