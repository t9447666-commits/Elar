"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const STORAGE_KEY = "elar_cookie_consent_v1";
const CONSENT_EVENT = "elar-cookie-consent-change";

function subscribe(callback: () => void): () => void {
  window.addEventListener("storage", callback);
  window.addEventListener(CONSENT_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CONSENT_EVENT, callback);
  };
}

function getSnapshot(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== "accepted";
  } catch {
    return false;
  }
}

function getServerSnapshot(): boolean {
  return false;
}

export default function CookieBanner() {
  const visible = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  function handleAccept() {
    try {
      window.localStorage.setItem(STORAGE_KEY, "accepted");
    } catch {
      // игнорируем приватный режим браузера
    }
    window.dispatchEvent(new Event(CONSENT_EVENT));
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label="Уведомление об использовании файлов cookie"
      className="fixed bottom-3 left-3 right-3 sm:left-auto sm:right-4 sm:max-w-md z-50 rounded-xl bg-[#0f172a] text-slate-100 border border-slate-700 shadow-2xl p-4 print:hidden"
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <p className="text-xs leading-relaxed text-slate-200 flex-1">
          ELAR.GROUP использует технические файлы cookie (для сохранения заказа и
          защиты каталога) и Яндекс.Метрику. Подробнее — в{" "}
          <Link
            href="/privacy"
            className="text-amber-400 underline hover:text-amber-300"
          >
            Политике обработки ПДн
          </Link>
          .
        </p>
        <button
          type="button"
          onClick={handleAccept}
          className="shrink-0 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-semibold px-4 py-2 transition-colors cursor-pointer"
        >
          Понятно
        </button>
      </div>
    </div>
  );
}
