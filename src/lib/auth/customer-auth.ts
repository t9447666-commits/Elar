import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { initializeSchema } from "@/lib/db/schema";
import { sendCustomerOtpEmail } from "@/lib/integrations/smtp-mailer";
import { getRuntimeSessionSecret } from "@/lib/security/shield";

export const CUSTOMER_SESSION_COOKIE = "elar_b2b_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 дней
const OTP_TTL_MS = 10 * 60 * 1000; // 10 минут

export interface CustomerProfileDTO {
  id: number;
  email: string;
  inn: string;
  kpp: string | null;
  companyName: string;
  entityType: "UL" | "IP";
  contactName: string | null;
  contactPhone: string;
  defaultDeliveryAddress: string | null;
  isVerifiedInn: boolean;
  newsletterSubscribed: boolean;
  newsletterCategories: string[];
  personalDiscountPercent: number;
  createdAt: string;
}

export interface CustomerRegistrationDraft {
  inn?: string;
  kpp?: string | null;
  companyName?: string;
  entityType?: "UL" | "IP";
  contactName?: string;
  contactPhone?: string;
  defaultDeliveryAddress?: string;
  newsletterSubscribed?: boolean;
  consentIp?: string;
}

let tablesEnsured = false;

function ensureCustomerTables(): void {
  if (tablesEnsured) return;
  const db = getDb();
  initializeSchema(db);
  tablesEnsured = true;
}

function hashOtpCode(challengeId: string, code: string): string {
  return crypto
    .createHmac("sha256", getRuntimeSessionSecret())
    .update(`cust:${challengeId}:${code.trim()}`)
    .digest("hex");
}

export function normalizeCustomerEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(raw.trim());
}

export function signCustomerSessionToken(customerId: number): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = `c.${customerId}.${exp}`;
  const sig = crypto
    .createHmac("sha256", getRuntimeSessionSecret())
    .update(payload)
    .digest("hex")
    .slice(0, 32);
  return `${payload}.${sig}`;
}

export function verifyCustomerSessionToken(
  token: string | undefined
): number | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4 || parts[0] !== "c") return null;
  const customerId = Number.parseInt(parts[1], 10);
  const exp = Number.parseInt(parts[2], 10);
  const sig = parts[3];

  if (!Number.isFinite(customerId) || customerId <= 0) return null;
  if (!Number.isFinite(exp) || Date.now() > exp) return null;

  const expectedSig = crypto
    .createHmac("sha256", getRuntimeSessionSecret())
    .update(`c.${customerId}.${parts[2]}`)
    .digest("hex")
    .slice(0, 32);

  try {
    const valid = crypto.timingSafeEqual(
      Buffer.from(sig),
      Buffer.from(expectedSig)
    );
    return valid ? customerId : null;
  } catch {
    return null;
  }
}

export async function getCurrentCustomerId(): Promise<number | null> {
  const store = await cookies();
  const token = store.get(CUSTOMER_SESSION_COOKIE)?.value;
  return verifyCustomerSessionToken(token);
}

