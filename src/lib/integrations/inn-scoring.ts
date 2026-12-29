import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { getRuntimeSessionSecret } from "@/lib/security/shield";
import { validateRussianInn } from "./dadata";

export type TrafficLight = "GREEN" | "YELLOW" | "RED";

export interface InnScoringResult {
  inn: string;
  ogrn: string | null;
  kpp: string | null;
  companyName: string;
  entityType: "UL" | "IP";
  status: string;
  regDate: string | null;
  authorizedCapitalRub: number | null;
  trafficLight: TrafficLight;
  riskFactors: string[];
  checkedAt: string;
}

/**
 * Генерирует HMAC-токен доступа к печатному КП / заявке на счет,
 * чтобы никто не мог перебирать чужие номера заказов.
 */
export function createOrderQuoteToken(orderNumber: string): string {
  const secret = getRuntimeSessionSecret();
  return crypto
    .createHmac("sha256", secret)
    .update(`quote:${orderNumber}`)
    .digest("hex")
    .slice(0, 24);
}

export function verifyOrderQuoteToken(
  orderNumber: string,
  token: string | null | undefined
): boolean {
  if (!token) return false;
  const expected = createOrderQuoteToken(orderNumber);
  try {
    return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expected));
  } catch {
    return false;
  }
}

/**
 * Бесплатный скоринг благонадежности контрагента по ИНН (ФНС / ЕГРЮЛ через DaData)
 * с кэшированием в закрытую таблицу inn_scoring_cache.
 */
