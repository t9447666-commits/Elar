"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState } from "react";
import type { CustomerOrderHistoryRow } from "@/app/api/account/profile/route";
import type { CustomerProfileDTO } from "@/lib/auth/customer-auth";
import { fetchWithShield } from "@/lib/security/fetch-with-shield";

const ORDER_STORAGE_KEY = "elar_order_pieces_v2";

interface CustomerAccountClientProps {
  initialProfile: CustomerProfileDTO | null;
  initialOrders: CustomerOrderHistoryRow[];
}

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  NEW: "Новая заявка",
  IN_REVIEW: "На проверке",
  INVOICED: "Счёт выставлен",
  PAID: "Оплачен",
  SHIPPED: "Отгружен",
  CANCELLED: "Отменён",
};

export default function CustomerAccountClient({
  initialProfile,
  initialOrders,
}: CustomerAccountClientProps) {
  const router = useRouter();
  const [profile, setProfile] = useState<CustomerProfileDTO | null>(
    initialProfile
  );
  const [orders, setOrders] = useState<CustomerOrderHistoryRow[]>(initialOrders);

  // Авторизация / регистрация
  const [mode, setMode] = useState<"login" | "register">("login");
  const [openedAt] = useState<number>(() => Date.now());
  const [website, setWebsite] = useState(""); // honeypot
  const [email, setEmail] = useState("");
  const [inn, setInn] = useState("");
  const [kpp, setKpp] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [address, setAddress] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [consent152fz, setConsent152fz] = useState(false);
  const [newsletterOptIn, setNewsletterOptIn] = useState(false);
  const [innHint, setInnHint] = useState<string | null>(null);
  const [loadingInn, setLoadingInn] = useState(false);

  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [devCodePreview, setDevCodePreview] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Редактирование профиля внутри ЛК
  const [editContactName, setEditContactName] = useState(
    initialProfile?.contactName ?? ""
  );
  const [editPhone, setEditPhone] = useState(
    initialProfile?.contactPhone ?? ""
  );
  const [editAddress, setEditAddress] = useState(
    initialProfile?.defaultDeliveryAddress ?? ""
  );
  const [editSub, setEditSub] = useState(
    initialProfile?.newsletterSubscribed ?? false
  );
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleInnLookup(raw: string) {
    const clean = raw.replace(/\D/g, "").slice(0, 12);
    setInn(clean);
    setInnHint(null);
    if (clean.length === 10 || clean.length === 12) {
      setLoadingInn(true);
      try {
        const res = await fetchWithShield(
          `/api/company/by-inn?inn=${encodeURIComponent(clean)}`
        );
        const data = (await res.json()) as {
          error?: string;
          name?: string;
          kpp?: string | null;
          address?: string | null;
          entityType?: "UL" | "IP";
          fromDadata?: boolean;
          manualFallback?: boolean;
        };
        if (!res.ok) {
          setInnHint(data.error || "Проверьте цифры ИНН");
          return;
        }
        if (data.name) setCompanyName(data.name);
        if (data.kpp) setKpp(data.kpp);
        if (data.address) setAddress(data.address);
        setInnHint(
          data.fromDadata && !data.manualFallback
            ? `Найдено: ${data.name || clean}`
            : `ИНН ${data.entityType === "IP" ? "ИП" : "ЮЛ"} подтверждён`
        );
      } catch {
        setInnHint("Не удалось проверить ИНН");
      } finally {
        setLoadingInn(false);
      }
    }
  }

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/account/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "request_otp",
          email,
          inn,
          kpp,
          companyName,
          contactName,
          phone,
          address,
          consent152fz,
          newsletterSubscribed: newsletterOptIn,
          website,
          formOpenedAt: openedAt,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        challengeId?: string;
        isNewCustomer?: boolean;
        devCodePreview?: string;
      };
      if (!res.ok || !data.ok) {
        if (data.error?.includes("ИНН")) {
          setMode("register");
        }
        setAuthError(data.error || "Не удалось отправить код");
        return;
      }
      setChallengeId(data.challengeId ?? null);
      setDevCodePreview(data.devCodePreview ?? null);
    } catch {
      setAuthError("Сетевая ошибка при запросе кода");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/account/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "verify_otp",
          challengeId,
          code: otpCode,
          website,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        profile?: CustomerProfileDTO;
      };
      if (!res.ok || !data.ok || !data.profile) {
        setAuthError(data.error || "Неверный код");
        return;
      }
      const pRes = await fetch("/api/account/profile");
      if (pRes.ok) {
        const pData = (await pRes.json()) as {
          profile: CustomerProfileDTO | null;
          orders: CustomerOrderHistoryRow[];
        };
        if (pData.profile) {
          setProfile(pData.profile);
          setOrders(pData.orders ?? []);
          setEditContactName(pData.profile.contactName ?? "");
          setEditPhone(pData.profile.contactPhone ?? "");
          setEditAddress(pData.profile.defaultDeliveryAddress ?? "");
          setEditSub(pData.profile.newsletterSubscribed);
        }
      } else {
        setProfile(data.profile);
      }
      setChallengeId(null);
      setOtpCode("");
    } catch {
      setAuthError("Сетевая ошибка при проверке кода");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveStatus(null);
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactName: editContactName,
          contactPhone: editPhone,
          defaultDeliveryAddress: editAddress,
          newsletterSubscribed: editSub,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        profile?: CustomerProfileDTO;
      };
      if (!res.ok || !data.ok || !data.profile) {
        setSaveStatus(data.error || "Ошибка сохранения");
        return;
      }
      setProfile(data.profile);
      setSaveStatus("Настройки профиля и подписки сохранены.");
    } catch {
      setSaveStatus("Сетевая ошибка при сохранении");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/account/auth", { method: "DELETE" });
    setProfile(null);
    setOrders([]);
    setChallengeId(null);
  }

  function handleRepeatOrder(order: CustomerOrderHistoryRow) {
    try {
      const nextCart: Record<string, { product: NonNullable<CustomerOrderHistoryRow["items"][0]["currentProduct"]>; pieces: number }> = {};
      for (const item of order.items) {
        if (!item.currentProduct) continue;
        const pcs =
          item.unit === "шт"
            ? Math.max(1, Math.round(item.qty))
            : Math.max(1, Math.round(item.qty * Math.max(1, item.currentProduct.packPieces || 1)));
        nextCart[item.sku] = {
          product: item.currentProduct,
          pieces: pcs,
        };
      }
      window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(nextCart));
      router.push("/");
    } catch {
      router.push("/");
    }
  }

  if (!profile) {
    return (
      <div className="max-w-xl mx-auto bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="bg-[#0f172a] text-white px-6 py-4">
          <h1 className="text-lg sm:text-xl font-bold">
            Личный кабинет постоянного клиента B2B
          </h1>
          <p className="text-xs text-slate-300 mt-1">
            Быстрый вход по одноразовому коду на E-mail (без паролей) · История счетов · Персональные скидки · Прайс новых поступлений
          </p>
        </div>

        <div className="p-6 space-y-5">
          {!challengeId && (
            <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-lg text-sm font-semibold">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setAuthError(null);
                }}
                className={`py-2 rounded-md transition-colors ${
                  mode === "login"
                    ? "bg-white text-[#0f172a] shadow-xs"
                    : "text-slate-600 hover:text-[#0f172a]"
                }`}
              >
                Войти по E-mail
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setAuthError(null);
                }}
                className={`py-2 rounded-md transition-colors ${
                  mode === "register"
                    ? "bg-white text-[#0f172a] shadow-xs"
                    : "text-slate-600 hover:text-[#0f172a]"
                }`}
              >
                Регистрация ЮЛ / ИП
              </button>
            </div>
          )}

          {challengeId ? (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-3.5 text-xs sm:text-sm text-blue-900">
                Мы отправили 6-значный код подтверждения на{" "}
                <strong className="font-mono">{email}</strong>. Код действует 10 минут.
                {devCodePreview && (
                  <div className="mt-1 font-mono text-amber-800 bg-amber-100 px-2 py-1 rounded inline-block">
                    Dev-код: {devCodePreview}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-mono font-semibold text-slate-700 mb-1">
                  6-значный код из письма
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 font-mono text-xl tracking-[0.3em] text-center focus:border-[#d97706] focus:outline-none"
                />
              </div>

              {authError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setChallengeId(null);
                    setOtpCode("");
                    setAuthError(null);
                  }}
                  className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Назад
                </button>
                <button
                  type="submit"
                  disabled={authLoading || otpCode.length < 6}
                  className="flex-1 py-2.5 rounded-lg bg-[#16a34a] hover:bg-emerald-700 disabled:bg-slate-300 text-white font-semibold text-sm transition-colors"
                >
                  {authLoading ? "Проверка..." : "Войти в кабинет →"}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleRequestOtp} className="space-y-4 text-sm">
              {/* Honeypot */}
              <div className="hidden" aria-hidden="true">
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-xs font-mono font-semibold text-slate-700 mb-1">
                  Рабочий E-mail *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="snab@company.ru"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm focus:border-[#d97706] focus:outline-none"
                />
              </div>

              {mode === "register" && (
                <>
                  <div>
                    <label className="block text-xs font-mono font-semibold text-slate-700 mb-1">
                      ИНН организации или ИП *
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={inn}
                      onChange={(e) => handleInnLookup(e.target.value)}
                      placeholder="10 цифр (ЮЛ) или 12 цифр (ИП)"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm focus:border-[#d97706] focus:outline-none"
                    />
                    {loadingInn && (
                      <div className="text-[11px] font-mono text-blue-600 mt-1">
                        Поиск реквизитов по ИНН...
                      </div>
                    )}
                    {innHint && (
                      <div className="text-[11px] font-mono text-emerald-700 mt-1">
                        {innHint}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-mono font-semibold text-slate-700 mb-1">
                      Наименование ЮЛ / ИП *
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="ООО «СтройТех»"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#d97706] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-700 mb-1">
                        Контактное лицо
                      </label>
                      <input
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Имя"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#d97706] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-mono font-semibold text-slate-700 mb-1">
                        Телефон
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+7 (999) 123-45-67"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#d97706] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-mono font-semibold text-slate-700 mb-1">
                      Адрес доставки по умолчанию
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Город, улица, склад или ТК"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#d97706] focus:outline-none"
                    />
                  </div>

                  <div className="space-y-2 pt-1">
                    <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        required
                        checked={consent152fz}
                        onChange={(e) => setConsent152fz(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300"
                      />
                      <span>
                        Подтверждаю согласие на обработку реквизитов и контактных данных в соответствии с{" "}
                        <Link
                          href="/privacy"
                          target="_blank"
                          className="text-[#1d4ed8] underline"
                        >
                          152-ФЗ РФ
                        </Link>
                        . *
                      </span>
                    </label>

                    <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newsletterOptIn}
                        onChange={(e) => setNewsletterOptIn(e.target.checked)}
                        className="mt-0.5 rounded border-slate-300"
                      />
                      <span>
                        Получать на E-mail списки новых поступлений крепежа с ценами со склада Ломоносов / Петергоф (отписка в 1 клик).
                      </span>
                    </label>
                  </div>
                </>
              )}

              {authError && (
                <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3 rounded-lg bg-[#d97706] hover:bg-[#b45309] disabled:bg-slate-300 text-white font-semibold text-sm transition-colors shadow-sm"
              >
                {authLoading
                  ? "Отправка кода..."
                  : mode === "login"
                    ? "Получить код для входа →"
                    : "Зарегистрироваться и получить код →"}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Шапка профиля компании */}
      <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xs flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-xs font-bold">
              {profile.entityType === "IP" ? "ИП" : "Юридическое лицо"}
            </span>
            <span className="font-mono text-xs text-slate-500">
              ИНН {profile.inn}
              {profile.kpp ? ` · КПП ${profile.kpp}` : ""}
            </span>
            {profile.personalDiscountPercent > 0 && (
              <span className="px-2.5 py-0.5 rounded bg-amber-100 text-amber-900 font-mono text-xs font-bold">
                Ваша персональная скидка: −{profile.personalDiscountPercent}%
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0f172a]">
            {profile.companyName}
          </h1>
          <div className="text-xs sm:text-sm font-mono text-slate-600">
            Кабинет: {profile.email}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-sm font-semibold transition-colors"
          >
            В каталог крепежа →
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-medium"
          >
            Выйти
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Настройки контактов и подписки */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs"
        >
          <h2 className="font-bold text-base text-[#0f172a]">
            Реквизиты отгрузки и подписка на новинки
          </h2>

          <div>
            <label className="block text-xs font-mono text-slate-600 mb-1">
              Контактное лицо
            </label>
            <input
              type="text"
              value={editContactName}
              onChange={(e) => setEditContactName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#d97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-600 mb-1">
              Контактный телефон
            </label>
            <input
              type="tel"
              value={editPhone}
              onChange={(e) => setEditPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-[#d97706] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono text-slate-600 mb-1">
              Адрес доставки / ТК по умолчанию
            </label>
            <input
              type="text"
              value={editAddress}
              onChange={(e) => setEditAddress(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-[#d97706] focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs sm:text-[13px] text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={editSub}
              onChange={(e) => setEditSub(e.target.checked)}
              className="mt-0.5 rounded border-slate-300"
            />
            <span>
              <strong>Получать прайс новых поступлений на {profile.email}</strong>
              <span className="block text-[11px] text-slate-500 mt-0.5">
                Присылаем списки новых приходов на склад Ломоносов / Петергоф с ценами и Excel-файлом.
              </span>
            </span>
          </label>

          {saveStatus && (
            <div className="text-xs font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-3 py-2">
              {saveStatus}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-lg bg-[#0f172a] hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
          >
            {saving ? "Сохранение..." : "Сохранить настройки"}
          </button>
        </form>

        {/* История заказов */}
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-base text-[#0f172a]">
              История заказов и счетов ({orders.length})
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Повтор заказа по актуальным ценам в 1 клик
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="rounded-lg bg-slate-50 border border-slate-200 p-6 text-center space-y-2">
              <div className="text-sm font-semibold text-slate-700">
                У этого аккаунта пока нет оформленных заказов
              </div>
              <p className="text-xs text-slate-500">
                Перейдите в каталог, соберите заказ от 30 000 ₽ — при оформлении реквизиты подставятся автоматически.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {orders.map((ord) => (
                <div
                  key={ord.id}
                  className="rounded-lg border border-slate-200 p-4 space-y-2.5 hover:border-slate-300 transition-colors"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                      <span className="font-bold text-sm text-[#0f172a]">
                        № {ord.orderNumber}
                      </span>
                      <span className="text-slate-500">
                        {ord.createdAt.slice(0, 10)}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1d4ed8] font-semibold">
                        {ORDER_STATUS_LABELS[ord.status] || ord.status}
                      </span>
                    </div>
                    <div className="font-mono font-bold text-sm text-[#0f172a] tabular-nums">
                      {formatRub(ord.totalRub)} ₽ · {ord.totalWeightKg.toFixed(1)} кг
                    </div>
                  </div>

                  <div className="text-xs text-slate-600 space-y-1">
                    {ord.items.slice(0, 4).map((it, i) => (
                      <div key={`${it.sku}-${i}`} className="truncate font-mono">
                        • {it.name} — {it.qty.toLocaleString("ru-RU")} {it.unit}. (
                        {formatRub(it.lineTotalRub)} ₽)
                      </div>
                    ))}
                    {ord.items.length > 4 && (
                      <div className="text-[11px] text-slate-400 font-mono">
                        ... и ещё {ord.items.length - 4} поз.
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleRepeatOrder(ord)}
                      className="px-3 py-1.5 rounded-md bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-semibold transition-colors"
                    >
                      Повторить заказ в 1 клик →
                    </button>
                    <Link
                      href={ord.quoteUrl}
                      target="_blank"
                      className="px-3 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-xs font-mono text-[#0f172a]"
                    >
                      Открыть КП / Счёт
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
