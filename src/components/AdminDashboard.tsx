"use client";

import Link from "next/link";
import React, { useState } from "react";
import type { AdminRole } from "@/lib/auth/admin-auth";
import type {
  AdminCustomerRow,
  AdminDiscountRow,
  AdminOrderRow,
  AdminWarehouseRow,
  ManagerFeedbackRow,
  NewsletterArrivalItem,
  NewsletterCampaignRow,
} from "@/lib/db/admin-queries";

interface AdminDashboardProps {
  initialRole: AdminRole | null;
  initialOrders: AdminOrderRow[];
  initialDiscounts: AdminDiscountRow[];
  initialWarehouse: AdminWarehouseRow[];
  initialFeedback: ManagerFeedbackRow[];
  competitors: Array<{
    code: string;
    name: string;
    domain: string;
    city: string;
    priority: number;
  }>;
}

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export default function AdminDashboard({
  initialRole,
  initialOrders,
  initialDiscounts,
  initialWarehouse,
  initialFeedback,
  competitors,
}: AdminDashboardProps) {
  const [role, setRole] = useState<AdminRole | null>(initialRole);
  const [loginRole, setLoginRole] = useState<AdminRole>("OWNER");
  const [password, setPassword] = useState("");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpHint, setOtpHint] = useState<string | null>(null);
  const [stubPreview, setStubPreview] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<
    | "orders"
    | "discounts"
    | "warehouse"
    | "customers"
    | "newsletter"
    | "radar"
    | "feedback"
  >("orders");
  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders);
  const [discounts, setDiscounts] =
    useState<AdminDiscountRow[]>(initialDiscounts);
  const [warehouse, setWarehouse] =
    useState<AdminWarehouseRow[]>(initialWarehouse);
  const [feedbackList, setFeedbackList] =
    useState<ManagerFeedbackRow[]>(initialFeedback);
  const [fbArea, setFbArea] = useState("Витрина / Поиск");
  const [fbComment, setFbComment] = useState("");
  const [fbStatus, setFbStatus] = useState<string | null>(null);

  // Форма ручной скидки
  const [discScope, setDiscScope] = useState<"SKU" | "CATEGORY">("SKU");
  const [discTarget, setDiscTarget] = useState("");
  const [discPct, setDiscPct] = useState("5");
  const [discComment, setDiscComment] = useState("");
  const [discStatus, setDiscStatus] = useState<string | null>(null);

  // Поиск по своему складу
  const [whQuery, setWhQuery] = useState("");
  const [whStatus, setWhStatus] = useState<string | null>(null);

  // Импорт прайса конкурента
  const [compCode, setCompCode] = useState(competitors[1]?.code || "opm");
  const [csvText, setCsvText] = useState("");
  const [importStatus, setImportStatus] = useState<string | null>(null);

  // Постоянные клиенты ЛК и рассылка новых поступлений
  const [customers, setCustomers] = useState<AdminCustomerRow[]>([]);
  const [custStatus, setCustStatus] = useState<string | null>(null);
  const [nlQuery, setNlQuery] = useState("");
  const [nlCandidates, setNlCandidates] = useState<NewsletterArrivalItem[]>([]);
  const [nlSelectedSkus, setNlSelectedSkus] = useState<string[]>([]);
  const [nlSubject, setNlSubject] = useState(
    "Новые поступления крепежа на склад Ломоносов / Петергоф — ELAR.GROUP"
  );
  const [nlIntro, setNlIntro] = useState(
    "Поступили ходовые типоразмеры крепежа и метизов на наш склад. Отгрузка в день оплаты по безналичному расчёту с НДС 22%."
  );
  const [nlTestEmail, setNlTestEmail] = useState("sale@elar.group");
  const [nlCampaigns, setNlCampaigns] = useState<NewsletterCampaignRow[]>([]);
  const [nlSubscribersCount, setNlSubscribersCount] = useState(0);
  const [nlStatus, setNlStatus] = useState<string | null>(null);
  const [nlLoading, setNlLoading] = useState(false);

  async function loadCustomersAndNewsletter(searchQ = nlQuery) {
    const [cRes, nRes] = await Promise.all([
      fetch("/api/admin/customers"),
      fetch(`/api/admin/newsletter?q=${encodeURIComponent(searchQ)}`),
    ]);
    if (cRes.ok) {
      const cData = (await cRes.json()) as { items?: AdminCustomerRow[] };
      if (cData.items) setCustomers(cData.items);
    }
    if (nRes.ok) {
      const nData = (await nRes.json()) as {
        candidates?: NewsletterArrivalItem[];
        campaigns?: NewsletterCampaignRow[];
        subscribersCount?: number;
      };
      if (nData.candidates) setNlCandidates(nData.candidates);
      if (nData.campaigns) setNlCampaigns(nData.campaigns);
      if (typeof nData.subscribersCount === "number") {
        setNlSubscribersCount(nData.subscribersCount);
      }
    }
  }

  async function handleUpdateCustomer(
    customerId: number,
    patch: { isVerifiedInn?: boolean; personalDiscountPercent?: number }
  ) {
    setCustStatus(null);
    const res = await fetch("/api/admin/customers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerId, ...patch }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      items?: AdminCustomerRow[];
    };
    if (!res.ok) {
      setCustStatus(data.error || "Ошибка обновления клиента");
      return;
    }
    if (data.items) setCustomers(data.items);
    setCustStatus("Данные постоянного клиента обновлены.");
  }

  async function handleRunNewsletter(action: "test" | "send") {
    setNlLoading(true);
    setNlStatus(null);
    try {
      const res = await fetch("/api/admin/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          subject: nlSubject,
          introText: nlIntro,
          skus: nlSelectedSkus,
          testEmail: nlTestEmail,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        message?: string;
        campaigns?: NewsletterCampaignRow[];
      };
      if (!res.ok || !data.ok) {
        setNlStatus(data.error || "Ошибка отправки рассылки");
        return;
      }
      if (data.campaigns) setNlCampaigns(data.campaigns);
      setNlStatus(data.message || "Готово");
    } catch {
      setNlStatus("Сетевая ошибка при отправке рассылки");
    } finally {
      setNlLoading(false);
    }
  }

  async function refreshAll() {
    const [oRes, dRes, wRes, fRes] = await Promise.all([
      fetch("/api/admin/orders"),
      fetch("/api/admin/discounts"),
      fetch("/api/admin/warehouse"),
      fetch("/api/admin/feedback"),
    ]);
    if (oRes.ok) {
      const oData = (await oRes.json()) as { orders: AdminOrderRow[] };
      setOrders(oData.orders);
    }
    if (dRes.ok) {
      const dData = (await dRes.json()) as { discounts: AdminDiscountRow[] };
      setDiscounts(dData.discounts);
    }
    if (wRes.ok) {
      const wData = (await wRes.json()) as { items: AdminWarehouseRow[] };
      setWarehouse(wData.items);
    }
    if (fRes.ok) {
      const fData = (await fRes.json()) as { items: ManagerFeedbackRow[] };
      setFeedbackList(fData.items);
    }
  }

  async function handleSubmitFeedback(e: React.FormEvent) {
    e.preventDefault();
    setFbStatus(null);
    const res = await fetch("/api/admin/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ area: fbArea, comment: fbComment }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      items?: ManagerFeedbackRow[];
    };
    if (!res.ok) {
      setFbStatus(data.error || "Ошибка сохранения");
      return;
    }
    if (data.items) setFeedbackList(data.items);
    setFbComment("");
    setFbStatus("Спасибо! Предложение сохранено для команды разработки.");
  }

  async function handlePasswordStep(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "password",
          role: loginRole,
          password,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        challengeId?: string;
        deliveryNote?: string;
        devCodePreview?: string;
      };
      if (!res.ok || !data.challengeId) {
        setAuthError(data.error || "Ошибка входа");
        return;
      }
      setChallengeId(data.challengeId);
      setOtpHint(data.deliveryNote || "Введите 6-значный код");
      setStubPreview(data.devCodePreview || null);
    } catch {
      setAuthError("Сетевая ошибка");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleOtpStep(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          step: "otp",
          challengeId,
          code: otpCode,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        role?: AdminRole;
        error?: string;
      };
      if (!res.ok || !data.role) {
        setAuthError(data.error || "Неверный код 2FA");
        return;
      }
      setRole(data.role);
      window.location.reload();
    } catch {
      setAuthError("Сетевая ошибка");
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setRole(null);
    setChallengeId(null);
    setPassword("");
    setOtpCode("");
  }

  async function handleOrderStatusChange(orderId: number, nextStatus: string) {
    await fetch("/api/admin/orders", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, status: nextStatus }),
    });
    await refreshAll();
  }

  async function handleApplyDiscount(e: React.FormEvent) {
    e.preventDefault();
    setDiscStatus(null);
    const res = await fetch("/api/admin/discounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        scope: discScope,
        targetKey: discTarget,
        discountPercent: Number.parseFloat(discPct),
        comment: discComment,
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      affected?: number;
      discounts?: AdminDiscountRow[];
      error?: string;
    };
    if (!res.ok) {
      setDiscStatus(data.error || "Ошибка");
      return;
    }
    if (data.discounts) setDiscounts(data.discounts);
    setDiscStatus(`Скидка применена (обновлено позиций: ${data.affected ?? 0})`);
    setDiscTarget("");
  }

  async function handleWarehouseSearch(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(
      `/api/admin/warehouse?q=${encodeURIComponent(whQuery)}`
    );
    if (res.ok) {
      const data = (await res.json()) as { items: AdminWarehouseRow[] };
      setWarehouse(data.items);
    }
  }

  async function handleUpdateStock(item: AdminWarehouseRow, qty: number, cost: number) {
    setWhStatus(null);
    const res = await fetch("/api/admin/warehouse", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, qtyAvailable: qty, costPriceRub: cost }),
    });
    if (res.ok) {
      setWhStatus(`Обновлено: ${item.legacyName}`);
    }
  }

  async function handleImportCompetitorCsv(e: React.FormEvent) {
    e.preventDefault();
    setImportStatus(null);
    const res = await fetch("/api/admin/radar-import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ competitorCode: compCode, csvText }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      report?: { totalRows: number; matchedOffers: number; skippedRows: number };
    };
    if (!res.ok || !data.report) {
      setImportStatus(data.error || "Ошибка импорта");
      return;
    }
    setImportStatus(
      `Загружено строк: ${data.report.totalRows}, сопоставлено SKU: ${data.report.matchedOffers}`
    );
  }

  async function handleUploadExcelPrice(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportStatus("Читаем файл прайс-листа...");
    const formData = new FormData();
    formData.append("competitorCode", compCode);
    formData.append("file", file);

    const res = await fetch("/api/admin/radar-import", {
      method: "POST",
      body: formData,
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      report?: { totalRows: number; matchedOffers: number; skippedRows: number };
    };
    e.target.value = "";
    if (!res.ok || !data.report) {
      setImportStatus(data.error || "Ошибка загрузки файла");
      return;
    }
    setImportStatus(
      `Файл «${file.name}»: строк=${data.report.totalRows}, сопоставлено SKU=${data.report.matchedOffers} (цены витрины пересчитаны)`
    );
  }

  // Экран авторизации + 2FA
  if (!role) {
    return (
      <main className="min-h-screen bg-[#0f172a] text-white flex items-center justify-center p-4">
        <div className="max-w-md w-full rounded-xl bg-[#1e293b] border border-slate-700 p-6 shadow-2xl space-y-5">
          <div>
            <div className="font-mono text-xs text-amber-400">
              ЗАКРЫТЫЙ КОНТУР · ELAR.GROUP
            </div>
            <h1 className="text-xl font-bold mt-1">
              Вход в Админку (Пароль + 2FA Telegram)
            </h1>
          </div>

          {!challengeId ? (
            <form onSubmit={handlePasswordStep} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-mono text-slate-300 mb-1">
                  Роль
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(["OWNER", "MANAGER"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setLoginRole(r)}
                      className={`py-2 rounded font-mono text-xs border ${
                        loginRole === r
                          ? "bg-[#d97706] border-amber-400 text-white font-bold"
                          : "bg-[#0f172a] border-slate-700 text-slate-300"
                      }`}
                    >
                      {r === "OWNER" ? "Владелец" : "Менеджер"}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-300 mb-1">
                  Пароль
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Введите пароль"
                  className="w-full rounded bg-[#0f172a] border border-slate-600 px-3 py-2 font-mono text-sm text-white focus:border-[#d97706] focus:outline-none"
                />
              </div>

              {authError && (
                <div className="text-xs text-red-300 bg-red-950/60 border border-red-800 rounded p-2">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 rounded bg-[#d97706] hover:bg-[#b45309] font-semibold"
              >
                {authLoading ? "Проверка..." : "Запросить 2FA-код в Telegram →"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleOtpStep} className="space-y-3.5 text-sm">
              <div className="rounded bg-[#0f172a] border border-slate-700 p-3 text-xs space-y-1">
                <div className="text-emerald-300">{otpHint}</div>
                {stubPreview && (
                  <div className="font-mono text-amber-300">
                    [Заглушка 2FA] Одноразовый код:{" "}
                    <strong className="text-base">{stubPreview}</strong>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-300 mb-1">
                  6-значный код из группы Telegram
                </label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="123456"
                  className="w-full rounded bg-[#0f172a] border border-slate-600 px-3 py-2 font-mono text-lg tracking-widest text-center text-white focus:border-[#16a34a] focus:outline-none"
                />
              </div>

              {authError && (
                <div className="text-xs text-red-300 bg-red-950/60 border border-red-800 rounded p-2">
                  {authError}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setChallengeId(null);
                    setOtpCode("");
                  }}
                  className="px-3 py-2 rounded bg-slate-700 text-xs font-mono"
                >
                  Назад
                </button>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="flex-1 py-2.5 rounded bg-[#16a34a] hover:bg-emerald-700 font-semibold"
                >
                  {authLoading ? "Вход..." : "Подтвердить код 2FA"}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-[#0f172a] flex flex-col">
      <header className="bg-[#0f172a] text-white border-b border-slate-800 px-4 sm:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded bg-[#d97706] font-mono font-bold text-xs">
              ADMIN · {role}
            </span>
            <span className="font-bold">ELAR.GROUP — Центр управления</span>
          </div>
          <div className="flex items-center gap-3 text-xs font-mono">
            <Link href="/" className="text-slate-300 hover:text-white">
              ← На витрину
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-red-300"
            >
              Выход
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-5 flex-1">
        {/* Навигация вкладок */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: "orders", label: `Заказы и ИНН-скоринг (${orders.length})` },
              { id: "discounts", label: "Ручные скидки менеджера" },
              { id: "warehouse", label: "Свой склад ЭЛАР" },
              { id: "customers", label: "🏢 Постоянные клиенты" },
              { id: "newsletter", label: "📧 Рассылка поступлений" },
              ...(role === "OWNER"
                ? [{ id: "radar", label: "Импорт прайсов конкурентов (1 клик)" }]
                : []),
              { id: "feedback", label: `💡 Предложить доработку (${feedbackList.length})` },
            ] as ReadonlyArray<{
              id:
                | "orders"
                | "discounts"
                | "warehouse"
                | "customers"
                | "newsletter"
                | "radar"
                | "feedback";
              label: string;
            }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                if (t.id === "customers" || t.id === "newsletter") {
                  void loadCustomersAndNewsletter();
                }
              }}
              className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold border transition-colors ${
                tab === t.id
                  ? "bg-[#0f172a] text-white border-[#0f172a]"
                  : "bg-white text-[#475569] border-[#e2e8f0] hover:text-[#0f172a]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* 1. Заказы и ИНН-скоринг */}
        {tab === "orders" && (
          <div className="space-y-3">
            {orders.length === 0 ? (
              <div className="rounded-lg bg-white border border-[#e2e8f0] p-8 text-center text-sm text-[#475569]">
                Поступивших заказов пока нет. Оформите тестовый заказ на витрине (от 30 000 ₽).
              </div>
            ) : (
              orders.map((ord) => {
                const tlBadge =
                  ord.trafficLight === "GREEN"
                    ? "bg-emerald-100 text-emerald-800"
                    : ord.trafficLight === "RED"
                      ? "bg-red-100 text-red-800"
                      : "bg-amber-100 text-amber-800";
                const tlText =
                  ord.trafficLight === "GREEN"
                    ? "🟢 ИНН НАДЕЖНЫЙ"
                    : ord.trafficLight === "RED"
                      ? "🔴 СТОП-ФАКТОР"
                      : "🟡 ПРОВЕРИТЬ";

                return (
                  <div
                    key={ord.id}
                    className="rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                        <span className="font-bold text-sm text-[#0f172a]">
                          {ord.orderNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                          {ord.channel}
                        </span>
                        <span className={`px-2 py-0.5 rounded font-semibold ${tlBadge}`}>
                          {tlText}
                        </span>
                        <span className="text-[#475569]">
                          {ord.createdAt}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-base tabular-nums">
                          {formatRub(ord.totalRub)} ₽
                        </span>
                        <select
                          value={ord.status}
                          onChange={(e) =>
                            handleOrderStatusChange(ord.id, e.target.value)
                          }
                          className="rounded border border-slate-300 text-xs font-mono px-2 py-1 bg-white"
                        >
                          <option value="NEW">NEW</option>
                          <option value="IN_REVIEW">IN_REVIEW</option>
                          <option value="INVOICED">INVOICED</option>
                          <option value="PAID">PAID</option>
                          <option value="SHIPPED">SHIPPED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold">
                        {ord.customerName}{" "}
                        <span className="font-mono text-xs font-normal text-[#475569]">
                          ИНН {ord.customerInn} · {ord.contactPhone} · Позиций:{" "}
                          {ord.itemsCount} · Вес: {ord.totalWeightKg} кг
                        </span>
                      </div>
                      <Link
                        href={`/admin/orders/${ord.id}`}
                        className="px-3 py-1 rounded bg-[#1d4ed8] hover:bg-blue-800 text-white text-xs font-mono font-semibold"
                      >
                        Закупочный радар →
                      </Link>
                    </div>

                    {ord.riskFactors.length > 0 && (
                      <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                        Факторы скоринга: {ord.riskFactors.join("; ")}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 2. Ручные скидки менеджера */}
        {tab === "discounts" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleApplyDiscount}
              className="lg:col-span-5 rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-3"
            >
              <h2 className="font-bold text-sm">Установить ручную скидку</h2>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setDiscScope("SKU")}
                  className={`py-1.5 rounded border ${
                    discScope === "SKU"
                      ? "bg-[#0f172a] text-white"
                      : "bg-slate-50 text-[#475569]"
                  }`}
                >
                  По артикулу SKU
                </button>
                <button
                  type="button"
                  onClick={() => setDiscScope("CATEGORY")}
                  className={`py-1.5 rounded border ${
                    discScope === "CATEGORY"
                      ? "bg-[#0f172a] text-white"
                      : "bg-slate-50 text-[#475569]"
                  }`}
                >
                  По разделу (slug)
                </button>
              </div>
              <input
                type="text"
                required
                value={discTarget}
                onChange={(e) => setDiscTarget(e.target.value)}
                placeholder={
                  discScope === "SKU" ? "Например: 110755" : "Например: bolty"
                }
                className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs"
              />
              <input
                type="number"
                step="0.5"
                min="-20"
                max="50"
                required
                value={discPct}
                onChange={(e) => setDiscPct(e.target.value)}
                placeholder="Скидка % (напр. 5)"
                className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs"
              />
              <input
                type="text"
                value={discComment}
                onChange={(e) => setDiscComment(e.target.value)}
                placeholder="Причина / комментарий"
                className="w-full rounded border border-slate-300 px-3 py-2 text-xs"
              />
              {discStatus && (
                <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded p-2">
                  {discStatus}
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2 rounded bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-semibold"
              >
                Применить скидку на витрину
              </button>
            </form>

            <div className="lg:col-span-7 rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-2">
              <h2 className="font-bold text-sm">Активные ручные скидки</h2>
              {discounts.length === 0 ? (
                <div className="text-xs text-[#475569]">
                  Ручные скидки пока не задавались (действует автодисконт −1..−3% от эталона).
                </div>
              ) : (
                <div className="divide-y divide-slate-100 text-xs">
                  {discounts.map((d) => (
                    <div key={d.id} className="py-2 flex justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold">{d.scope}:</span>{" "}
                        <span className="font-mono">{d.targetKey}</span>{" "}
                        {d.comment && (
                          <span className="text-[#475569]">({d.comment})</span>
                        )}
                      </div>
                      <span className="font-mono font-bold text-[#1d4ed8]">
                        {d.discountPercent}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 3. Свой склад ЭЛАР */}
        {tab === "warehouse" && (
          <div className="space-y-3">
            <form onSubmit={handleWarehouseSearch} className="flex gap-2">
              <input
                type="text"
                value={whQuery}
                onChange={(e) => setWhQuery(e.target.value)}
                placeholder="Поиск по своему складу (DIN 933, М12, болт...)"
                className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm bg-white"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded bg-[#0f172a] text-white text-xs font-semibold"
              >
                Найти
              </button>
            </form>
            {whStatus && (
              <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded px-3 py-2">
                {whStatus}
              </div>
            )}
            <div className="rounded-lg bg-white border border-[#e2e8f0] divide-y divide-slate-100">
              {warehouse.map((w) => (
                <div
                  key={w.id}
                  className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[#0f172a]">
                      {w.legacyName}
                    </div>
                    <div className="font-mono text-[#475569]">
                      {w.location} · Остаток: {w.qtyAvailable} {w.unit} · Себест.:{" "}
                      {formatRub(w.costPriceRub)} ₽
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateStock(
                        w,
                        Math.max(0, w.qtyAvailable),
                        w.costPriceRub
                      )
                    }
                    className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 font-mono"
                  >
                    Подтвердить остаток
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Постоянные клиенты ЛК */}
        {tab === "customers" && (
          <div className="rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-sm">
                  Зарегистрированные постоянные клиенты ЛК ({customers.length})
                </h2>
                <p className="text-xs text-[#475569]">
                  Управляйте персональной скидкой по ИНН и доступом ко всем счетам компании.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadCustomersAndNewsletter()}
                className="px-3 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-xs font-mono"
              >
                Обновить
              </button>
            </div>

            {custStatus && (
              <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded p-2">
                {custStatus}
              </div>
            )}

            {customers.length === 0 ? (
              <div className="text-xs text-[#475569] py-6 text-center">
                Пока нет зарегистрированных кабинетов клиентов (/account).
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 text-[#475569] font-mono">
                      <th className="p-2 text-left border border-slate-200">Организация / ИНН</th>
                      <th className="p-2 text-left border border-slate-200">E-mail и контакт</th>
                      <th className="p-2 text-center border border-slate-200">Заказов</th>
                      <th className="p-2 text-center border border-slate-200">Рассылка</th>
                      <th className="p-2 text-center border border-slate-200">Скидка %</th>
                      <th className="p-2 text-center border border-slate-200">Доступ по ИНН</th>
                    </tr>
                  </thead>
                  <tbody>
                    {customers.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="p-2 border border-slate-200">
                          <div className="font-semibold text-[#0f172a]">{c.companyName}</div>
                          <div className="font-mono text-[11px] text-[#475569]">
                            ИНН {c.inn} {c.trafficLight ? `· ${c.trafficLight}` : ""}
                          </div>
                        </td>
                        <td className="p-2 border border-slate-200 font-mono">
                          <div>{c.email}</div>
                          <div className="text-[11px] text-[#475569]">
                            {c.contactName || ""} {c.contactPhone}
                          </div>
                        </td>
                        <td className="p-2 border border-slate-200 text-center font-mono font-bold">
                          {c.ordersCount}
                        </td>
                        <td className="p-2 border border-slate-200 text-center font-mono">
                          {c.newsletterSubscribed ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                              Подписан
                            </span>
                          ) : (
                            <span className="text-slate-400">Нет</span>
                          )}
                        </td>
                        <td className="p-2 border border-slate-200 text-center">
                          <div className="inline-flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              max={25}
                              step="0.5"
                              defaultValue={c.personalDiscountPercent}
                              id={`cust-disc-${c.id}`}
                              className="w-16 rounded border border-slate-300 px-1.5 py-1 text-center font-mono"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const el = document.getElementById(
                                  `cust-disc-${c.id}`
                                ) as HTMLInputElement | null;
                                const val = Number.parseFloat(el?.value || "0");
                                if (Number.isFinite(val)) {
                                  void handleUpdateCustomer(c.id, {
                                    personalDiscountPercent: val,
                                  });
                                }
                              }}
                              className="px-2 py-1 rounded bg-[#0f172a] text-white font-mono text-[11px]"
                            >
                              ОК
                            </button>
                          </div>
                        </td>
                        <td className="p-2 border border-slate-200 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              void handleUpdateCustomer(c.id, {
                                isVerifiedInn: !c.isVerifiedInn,
                              })
                            }
                            className={`px-2 py-1 rounded font-mono text-[11px] border ${
                              c.isVerifiedInn
                                ? "bg-emerald-600 text-white border-emerald-700"
                                : "bg-slate-100 text-slate-700 border-slate-300"
                            }`}
                          >
                            {c.isVerifiedInn ? "Доверенный ✓" : "Только свои"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* 5. Рассылка новых поступлений с Excel */}
        {tab === "newsletter" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-sm">
                  Подбор позиций для рассылки ({nlSelectedSkus.length} выбрано)
                </h2>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={nlQuery}
                    onChange={(e) => setNlQuery(e.target.value)}
                    placeholder="Поиск по складу / артикулу..."
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => void loadCustomersAndNewsletter(nlQuery)}
                    className="px-2.5 py-1 rounded bg-[#0f172a] text-white text-xs font-mono"
                  >
                    Найти
                  </button>
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-md">
                {nlCandidates.map((item) => {
                  const checked = nlSelectedSkus.includes(item.sku);
                  return (
                    <label
                      key={item.sku}
                      className={`flex items-center justify-between gap-2 p-2.5 text-xs cursor-pointer hover:bg-slate-50 ${
                        checked ? "bg-amber-50/70" : ""
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setNlSelectedSkus((prev) =>
                              checked
                                ? prev.filter((s) => s !== item.sku)
                                : [...prev, item.sku].slice(0, 40)
                            )
                          }
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#0f172a] truncate">
                            {item.name}
                          </div>
                          <div className="font-mono text-[11px] text-[#475569]">
                            #{item.sku} · Ломоносов/Петергоф:{" "}
                            {item.lomonosovQty.toLocaleString("ru-RU")} шт.
                          </div>
                        </div>
                      </div>
                      <div className="font-mono font-bold shrink-0">
                        {formatRub(item.pricePerPieceRub)} ₽/шт
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-4">
              <div className="rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-sm">Параметры письма + Excel (.xlsx)</h2>
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono text-[11px] font-bold">
                    Подписчиков: {nlSubscribersCount}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#475569] mb-1">
                    Тема письма
                  </label>
                  <input
                    type="text"
                    value={nlSubject}
                    onChange={(e) => setNlSubject(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#475569] mb-1">
                    Вводный текст менеджера
                  </label>
                  <textarea
                    rows={3}
                    value={nlIntro}
                    onChange={(e) => setNlIntro(e.target.value)}
                    className="w-full rounded border border-slate-300 p-2.5 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono text-[#475569] mb-1">
                    Тестовый E-mail (для проверки)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={nlTestEmail}
                      onChange={(e) => setNlTestEmail(e.target.value)}
                      className="flex-1 rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs"
                    />
                    <button
                      type="button"
                      disabled={nlLoading || nlSelectedSkus.length === 0}
                      onClick={() => void handleRunNewsletter("test")}
                      className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 text-white text-xs font-semibold"
                    >
                      Тест себе
                    </button>
                  </div>
                </div>

                {nlStatus && (
                  <div className="text-xs font-mono text-blue-800 bg-blue-50 border border-blue-200 rounded p-2">
                    {nlStatus}
                  </div>
                )}

                <button
                  type="button"
                  disabled={
                    nlLoading ||
                    nlSelectedSkus.length === 0 ||
                    nlSubscribersCount === 0
                  }
                  onClick={() => void handleRunNewsletter("send")}
                  className="w-full py-2.5 rounded bg-[#d97706] hover:bg-[#b45309] disabled:bg-slate-300 text-white text-xs font-semibold"
                >
                  {nlLoading
                    ? "Запуск рассылки..."
                    : `Отправить подписчикам (${nlSubscribersCount}) с Excel`}
                </button>
              </div>

              {nlCampaigns.length > 0 && (
                <div className="rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-2">
                  <h3 className="font-bold text-xs font-mono uppercase text-[#475569]">
                    История рассылок
                  </h3>
                  <div className="space-y-1.5 text-xs">
                    {nlCampaigns.map((camp) => (
                      <div
                        key={camp.id}
                        className="p-2 rounded bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{camp.subject}</div>
                          <div className="font-mono text-[11px] text-[#475569]">
                            {camp.createdAt} · отпр. {camp.sentCount}/{camp.recipientsCount}
                          </div>
                        </div>
                        <span className="px-1.5 py-0.5 rounded bg-slate-200 font-mono text-[10px]">
                          {camp.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. Импорт прайсов конкурентов в 1 клик (только OWNER) */}
        {tab === "radar" && role === "OWNER" && (
          <form
            onSubmit={handleImportCompetitorCsv}
            className="rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-3"
          >
            <h2 className="font-bold text-sm">
              1-клик загрузка прайс-листа конкурента в Закупочный радар
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-mono text-[#475569] mb-1">
                  Поставщик / Конкурент (из 9 эталонов)
                </label>
                <select
                  value={compCode}
                  onChange={(e) => setCompCode(e.target.value)}
                  className="w-full rounded border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  {competitors.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.domain}) — {c.city}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono text-[#475569] mb-1">
                  Или загрузить готовый файл (.xlsx / .xls / .csv)
                </label>
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv,.tsv,.txt"
                  onChange={handleUploadExcelPrice}
                  className="w-full rounded border border-dashed border-slate-400 px-3 py-1.5 text-xs bg-[#f8fafc] file:mr-3 file:rounded file:border-0 file:bg-[#0f172a] file:px-3 file:py-1 file:text-white file:text-xs cursor-pointer"
                />
              </div>
            </div>
            <textarea
              rows={6}
              required
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`Формат строк: Наименование ; Цена ; Ед.изм (кг / шт / 1000шт / уп) ; Наличие\nБолт М12х50 DIN 933 цинк ; 185.50 ; кг ; В наличии СПб`}
              className="w-full rounded border border-slate-300 p-3 font-mono text-xs bg-[#f8fafc]"
            />
            {importStatus && (
              <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded p-2">
                {importStatus}
              </div>
            )}
            <button
              type="submit"
              className="px-4 py-2 rounded bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-semibold"
            >
              Загрузить прайс в Закупочный радар
            </button>
          </form>
        )}

        {/* 5. Предложения менеджера по доработкам */}
        {tab === "feedback" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleSubmitFeedback}
              className="lg:col-span-5 rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-3"
            >
              <h2 className="font-bold text-sm">
                Оставить пожелание / замечание по системе
              </h2>
              <select
                value={fbArea}
                onChange={(e) => setFbArea(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-xs bg-white"
              >
                <option value="Витрина / Поиск">Витрина / Поиск</option>
                <option value="Фильтры и Шахматка">Фильтры и Шахматка</option>
                <option value="Загрузка заявок Excel">Загрузка заявок Excel</option>
                <option value="Админка / Заказы / Радар">Админка / Заказы / Радар</option>
                <option value="Другое">Другое</option>
              </select>
              <textarea
                rows={4}
                required
                value={fbComment}
                onChange={(e) => setFbComment(e.target.value)}
                placeholder="Напишите, что неудобно или что стоит добавить для работы с клиентами..."
                className="w-full rounded border border-slate-300 p-3 text-xs bg-[#f8fafc]"
              />
              {fbStatus && (
                <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded p-2">
                  {fbStatus}
                </div>
              )}
              <button
                type="submit"
                className="w-full py-2 rounded bg-[#1d4ed8] hover:bg-blue-800 text-white text-xs font-semibold"
              >
                Сохранить предложение
              </button>
            </form>

            <div className="lg:col-span-7 rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-2">
              <h2 className="font-bold text-sm">Список зафиксированных идей</h2>
              {feedbackList.length === 0 ? (
                <div className="text-xs text-[#475569]">
                  Пока пусто. Менеджер может оставлять здесь любые замечания при тестировании.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 space-y-2">
                  {feedbackList.map((f) => (
                    <div key={f.id} className="pt-2 text-xs space-y-1">
                      <div className="flex items-center justify-between font-mono text-[11px] text-[#475569]">
                        <span>
                          [{f.authorRole}] · {f.area}
                        </span>
                        <span>{f.createdAt}</span>
                      </div>
                      <div className="text-sm text-[#0f172a]">{f.comment}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
