import crypto from "node:crypto";
import dns from "node:dns/promises";
import type { NextRequest } from "next/server";

export const SHIELD_COOKIE_NAME = "elar_shield";
export const SHIELD_COOKIE_MAX_AGE_SEC = 12 * 60 * 60; // 12 часов
const TICKET_TTL_MS = SHIELD_COOKIE_MAX_AGE_SEC * 1000;

const FALLBACK_RUNTIME_SECRET = crypto.randomBytes(32).toString("hex");

export function getRuntimeSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  if (process.env.NODE_ENV === "production") {
    return FALLBACK_RUNTIME_SECRET;
  }
  return "elar-dev-shield-secret-key-2026";
}

export function getClientIp(request: NextRequest): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) {
    const parts = fwd
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts[parts.length - 1];
  }
  return "127.0.0.1";
}

/**
 * Создает подписанный HMAC-тикет браузерной сессии.
 */
export function createShieldTicket(userAgent: string): string {
  const ts = Date.now().toString();
  const uaHash = crypto
    .createHash("sha256")
    .update(userAgent.slice(0, 180))
    .digest("hex")
    .slice(0, 16);
  const payload = `${ts}.${uaHash}`;
  const sig = crypto
    .createHmac("sha256", getRuntimeSessionSecret())
    .update(payload)
    .digest("hex")
    .slice(0, 24);
  return `${payload}.${sig}`;
}

/**
 * Проверяет подпись, срок жизни и привязку тикета к User-Agent.
 */
export function verifyShieldTicket(request: NextRequest): boolean {
  const token = request.cookies.get(SHIELD_COOKIE_NAME)?.value;
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [tsStr, uaHash, sig] = parts;

  const ts = Number.parseInt(tsStr, 10);
  if (!Number.isFinite(ts) || Date.now() - ts > TICKET_TTL_MS) {
    return false;
  }

  const ua = request.headers.get("user-agent") || "";
  const expectedUaHash = crypto
    .createHash("sha256")
    .update(ua.slice(0, 180))
    .digest("hex")
    .slice(0, 16);
  if (uaHash !== expectedUaHash) return false;

  const expectedSig = crypto
    .createHmac("sha256", getRuntimeSessionSecret())
    .update(`${tsStr}.${uaHash}`)
    .digest("hex")
    .slice(0, 24);

  try {
    return crypto.timingSafeEqual(
      Buffer.from(sig),
      Buffer.from(expectedSig)
    );
  } catch {
    return false;
  }
}

// In-memory хранилища банов, rate-limit и FCrDNS-кэша
const bannedIps = new Map<string, number>(); // ip -> expiresAt
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
const fcrdnsCache = new Map<string, { ok: boolean; expiresAt: number }>();

export function banIp(ip: string, durationMs = 24 * 60 * 60 * 1000): void {
  bannedIps.set(ip, Date.now() + durationMs);
}

export function isIpBanned(ip: string): boolean {
  const exp = bannedIps.get(ip);
  if (!exp) return false;
  if (Date.now() > exp) {
    bannedIps.delete(ip);
    return false;
  }
  return true;
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs = 60_000
): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const bucket = rateBuckets.get(key);

  if (!bucket || now > bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return {
      allowed: true,
      remaining: maxRequests - 1,
      retryAfterSec: 0,
    };
  }

  bucket.count += 1;
  if (bucket.count > maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.count),
    retryAfterSec: 0,
  };
}

const ALLOWED_BOT_SUFFIXES: Array<{ uaRx: RegExp; domainSuffixes: string[] }> = [
  { uaRx: /yandex(?:bot|images|additional|market)/i, domainSuffixes: [".yandex.ru", ".yandex.net", ".yandex.com"] },
  { uaRx: /googlebot|adsbot-google|mediapartners-google/i, domainSuffixes: [".googlebot.com", ".google.com"] },
  { uaRx: /oai-searchbot|chatgpt-user|gptbot/i, domainSuffixes: [".openai.com"] },
  { uaRx: /perplexitybot/i, domainSuffixes: [".perplexity.ai"] },
  { uaRx: /claudebot|anthropic-ai/i, domainSuffixes: [".anthropic.com"] },
];

/**
 * Проверка подлинности поискового или ИИ-бота через Reverse -> Forward DNS (FCrDNS).
 * Защищает от поддельных User-Agent: YandexBot / Googlebot.
 */
export async function verifyOfficialCrawler(
  ip: string,
  userAgent: string
): Promise<boolean> {
  const rule = ALLOWED_BOT_SUFFIXES.find((r) => r.uaRx.test(userAgent));
  if (!rule) return false;

  const cacheKey = `${ip}|${rule.domainSuffixes[0]}`;
  const cached = fcrdnsCache.get(cacheKey);
  if (cached && Date.now() < cached.expiresAt) {
    return cached.ok;
  }

  let verified = false;
  try {
    const hostnames = await dns.reverse(ip);
    const validHost = hostnames.find((h) =>
      rule.domainSuffixes.some((sfx) => h.toLowerCase().endsWith(sfx))
    );
    if (validHost) {
      const resolved = await dns.lookup(validHost, { all: true });
      verified = resolved.some((r) => r.address === ip);
    }
  } catch {
    verified = false;
  }

  fcrdnsCache.set(cacheKey, {
    ok: verified,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  });
  return verified;
}

/**
 * Единая проверка защитного щита для публичных API каталога.
 */
export function guardCatalogApi(
  request: NextRequest,
  routeKey: string,
  maxPerMinute = 45
): { ok: true } | { ok: false; status: number; message: string } {
  const ip = getClientIp(request);

  if (isIpBanned(ip)) {
    return { ok: false, status: 403, message: "Доступ ограничен системой защиты" };
  }

  // Строгая криптографическая проверка подписанного HMAC-тикета сессии
  // (никакие заголовки вроде Sec-Fetch-Site не принимаются без валидной подписи)
  if (!verifyShieldTicket(request)) {
    return {
      ok: false,
      status: 403,
      message: "Требуется активная браузерная сессия ELAR.GROUP",
    };
  }

  const rl = checkRateLimit(`${routeKey}:${ip}`, maxPerMinute, 60_000);
  if (!rl.allowed) {
    return {
      ok: false,
      status: 429,
      message: `Слишком много запросов. Повторите через ${rl.retryAfterSec} сек.`,
    };
  }

  return { ok: true };
}
