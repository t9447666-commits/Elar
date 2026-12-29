import { getDb } from "@/lib/db";

export interface CompanyByInnResult {
  inn: string;
  validChecksum: boolean;
  entityType: "UL" | "IP";
  name: string;
  fullName: string;
  kpp: string | null;
  ogrn: string | null;
  address: string | null;
  status: string;
  fromDadata: boolean;
  manualFallback: boolean;
}

const CACHE_TTL_FOUND_DAYS = 14;
const CACHE_TTL_NOT_FOUND_DAYS = 1;
let innCacheTableReady = false;

function ensureInnCacheTable(): void {
  if (innCacheTableReady) return;
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS inn_company_cache (
      inn TEXT PRIMARY KEY,
      entity_type TEXT NOT NULL,
      name TEXT NOT NULL DEFAULT '',
      full_name TEXT NOT NULL DEFAULT '',
      kpp TEXT,
      ogrn TEXT,
      address TEXT,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      from_dadata INTEGER NOT NULL DEFAULT 1,
      checked_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
  innCacheTableReady = true;
}

interface CachedCompanyRow {
  inn: string;
  entity_type: "UL" | "IP";
  name: string;
  full_name: string;
  kpp: string | null;
  ogrn: string | null;
  address: string | null;
  status: string;
  from_dadata: number;
  checked_at: string;
}

function readCachedCompany(inn: string): CompanyByInnResult | null {
  try {
    ensureInnCacheTable();
    const db = getDb();
    const row = db
      .prepare(
        `SELECT inn, entity_type, name, full_name, kpp, ogrn, address, status, from_dadata, checked_at
         FROM inn_company_cache WHERE inn = ? LIMIT 1`
      )
      .get(inn) as CachedCompanyRow | undefined;
    if (!row) return null;

    const checkedMs = Date.parse(
      row.checked_at.includes("T") ? row.checked_at : `${row.checked_at.replace(" ", "T")}Z`
    );
    const ttlDays =
      row.status === "NOT_FOUND" ? CACHE_TTL_NOT_FOUND_DAYS : CACHE_TTL_FOUND_DAYS;
    if (!Number.isFinite(checkedMs) || Date.now() - checkedMs > ttlDays * 24 * 60 * 60 * 1000) {
      return null;
    }

    return {
      inn: row.inn,
      validChecksum: true,
      entityType: row.entity_type === "IP" ? "IP" : "UL",
      name: row.name,
      fullName: row.full_name,
      kpp: row.kpp,
      ogrn: row.ogrn,
      address: row.address,
      status: row.status,
      fromDadata: row.from_dadata === 1,
      manualFallback: row.status === "NOT_FOUND" || !row.name,
    };
  } catch (err) {
    console.error("[DADATA_CACHE] Ошибка чтения кэша ИНН:", err);
    return null;
  }
}

function writeCachedCompany(result: CompanyByInnResult): void {
  if (!result.fromDadata) return;
  try {
    ensureInnCacheTable();
    const db = getDb();
    db.prepare(
      `INSERT INTO inn_company_cache (inn, entity_type, name, full_name, kpp, ogrn, address, status, from_dadata, checked_at)
       VALUES (@inn, @entityType, @name, @fullName, @kpp, @ogrn, @address, @status, 1, datetime('now'))
       ON CONFLICT(inn) DO UPDATE SET
         entity_type = excluded.entity_type,
         name = excluded.name,
         full_name = excluded.full_name,
         kpp = excluded.kpp,
         ogrn = excluded.ogrn,
         address = excluded.address,
         status = excluded.status,
         from_dadata = 1,
         checked_at = datetime('now')`
    ).run({
      inn: result.inn,
      entityType: result.entityType,
      name: result.name,
      fullName: result.fullName,
      kpp: result.kpp,
      ogrn: result.ogrn,
      address: result.address,
      status: result.status,
    });
  } catch (err) {
    console.error("[DADATA_CACHE] Ошибка записи кэша ИНН:", err);
  }
}

/**
 * Проверка контрольной суммы ИНН РФ (10 цифр — ЮЛ, 12 цифр — ИП).
 */
export function validateRussianInn(rawInn: string): {
  valid: boolean;
  inn: string;
  entityType: "UL" | "IP" | null;
} {
  const inn = rawInn.replace(/\D/g, "");
  if (inn.length !== 10 && inn.length !== 12) {
    return { valid: false, inn, entityType: null };
  }

  const digits = inn.split("").map(Number);

  if (inn.length === 10) {
    const coeffs = [2, 4, 10, 3, 5, 9, 4, 6, 8];
    const sum = coeffs.reduce((acc, k, idx) => acc + k * digits[idx], 0);
    const control = (sum % 11) % 10;
    return {
      valid: control === digits[9],
      inn,
      entityType: "UL",
    };
  }

  const coeffs11 = [7, 2, 4, 10, 3, 5, 9, 4, 6, 8];
  const coeffs12 = [3, 7, 2, 4, 10, 3, 5, 9, 4, 6, 8];
  const sum11 = coeffs11.reduce((acc, k, idx) => acc + k * digits[idx], 0);
  const sum12 = coeffs12.reduce((acc, k, idx) => acc + k * digits[idx], 0);
  const c11 = (sum11 % 11) % 10;
  const c12 = (sum12 % 11) % 10;

  return {
    valid: c11 === digits[10] && c12 === digits[11],
    inn,
    entityType: "IP",
  };
}

/**
 * Получает реквизиты ЮЛ/ИП из DaData по ИНН (если задан DADATA_API_KEY),
 * либо возвращает шаблон ручного заполнения с проверенной контрольной суммой.
 */
export async function lookupCompanyByInn(
  rawInn: string
): Promise<CompanyByInnResult | null> {
  const check = validateRussianInn(rawInn);
  if (!check.valid || !check.entityType) {
    return null;
  }

  const cached = readCachedCompany(check.inn);
  if (cached) {
    return cached;
  }

  const apiKey = process.env.DADATA_API_KEY?.trim();
  if (!apiKey) {
    return {
      inn: check.inn,
      validChecksum: true,
      entityType: check.entityType,
      name: "",
      fullName: "",
      kpp: null,
      ogrn: null,
      address: null,
      status: "ACTIVE",
      fromDadata: false,
      manualFallback: true,
    };
  }

  try {
    const res = await fetch(
      "https://suggestions.dadata.ru/suggestions/api/4_1/rs/findById/party",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Token ${apiKey}`,
        },
        body: JSON.stringify({ query: check.inn, count: 1 }),
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) {
      throw new Error(`DADATA_HTTP_${res.status}`);
    }

    const json = (await res.json()) as {
      suggestions?: Array<{
        value?: string;
        data?: {
          kpp?: string;
          ogrn?: string;
          name?: { full_with_opf?: string; short_with_opf?: string };
          address?: { unrestricted_value?: string; value?: string };
          state?: { status?: string };
        };
      }>;
    };

    const item = json.suggestions?.[0];
    if (!item?.data) {
      const notFoundResult: CompanyByInnResult = {
        inn: check.inn,
        validChecksum: true,
        entityType: check.entityType,
        name: "",
        fullName: "",
        kpp: null,
        ogrn: null,
        address: null,
        status: "NOT_FOUND",
        fromDadata: true,
        manualFallback: true,
      };
      writeCachedCompany(notFoundResult);
      return notFoundResult;
    }

    const foundResult: CompanyByInnResult = {
      inn: check.inn,
      validChecksum: true,
      entityType: check.entityType,
      name: item.data.name?.short_with_opf || item.value || "",
      fullName: item.data.name?.full_with_opf || item.value || "",
      kpp: item.data.kpp || null,
      ogrn: item.data.ogrn || null,
      address: item.data.address?.unrestricted_value || item.data.address?.value || null,
      status: item.data.state?.status || "ACTIVE",
      fromDadata: true,
      manualFallback: false,
    };
    writeCachedCompany(foundResult);
    return foundResult;
  } catch {
    return {
      inn: check.inn,
      validChecksum: true,
      entityType: check.entityType,
      name: "",
      fullName: "",
      kpp: null,
      ogrn: null,
      address: null,
      status: "ACTIVE",
      fromDadata: false,
      manualFallback: true,
    };
  }
}
