"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import CheckoutModal from "./CheckoutModal";
import {
  pushEcomAdd,
  pushEcomDetail,
  reachYmGoal,
} from "@/lib/analytics/ym";
import type { PublicProductDTO } from "@/lib/db/public-queries";

const PALLET_STORAGE_KEY = "elar_pallet_v1";
const MIN_ORDER_RUB = 30000;

interface StoredCartItem {
  product: PublicProductDTO;
  packs: number;
}

function readStoredCart(): Record<string, StoredCartItem> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(PALLET_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredCartItem>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeStoredCart(cart: Record<string, StoredCartItem>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PALLET_STORAGE_KEY, JSON.stringify(cart));
  } catch {
    // ignore storage quota errors
  }
}

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export default function ProductPurchaseBox({
  product,
}: {
  product: PublicProductDTO;
}) {
  const minPacksForOrder = Math.max(
    1,
    Math.ceil(MIN_ORDER_RUB / Math.max(1, product.pricePerPackRub))
  );
  const [packs, setPacks] = useState<number>(1);
  const [cart, setCart] = useState<Record<string, StoredCartItem>>({});
  const [addedToast, setAddedToast] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setCart(readStoredCart());
    });
    const piecePrice =
      product.pricePerPieceRub > 0
        ? product.pricePerPieceRub
        : product.pricePerPackRub / Math.max(1, product.packPieces || 1);
    pushEcomDetail({
      id: product.sku,
      name: product.name,
      price: piecePrice,
      category: product.categoryName || "Крепеж и метизы",
      variant: product.standardCode || undefined,
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [product]);

  const cartSummary = useMemo(() => {
    const items = Object.values(cart);
    let totalRub = 0;
    let totalWeightKg = 0;
    let totalPacks = 0;
    for (const item of items) {
      totalRub += item.product.pricePerPackRub * item.packs;
      totalWeightKg += item.product.packWeightKg * item.packs;
      totalPacks += item.packs;
    }
    return {
      items,
      totalRub,
      totalWeightKg,
      totalPacks,
      isReady: totalRub >= MIN_ORDER_RUB,
      missingRub: Math.max(0, MIN_ORDER_RUB - totalRub),
    };
  }, [cart]);

  const lineRub = product.pricePerPackRub * packs;
  const linePieces = product.packPieces * packs;
  const lineWeightKg = product.packWeightKg * packs;

  function handleAddToPallet(openCheckoutAfter = false) {
    const safePacks = Math.max(1, Math.floor(packs || 1));
    const current = readStoredCart();
    const existing = current[product.sku];

    // Если пользователь уже нажал «+ В паллету» и теперь жмёт «Запросить счет по ИНН»,
    // не удваиваем количество товара — сразу открываем оформление с текущей паллетой.
    if (openCheckoutAfter && existing && existing.packs > 0) {
      const currentTotal = Object.values(current).reduce(
        (acc, it) => acc + it.product.pricePerPackRub * it.packs,
        0
      );
      if (currentTotal >= MIN_ORDER_RUB) {
        reachYmGoal("checkout_open", {
          totalRub: Math.round(currentTotal),
          source: "product_page",
        });
        setCart(current);
        setCheckoutOpen(true);
        return;
      }
    }

    const nextCart: Record<string, StoredCartItem> = {
      ...current,
      [product.sku]: {
        product,
        packs: (existing?.packs ?? 0) + safePacks,
      },
    };
    writeStoredCart(nextCart);
    setCart(nextCart);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2500);

    reachYmGoal("add_to_pallet", {
      sku: product.sku,
      packs: safePacks,
      sumRub: Math.round(product.pricePerPackRub * safePacks),
      source: "product_page",
    });
    pushEcomAdd(
      {
        id: product.sku,
        name: product.name,
        price:
          product.pricePerPieceRub > 0
            ? product.pricePerPieceRub
            : product.pricePerPackRub / Math.max(1, product.packPieces || 1),
        category: product.categoryName || "Крепеж и метизы",
        variant: product.standardCode || undefined,
      },
      safePacks * Math.max(1, product.packPieces || 1)
    );

    if (openCheckoutAfter) {
      const nextTotal = Object.values(nextCart).reduce(
        (acc, it) => acc + it.product.pricePerPackRub * it.packs,
        0
      );
      if (nextTotal >= MIN_ORDER_RUB) {
        reachYmGoal("checkout_open", {
          totalRub: Math.round(nextTotal),
          source: "product_page",
        });
        setCheckoutOpen(true);
      }
    }
  }

  return (
    <div className="space-y-3">
      <div className="rounded-lg bg-[#f8fafc] border border-[#e2e8f0] p-4 space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-mono text-[#475569]">
              ЦЕНА ЗА 1 ШТУКУ (С НДС 22%)
            </div>
            <div className="text-2xl sm:text-3xl font-bold font-mono tabular-nums text-[#0f172a]">
              {formatRub(product.pricePerPieceRub)} ₽{" "}
              <span className="text-sm font-normal text-[#475569]">/ шт.</span>
            </div>
            <div className="text-xs font-mono text-[#475569] mt-1 tabular-nums">
              Заводская тара: {product.packPieces} шт. (
              {formatRub(product.pricePerPackRub)} ₽)
              {product.pricePerKgRub > 0
                ? ` · ${product.pricePerKgRub.toFixed(0)} ₽/кг`
                : ""}
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {product.lomonosovQty > 0 && (
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-xs">
                  Склад Ломоносов:{" "}
                  {product.lomonosovQty.toLocaleString("ru-RU")} шт.
                </span>
              )}
              {product.remoteInStock && (
                <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 font-mono text-xs">
                  Удаленный склад: в наличии (1–3 дн.)
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <label className="text-[11px] font-mono text-[#475569]">
              Количество упаковок (мин. партия 30 000 ₽)
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPacks((p) => Math.max(1, p - 1))}
                className="w-8 h-9 rounded border border-slate-300 bg-white hover:bg-slate-100 font-mono font-bold text-sm"
                aria-label="Уменьшить количество упаковок"
              >
                −
              </button>
              <input
                type="number"
                min={1}
                max={99999}
                value={packs}
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value, 10);
                  setPacks(Number.isFinite(val) && val > 0 ? val : 1);
                }}
                className="w-20 h-9 rounded border border-slate-300 bg-white text-center font-mono text-sm font-semibold tabular-nums"
              />
              <button
                type="button"
                onClick={() => setPacks((p) => p + 1)}
                className="w-8 h-9 rounded border border-slate-300 bg-white hover:bg-slate-100 font-mono font-bold text-sm"
                aria-label="Увеличить количество упаковок"
              >
                +
              </button>
              {minPacksForOrder > 1 && packs !== minPacksForOrder && (
                <button
                  type="button"
                  onClick={() => setPacks(minPacksForOrder)}
                  className="px-2 h-9 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-mono text-[11px] font-semibold"
                >
                  На 30 000 ₽ ({minPacksForOrder} уп.)
                </button>
              )}
            </div>
            <div className="text-xs font-mono text-[#0f172a] tabular-nums">
              Итого: <strong>{formatRub(lineRub)} ₽</strong> ({linePieces.toLocaleString("ru-RU")} шт.
              {lineWeightKg > 0 ? ` · ${lineWeightKg.toFixed(1)} кг` : ""})
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={() => handleAddToPallet(true)}
            className="px-4 py-2.5 rounded-lg bg-[#16a34a] hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {(cart[product.sku]?.packs ?? 0) > 0 && cartSummary.isReady
              ? "Запросить счет по ИНН →"
              : lineRub + cartSummary.totalRub >= MIN_ORDER_RUB
                ? "Запросить счет по ИНН →"
                : "Добавить в паллету →"}
          </button>

          <button
            type="button"
            onClick={() => handleAddToPallet(false)}
            className="px-4 py-2.5 rounded-lg bg-[#0f172a] hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {addedToast ? "✓ Добавлено в паллету" : "+ В паллету"}
          </button>

          <Link
            href={`/?q=${encodeURIComponent(product.standardCode || product.sku)}`}
            className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#0f172a] text-sm font-medium transition-colors"
          >
            Подобрать размеры в терминале →
          </Link>
        </div>

        {cartSummary.totalPacks > 0 && (
          <div className="rounded-md bg-slate-900 text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div>
              В паллете: <strong>{cartSummary.totalPacks} уп.</strong> на{" "}
              <strong className="text-amber-400">
                {formatRub(cartSummary.totalRub)} ₽
              </strong>
              {!cartSummary.isReady && (
                <span className="text-slate-300">
                  {" "}
                  (до минимума 30 000 ₽: ещё {formatRub(cartSummary.missingRub)} ₽)
                </span>
              )}
            </div>
            {cartSummary.isReady ? (
              <button
                type="button"
                onClick={() => {
                  reachYmGoal("checkout_open", {
                    totalRub: Math.round(cartSummary.totalRub),
                    source: "product_page_bar",
                  });
                  setCheckoutOpen(true);
                }}
                className="px-3 py-1 rounded bg-[#16a34a] hover:bg-emerald-700 text-white font-semibold cursor-pointer"
              >
                Оформить счет →
              </button>
            ) : (
              <Link
                href="/"
                className="px-3 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-semibold"
              >
                Дособрать в каталоге →
              </Link>
            )}
          </div>
        )}
      </div>

      {checkoutOpen && (
        <CheckoutModal
          items={cartSummary.items}
          totalRub={cartSummary.totalRub}
          totalWeightKg={cartSummary.totalWeightKg}
          onClose={() => setCheckoutOpen(false)}
          onSuccessClearCart={() => {
            writeStoredCart({});
            setCart({});
          }}
        />
      )}
    </div>
  );
}
