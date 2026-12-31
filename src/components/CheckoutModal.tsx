"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import {
  getStoredUtmSummary,
  pushEcomPurchase,
  reachYmGoal,
} from "@/lib/analytics/ym";
import { fetchWithShield } from "@/lib/security/fetch-with-shield";
import type { PublicProductDTO } from "@/lib/db/public-queries";

interface CheckoutModalProps {
  items: Array<{ product: PublicProductDTO; pieces: number }>;
  totalRub: number;
  totalWeightKg: number;
  onClose: () => void;
  onSuccessClearCart: () => void;
}

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export default function CheckoutModal({
  items,
  totalRub,
  totalWeightKg,
  onClose,
  onSuccessClearCart,
}: CheckoutModalProps) {
  const [openedAt] = useState<number>(() => Date.now());
  const [inn, setInn] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [kpp, setKpp] = useState("");
  const [address, setAddress] = useState("");
  const [innHint, setInnHint] = useState<string | null>(null);
  const [loadingInn, setLoadingInn] = useState(false);

  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [deliveryComment, setDeliveryComment] = useState("");
  const [consent152fz, setConsent152fz] = useState(false); // Никогда не предзаполнен!
  const [website, setWebsite] = useState(""); // Honeypot

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accountDiscountPct, setAccountDiscountPct] = useState(0);
  const [isLoggedAccount, setIsLoggedAccount] = useState(false);
  const [createdOrder, setCreatedOrder] = useState<{
    orderNumber: string;
    quoteUrl?: string;
    totalRub: number;
    totalWeightKg: number;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/account/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data?.authenticated || !data.profile) return;
        const p = data.profile as {
          inn?: string;
          kpp?: string | null;
          companyName?: string;
          contactName?: string | null;
          contactPhone?: string;
          email?: string;
          defaultDeliveryAddress?: string | null;
          personalDiscountPercent?: number;
        };
        setIsLoggedAccount(true);
        if (p.inn) setInn((prev) => prev || p.inn!);
        if (p.kpp) setKpp((prev) => prev || p.kpp!);
        if (p.companyName) setCompanyName((prev) => prev || p.companyName!);
        if (p.contactName) setContactName((prev) => prev || p.contactName!);
        if (p.contactPhone) setPhone((prev) => prev || p.contactPhone!);
        if (p.email) setEmail((prev) => prev || p.email!);
        if (p.defaultDeliveryAddress) {
          setAddress((prev) => prev || p.defaultDeliveryAddress!);
        }
        if (p.personalDiscountPercent && p.personalDiscountPercent > 0) {
          setAccountDiscountPct(p.personalDiscountPercent);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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
        reachYmGoal("inn_lookup", { entityType: data.entityType || "UL" });
        setInnHint(
          data.fromDadata && !data.manualFallback
            ? `Найдено: ${data.name || clean}`
            : `ИНН ${data.entityType === "IP" ? "ИП" : "ЮЛ"} подтвержден (введите название организации)`
        );
      } catch {
        setInnHint("Не удалось проверить ИНН");
      } finally {
        setLoadingInn(false);
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const utmSummary = getStoredUtmSummary();
      const baseComment = address
        ? `${address}${deliveryComment ? ` | ${deliveryComment}` : ""}`
        : deliveryComment;
      const finalComment = baseComment;

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inn,
          kpp,
          companyName,
          contactName,
          phone,
          email,
          deliveryComment: finalComment,
          utmSummary,
          consent152fz,
          website,
          formOpenedAt: openedAt,
          items: items.map((i) => ({ sku: i.product.sku, pieces: i.pieces })),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        orderNumber?: string;
        quoteUrl?: string;
        totalRub?: number;
        totalWeightKg?: number;
      };

      if (!res.ok || !data.ok) {
        setError(data.error || "Ошибка при оформлении заказа");
        return;
      }

      const finalOrderNumber = data.orderNumber || "EL-ORDER";
      const finalTotalRub = data.totalRub ?? totalRub;

      reachYmGoal("order_submit", {
        order_price: Math.round(finalTotalRub),
        currency: "RUB",
        itemsCount: items.length,
      });
      pushEcomPurchase(
        finalOrderNumber,
        finalTotalRub,
        items.map((i) => ({
          id: i.product.sku,
          name: i.product.name,
          price:
            i.product.pricePerPieceRub > 0
              ? i.product.pricePerPieceRub
              : i.product.pricePerPackRub / Math.max(1, i.product.packPieces || 1),
          category: i.product.categoryName || "Крепеж и метизы",
          variant: i.product.standardCode || undefined,
          quantity: i.pieces,
        }))
      );

      setCreatedOrder({
        orderNumber: finalOrderNumber,
        quoteUrl: data.quoteUrl,
        totalRub: finalTotalRub,
        totalWeightKg: data.totalWeightKg ?? totalWeightKg,
      });
      onSuccessClearCart();
    } catch {
      setError("Сетевая ошибка при отправке заявки");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-xl border border-slate-200 max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="bg-[#0f172a] text-white px-5 py-3.5 flex items-center justify-between">
          <div>
            <div className="font-bold text-sm sm:text-base">
              Оформление B2B-заказа по ИНН
            </div>
            <div className="text-[11px] font-mono text-amber-400">
              Только ЮЛ и ИП · Счет с НДС · Без капчи
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white text-sm px-2 py-1"
          >
            ✕
          </button>
        </div>

        {createdOrder ? (
          <div className="p-6 space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-100 text-[#16a34a] flex items-center justify-center font-bold text-xl">
              ✓
            </div>
            <h3 className="text-lg font-bold text-[#0f172a]">
              Заявка № {createdOrder.orderNumber} принята!
            </h3>
            <p className="text-sm text-[#475569]">
              Сумма заказа:{" "}
              <strong className="font-mono text-[#0f172a]">
                {formatRub(createdOrder.totalRub)} ₽
              </strong>{" "}
              (вес партии:{" "}
              <span className="font-mono">{createdOrder.totalWeightKg} кг</span>).
              Менеджер ЭЛАР уже проверяет наличие на складе и подготовит счет на оплату с НДС.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              {createdOrder.quoteUrl && (
                <a
                  href={createdOrder.quoteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 py-2.5 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-sm font-semibold text-center"
                >
                  Открыть / Скачать КП (PDF)
                </a>
              )}
              <button
                type="button"
                onClick={onClose}
                className="flex-1 py-2.5 rounded-lg bg-[#0f172a] text-white text-sm font-semibold"
              >
                Вернуться в терминал
              </button>
            </div>
            {!isLoggedAccount && (
              <div className="pt-2 border-t border-slate-200 text-xs text-slate-600">
                <Link
                  href="/account"
                  className="text-[#1d4ed8] hover:underline font-semibold"
                >
                  Сохранить кабинет постоянного клиента и подписаться на новинки →
                </Link>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-sm">
            {accountDiscountPct > 0 && (
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-mono text-emerald-800">
                ✓ Применена ваша персональная скидка постоянного клиента: −{accountDiscountPct}% (пересчитается при выставлении счёта)
              </div>
            )}
            {/* Сводка заказа */}
            <div className="rounded-lg bg-[#f8fafc] border border-[#e2e8f0] p-3 flex items-center justify-between font-mono text-xs">
              <span>Позиций: {items.length}</span>
              <span>Вес: {totalWeightKg.toFixed(1)} кг</span>
              <span className="font-bold text-[#0f172a] text-sm">
                {formatRub(totalRub)} ₽
              </span>
            </div>

            {/* Honeypot (скрыто от людей) */}
            <div className="hidden" aria-hidden="true">
              <label>
                Website
                <input
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </label>
            </div>

            {/* Поле ИНН */}
            <div>
              <label className="block text-xs font-semibold text-[#0f172a] mb-1">
                ИНН организации или ИП *
              </label>
              <input
                type="text"
                required
                inputMode="numeric"
                value={inn}
                onChange={(e) => handleInnLookup(e.target.value)}
                placeholder="10 цифр (ЮЛ) или 12 цифр (ИП)"
                className="w-full rounded-md border border-slate-300 focus:border-[#d97706] focus:outline-none px-3 py-2 font-mono text-sm"
              />
              {loadingInn && (
                <div className="text-[11px] font-mono text-blue-600 mt-1">
                  Проверка ИНН и загрузка реквизитов...
                </div>
              )}
              {innHint && !loadingInn && (
                <div className="text-[11px] font-mono text-[#475569] mt-1">
                  {innHint}
                </div>
              )}
            </div>

            {/* Название компании и КПП */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#0f172a] mb-1">
                  Наименование ЮЛ / ИП *
                </label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder='ООО "СнабСтрой"'
                  className="w-full rounded-md border border-slate-300 focus:border-[#d97706] focus:outline-none px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0f172a] mb-1">
                  КПП (для ЮЛ)
                </label>
                <input
                  type="text"
                  value={kpp}
                  onChange={(e) => setKpp(e.target.value)}
                  placeholder="780501001"
                  className="w-full rounded-md border border-slate-300 focus:border-[#d97706] focus:outline-none px-3 py-2 font-mono text-sm"
                />
              </div>
            </div>

            {/* Контакты */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-semibold text-[#0f172a] mb-1">
                  Телефон для связи *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+7 (999) 000-00-00"
                  className="w-full rounded-md border border-slate-300 focus:border-[#d97706] focus:outline-none px-3 py-2 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0f172a] mb-1">
                  Email для счета с НДС
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="zakup@company.ru"
                  className="w-full rounded-md border border-slate-300 focus:border-[#d97706] focus:outline-none px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#0f172a] mb-1">
                Контактное лицо и комментарий по доставке
              </label>
              <input
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder="ФИО снабженца"
                className="w-full rounded-md border border-slate-300 focus:border-[#d97706] focus:outline-none px-3 py-2 text-sm mb-2"
              />
              <input
                type="text"
                value={deliveryComment}
                onChange={(e) => setDeliveryComment(e.target.value)}
                placeholder="Адрес доставки / ТК / самовывоз со склада СПб"
                className="w-full rounded-md border border-slate-300 focus:border-[#d97706] focus:outline-none px-3 py-2 text-sm"
              />
            </div>

            {/* Чекбокс 152-ФЗ РФ (не предзаполнен!) */}
            <label className="flex items-start gap-2 text-xs text-[#475569] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={consent152fz}
                onChange={(e) => setConsent152fz(e.target.checked)}
                className="mt-0.5 accent-[#d97706]"
              />
              <span>
                Согласен на обработку контактных данных для выставления счета и
                исполнения заказа в соответствии с{" "}
                <a
                  href="/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1d4ed8] underline hover:text-blue-800"
                >
                  Политикой 152-ФЗ РФ
                </a>
                .
              </span>
            </label>

            {error && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !consent152fz}
              className="w-full py-2.5 rounded-lg bg-[#16a34a] hover:bg-emerald-700 disabled:bg-slate-300 text-white font-semibold transition-colors"
            >
              {submitting ? "Формируем заявку..." : "Отправить заявку на счет с НДС"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