export async function runAndCacheInnScoring(
  rawInn: string,
  fallbackCompanyName?: string
): Promise<InnScoringResult | null> {
  const check = validateRussianInn(rawInn);
  if (!check.valid || !check.entityType) {
    return null;
  }

  const db = getDb();

  // Проверяем свежий кэш (до 7 дней)
  const cached = db
    .prepare(
      `SELECT inn, ogrn, kpp, company_name, entity_type, status, reg_date,
              authorized_capital_rub, traffic_light, risk_factors_json, checked_at
       FROM inn_scoring_cache
       WHERE inn = ? AND datetime(checked_at) >= datetime('now', '-7 days')
       LIMIT 1`
    )
    .get(check.inn) as
    | {
        inn: string;
        ogrn: string | null;
        kpp: string | null;
        company_name: string;
        entity_type: "UL" | "IP";
        status: string;
        reg_date: string | null;
        authorized_capital_rub: number | null;
        traffic_light: TrafficLight;
        risk_factors_json: string;
        checked_at: string;
      }
    | undefined;

  if (cached) {
    let riskFactors: string[] = [];
    try {
      riskFactors = JSON.parse(cached.risk_factors_json);
    } catch {
      riskFactors = [];
    }
    return {
      inn: cached.inn,
      ogrn: cached.ogrn,
      kpp: cached.kpp,
      companyName: cached.company_name,
      entityType: cached.entity_type,
      status: cached.status,
      regDate: cached.reg_date,
      authorizedCapitalRub: cached.authorized_capital_rub,
      trafficLight: cached.traffic_light,
      riskFactors,
      checkedAt: cached.checked_at,
    };
  }

  const riskFactors: string[] = [];
  let trafficLight: TrafficLight = "GREEN";
  let status = "ACTIVE";
  let ogrn: string | null = null;
  let kpp: string | null = null;
  let companyName = fallbackCompanyName?.trim() || `Контрагент ИНН ${check.inn}`;
  let regDate: string | null = null;
  let authorizedCapitalRub: number | null = null;
  let rawJson: string | null = null;

  const apiKey = process.env.DADATA_API_KEY?.trim();

  if (!apiKey) {
    trafficLight = "YELLOW";
    riskFactors.push(
      "Ключ DADATA_API_KEY не задан в .env — проверка проведена только по контрольной сумме ИНН"
    );
  } else {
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
            name?: { short_with_opf?: string };
            capital?: { value?: number };
            invalid?: boolean;
            state?: {
              status?: string;
              registration_date?: number;
            };
          };
        }>;
      };

      const item = json.suggestions?.[0];
      rawJson = JSON.stringify(item ?? {});

      if (!item?.data) {
        status = "NOT_FOUND";
        trafficLight = "RED";
        riskFactors.push("Организация/ИП не найдены в ЕГРЮЛ/ЕГРИП");
      } else {
        const d = item.data;
        companyName = d.name?.short_with_opf || item.value || companyName;
        ogrn = d.ogrn || null;
        kpp = d.kpp || null;
        status = d.state?.status || "ACTIVE";
        authorizedCapitalRub =
          typeof d.capital?.value === "number" ? d.capital.value : null;

        if (d.state?.registration_date) {
          const dt = new Date(d.state.registration_date);
          regDate = dt.toISOString().slice(0, 10);
          const ageDays = (Date.now() - dt.getTime()) / (1000 * 60 * 60 * 24);
          if (ageDays < 180) {
            trafficLight = "YELLOW";
            riskFactors.push(
              `Молодая компания (зарегистрирована ${Math.round(ageDays)} дн. назад)`
            );
          }
        }

        if (d.invalid) {
          trafficLight = "RED";
          riskFactors.push("Отметка ФНС о недостоверности сведений");
        }

        if (["LIQUIDATED", "BANKRUPT", "LIQUIDATING"].includes(status)) {
          trafficLight = "RED";
          riskFactors.push(`Критичный статус ЕГРЮЛ: ${status}`);
        } else if (status === "REORGANIZING" && trafficLight === "GREEN") {
          trafficLight = "YELLOW";
          riskFactors.push("Компания в стадии реорганизации");
        }

        if (
          check.entityType === "UL" &&
          authorizedCapitalRub !== null &&
          authorizedCapitalRub <= 10000 &&
          trafficLight === "GREEN"
        ) {
          riskFactors.push("Минимальный уставной капитал (10 000 ₽)");
        }
      }
    } catch {
      // Не кэшируем временные сбои шлюза DaData/ЕГРЮЛ на 7 дней —
      // при следующей заявке проверка выполнится заново.
      return {
        inn: check.inn,
        ogrn: null,
        kpp: null,
        companyName,
        entityType: check.entityType,
        status: "UNKNOWN",
        regDate: null,
        authorizedCapitalRub: null,
        trafficLight: "YELLOW",
        riskFactors: ["Временная недоступность шлюза ЕГРЮЛ при проверке ИНН"],
        checkedAt: new Date().toISOString(),
      };
    }
  }

  db.prepare(
    `INSERT INTO inn_scoring_cache (
      inn, ogrn, kpp, company_name, entity_type, status, reg_date,
      authorized_capital_rub, traffic_light, risk_factors_json, raw_json, checked_at
    ) VALUES (
      @inn, @ogrn, @kpp, @companyName, @entityType, @status, @regDate,
      @authorizedCapitalRub, @trafficLight, @riskFactorsJson, @rawJson, datetime('now')
    )
    ON CONFLICT(inn) DO UPDATE SET
      ogrn = excluded.ogrn,
      kpp = excluded.kpp,
      company_name = excluded.company_name,
      entity_type = excluded.entity_type,
      status = excluded.status,
      reg_date = excluded.reg_date,
      authorized_capital_rub = excluded.authorized_capital_rub,
      traffic_light = excluded.traffic_light,
      risk_factors_json = excluded.risk_factors_json,
      raw_json = excluded.raw_json,
      checked_at = datetime('now')`
  ).run({
    inn: check.inn,
    ogrn,
    kpp,
    companyName,
    entityType: check.entityType,
    status,
    regDate,
    authorizedCapitalRub,
    trafficLight,
    riskFactorsJson: JSON.stringify(riskFactors),
    rawJson,
  });

  return {
    inn: check.inn,
    ogrn,
    kpp,
    companyName,
    entityType: check.entityType,
    status,
    regDate,
    authorizedCapitalRub,
    trafficLight,
    riskFactors,
    checkedAt: new Date().toISOString(),
  };
}