export function getCustomerById(customerId: number): CustomerProfileDTO | null {
  ensureCustomerTables();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT id, email, inn, kpp, company_name AS companyName,
              entity_type AS entityType, contact_name AS contactName,
              contact_phone AS contactPhone,
              default_delivery_address AS defaultDeliveryAddress,
              is_verified_inn AS isVerifiedInn,
              newsletter_subscribed AS newsletterSubscribed,
              newsletter_categories_json AS newsletterCategoriesJson,
              created_at AS createdAt
       FROM b2b_customers
       WHERE id = ? AND is_active = 1
       LIMIT 1`
    )
    .get(customerId) as
    | {
        id: number;
        email: string;
        inn: string;
        kpp: string | null;
        companyName: string;
        entityType: "UL" | "IP";
        contactName: string | null;
        contactPhone: string;
        defaultDeliveryAddress: string | null;
        isVerifiedInn: number;
        newsletterSubscribed: number;
        newsletterCategoriesJson: string;
        createdAt: string;
      }
    | undefined;

  if (!row) return null;

  let categories: string[] = [];
  try {
    const parsed = JSON.parse(row.newsletterCategoriesJson);
    if (Array.isArray(parsed)) categories = parsed.map(String);
  } catch {
    categories = [];
  }

  const discRow = db
    .prepare(
      `SELECT discount_percent AS pct
       FROM manager_discounts
       WHERE scope = 'CLIENT_INN' AND target_key = ?
       LIMIT 1`
    )
    .get(row.inn) as { pct: number } | undefined;

  return {
    id: row.id,
    email: row.email,
    inn: row.inn,
    kpp: row.kpp,
    companyName: row.companyName,
    entityType: row.entityType,
    contactName: row.contactName,
    contactPhone: row.contactPhone,
    defaultDeliveryAddress: row.defaultDeliveryAddress,
    isVerifiedInn: row.isVerifiedInn === 1,
    newsletterSubscribed: row.newsletterSubscribed === 1,
    newsletterCategories: categories,
    personalDiscountPercent: discRow?.pct ? Number(discRow.pct) : 0,
    createdAt: row.createdAt,
  };
}

export async function getCurrentCustomerProfile(): Promise<CustomerProfileDTO | null> {
  const id = await getCurrentCustomerId();
  if (!id) return null;
  return getCustomerById(id);
}

export function findCustomerByEmail(
  emailRaw: string
): { id: number; email: string; companyName: string; inn: string } | null {
  ensureCustomerTables();
  const db = getDb();
  const email = normalizeCustomerEmail(emailRaw);
  const row = db
    .prepare(
      `SELECT id, email, company_name AS companyName, inn
       FROM b2b_customers
       WHERE email = ? AND is_active = 1
       LIMIT 1`
    )
    .get(email) as
    | { id: number; email: string; companyName: string; inn: string }
    | undefined;
  return row ?? null;
}

export async function issueCustomerOtpChallenge(params: {
  email: string;
  draft?: CustomerRegistrationDraft;
}): Promise<{
  challengeId: string;
  isNewCustomer: boolean;
  devCodePreview?: string;
}> {
  ensureCustomerTables();
  const db = getDb();
  const email = normalizeCustomerEmail(params.email);
  const existing = findCustomerByEmail(email);

  const challengeId = crypto.randomBytes(16).toString("hex");
  const code = String(crypto.randomInt(100000, 999999));
  const now = Date.now();
  const expiresAt = now + OTP_TTL_MS;

  db.prepare("DELETE FROM customer_otp_challenges WHERE expires_at < ?").run(
    now
  );
  db.prepare(
    `INSERT INTO customer_otp_challenges (challenge_id, email, code_hash, payload_json, expires_at, attempts)
     VALUES (?, ?, ?, ?, ?, 0)`
  ).run(
    challengeId,
    email,
    hashOtpCode(challengeId, code),
    params.draft ? JSON.stringify(params.draft) : null,
    expiresAt
  );

  const mailRes = await sendCustomerOtpEmail({
    email,
    code,
    companyName: existing?.companyName || params.draft?.companyName,
  });

  if (!mailRes.sent) {
    db.prepare(
      "DELETE FROM customer_otp_challenges WHERE challenge_id = ?"
    ).run(challengeId);
    throw new Error("Не удалось отправить письмо с кодом на указанный E-mail");
  }

  return {
    challengeId,
    isNewCustomer: !existing,
    ...(mailRes.devMode ? { devCodePreview: code } : {}),
  };
}

export function verifyCustomerOtpChallenge(
  challengeId: string,
  codeInput: string
):
  | { ok: true; customerId: number; isNewCustomer: boolean }
  | { ok: false; error: string } {
  ensureCustomerTables();
  const db = getDb();
  const rec = db
    .prepare(
      `SELECT challenge_id, email, code_hash, payload_json, expires_at, attempts
       FROM customer_otp_challenges
       WHERE challenge_id = ?
       LIMIT 1`
    )
    .get(challengeId) as
    | {
        challenge_id: string;
        email: string;
        code_hash: string;
        payload_json: string | null;
        expires_at: number;
        attempts: number;
      }
    | undefined;

  if (!rec) {
    return { ok: false, error: "Код не найден или устарел. Запросите новый." };
  }

  if (Date.now() > rec.expires_at) {
    db.prepare(
      "DELETE FROM customer_otp_challenges WHERE challenge_id = ?"
    ).run(challengeId);
    return { ok: false, error: "Срок действия кода (10 мин.) истёк." };
  }

  const nextAttempts = rec.attempts + 1;
  if (nextAttempts > 5) {
    db.prepare(
      "DELETE FROM customer_otp_challenges WHERE challenge_id = ?"
    ).run(challengeId);
    return { ok: false, error: "Превышено число попыток ввода кода." };
  }

  db.prepare(
    "UPDATE customer_otp_challenges SET attempts = ? WHERE challenge_id = ?"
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
    return { ok: false, error: "Неверный 6-значный код подтверждения." };
  }

  db.prepare("DELETE FROM customer_otp_challenges WHERE challenge_id = ?").run(
    challengeId
  );

  const existing = findCustomerByEmail(rec.email);
  if (existing) {
    db.prepare(
      "UPDATE b2b_customers SET last_login_at = datetime('now') WHERE id = ?"
    ).run(existing.id);
    return { ok: true, customerId: existing.id, isNewCustomer: false };
  }

  let draft: CustomerRegistrationDraft = {};
  if (rec.payload_json) {
    try {
      draft = JSON.parse(rec.payload_json) as CustomerRegistrationDraft;
    } catch {
      draft = {};
    }
  }

  if (!draft.inn || !draft.companyName) {
    return {
      ok: false,
      error: "Для первой регистрации укажите ИНН и название компании.",
    };
  }

  const unsubToken = crypto.randomBytes(18).toString("hex");
  const subFlag = draft.newsletterSubscribed ? 1 : 0;

  const info = db
    .prepare(
      `INSERT INTO b2b_customers (
        email, inn, kpp, company_name, entity_type, contact_name,
        contact_phone, default_delivery_address,
        newsletter_subscribed, newsletter_consent_at, newsletter_consent_ip,
        unsubscribe_token
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      RETURNING id`
    )
    .get(
      rec.email,
      draft.inn,
      draft.kpp || null,
      draft.companyName,
      draft.entityType === "IP" ? "IP" : "UL",
      draft.contactName || null,
      draft.contactPhone || "",
      draft.defaultDeliveryAddress || null,
      subFlag,
      subFlag ? new Date().toISOString() : null,
      subFlag ? draft.consentIp || null : null,
      unsubToken
    ) as { id: number };

  // Привязываем прошлые заказы с совпадающим ИНН и E-mail к новому кабинету
  db.prepare(
    `UPDATE orders
     SET customer_id = ?
     WHERE customer_id IS NULL
       AND customer_inn = ?
       AND LOWER(COALESCE(contact_email, '')) = ?`
  ).run(info.id, draft.inn, rec.email);

  return { ok: true, customerId: info.id, isNewCustomer: true };
}
