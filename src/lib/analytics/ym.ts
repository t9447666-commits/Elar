export type YmB2BGoal =
  | "add_to_pallet"
  | "spec_import"
  | "inn_lookup"
  | "checkout_open"
  | "order_submit"
  | "phone_click"
  | "email_copy"
  | "messenger_click";

export interface EcomProductItem {
  id: string;
  name: string;
  price: number;
  brand?: string;
  category?: string;
  variant?: string;
  quantity?: number;
}

declare global {
  interface Window {
    ym?: (
      id: number,
      action: string,
      target: string,
      params?: Record<string, unknown>
    ) => void;
    dataLayer?: Array<Record<string, unknown>>;
  }
}

const UTM_STORAGE_KEY = "elar_utm_v1";
const UTM_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "yclid",
] as const;

export function reachYmGoal(
  goal: YmB2BGoal,
  params?: Record<string, unknown>
): void {
  if (typeof window === "undefined") return;
  const ymId = Number(process.env.NEXT_PUBLIC_YM_ID || 0);
  if (!ymId || typeof window.ym !== "function") return;
  try {
    window.ym(ymId, "reachGoal", goal, params);
  } catch {
    // Игнорируем ошибки трекера
  }
}

function pushDataLayer(payload: Record<string, unknown>): void {
  if (typeof window === "undefined") return;
  try {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(payload);
  } catch {
    // Игнорируем ошибки dataLayer
  }
}

export function pushEcomDetail(item: EcomProductItem): void {
  pushDataLayer({
    ecommerce: {
      currencyCode: "RUB",
      detail: {
        products: [
          {
            id: item.id,
            name: item.name,
            price: Number(item.price.toFixed(2)),
            brand: item.brand || "ELAR.GROUP",
            category: item.category || "Крепеж и метизы",
            ...(item.variant ? { variant: item.variant } : {}),
          },
        ],
      },
    },
  });
}

export function pushEcomAdd(item: EcomProductItem, quantity = 1): void {
  pushDataLayer({
    ecommerce: {
      currencyCode: "RUB",
      add: {
        products: [
          {
            id: item.id,
            name: item.name,
            price: Number(item.price.toFixed(2)),
            brand: item.brand || "ELAR.GROUP",
            category: item.category || "Крепеж и метизы",
            ...(item.variant ? { variant: item.variant } : {}),
            quantity: Math.max(1, Math.floor(quantity)),
          },
        ],
      },
    },
  });
}

export function pushEcomRemove(item: EcomProductItem, quantity = 1): void {
  pushDataLayer({
    ecommerce: {
      currencyCode: "RUB",
      remove: {
        products: [
          {
            id: item.id,
            name: item.name,
            price: Number(item.price.toFixed(2)),
            brand: item.brand || "ELAR.GROUP",
            category: item.category || "Крепеж и метизы",
            quantity: Math.max(1, Math.floor(quantity)),
          },
        ],
      },
    },
  });
}

export function pushEcomPurchase(
  orderNumber: string,
  revenueRub: number,
  products: EcomProductItem[]
): void {
  pushDataLayer({
    ecommerce: {
      currencyCode: "RUB",
      purchase: {
        actionField: {
          id: orderNumber,
          revenue: Number(revenueRub.toFixed(2)),
        },
        products: products.map((p) => ({
          id: p.id,
          name: p.name,
          price: Number(p.price.toFixed(2)),
          brand: p.brand || "ELAR.GROUP",
          category: p.category || "Крепеж и метизы",
          ...(p.variant ? { variant: p.variant } : {}),
          quantity: Math.max(1, Math.floor(p.quantity || 1)),
        })),
      },
    },
  });
}

const UTM_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 дней

export function captureUtmFromUrl(): void {
  if (typeof window === "undefined") return;
  try {
    const sp = new URLSearchParams(window.location.search);
    const found: Record<string, string> = {};
    for (const key of UTM_KEYS) {
      const val = sp.get(key)?.trim();
      if (val) found[key] = val.slice(0, 120);
    }
    const rawRef = (document.referrer || "").trim();
    const isExternalRef =
      rawRef.length > 0 && !rawRef.includes(window.location.hostname);

    if (Object.keys(found).length > 0 || isExternalRef) {
      const existingRaw = window.localStorage.getItem(UTM_STORAGE_KEY);
      let prev: Record<string, unknown> = {};
      if (existingRaw) {
        try {
          prev = JSON.parse(existingRaw) as Record<string, unknown>;
        } catch {
          prev = {};
        }
      }
      // Новые UTM/yclid перезаписывают атрибуцию; внешний referrer пишем, если меток ещё нет
      if (Object.keys(found).length > 0 || !prev.utm_source) {
        const payload: Record<string, unknown> = {
          ...found,
          ...(isExternalRef ? { referrer: rawRef.slice(0, 180) } : {}),
          landing: window.location.pathname.slice(0, 160),
          savedAt: Date.now(),
        };
        window.localStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(payload));
      }
    }
  } catch {
    // localStorage может быть недоступен в приватном режиме
  }
}

export function getStoredUtmSummary(): string {
  if (typeof window === "undefined") return "";
  try {
    const raw =
      window.localStorage.getItem(UTM_STORAGE_KEY) ||
      window.sessionStorage.getItem(UTM_STORAGE_KEY);
    if (!raw) return "";
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const savedAt = Number(parsed.savedAt || 0);
    if (savedAt > 0 && Date.now() - savedAt > UTM_TTL_MS) {
      window.localStorage.removeItem(UTM_STORAGE_KEY);
      return "";
    }
    const parts = Object.entries(parsed)
      .filter(([k, v]) => k !== "savedAt" && typeof v === "string" && v.length > 0)
      .map(([k, v]) => `${k}=${String(v)}`);
    return parts.length > 0 ? parts.join(", ") : "";
  } catch {
    return "";
  }
}
