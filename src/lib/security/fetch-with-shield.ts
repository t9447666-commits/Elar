"use client";

let refreshPromise: Promise<boolean> | null = null;

async function refreshShieldTicket(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch("/api/shield/refresh", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    })
      .then((r) => r.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

/**
 * Обертка над fetch для защищенных /api/* роутов:
 * при истечении тикета elar_shield (HTTP 403) один раз автоматически
 * обновляет сессию и повторяет исходный запрос.
 */
export async function fetchWithShield(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const first = await fetch(input, init);
  if (first.status !== 403) {
    return first;
  }
  const refreshed = await refreshShieldTicket();
  if (!refreshed) {
    return first;
  }
  return fetch(input, init);
}
