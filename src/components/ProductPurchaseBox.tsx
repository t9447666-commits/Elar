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

const ORDER_STORAGE_KEY = "elar_order_pieces_v2";
const LEGACY_PALLET_KEY = "elar_pallet_v1";
const MIN_ORDER_RUB = 30000;

interface StoredCartItem {
  product: PublicProductDTO;
  pieces: number;
}

function getPiecePrice(p: PublicProductDTO): number {
  return p.pricePerPieceRub > 0
    ? p.pricePerPieceRub
    : p.pricePerPackRub / Math.max(1, p.packPieces || 1);
}

function getPieceWeightKg(p: PublicProductDTO): number {
  if (p.pieceWeightKg > 0) return p.pieceWeightKg;
  if (p.weightPer1000Kg > 0) return p.weightPer1000Kg / 1000;
  if (p.packWeightKg > 0) return p.packWeightKg / Math.max(1, p.packPieces || 1);
  return 0;
}

function readStoredCart(): Record<string, StoredCartItem> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(ORDER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, StoredCartItem>;
      if (parsed && typeof parsed === "object") return parsed;
    }
    const legacyRaw = window.localStorage.getItem(LEGACY_PALLET_KEY);
    if (legacyRaw) {
      const legacy = JSON.parse(legacyRaw) as Record<
        string,
        { product: PublicProductDTO; packs?: number; pieces?: number }
      >;
      if (legacy && typeof legacy === "object") {
        const migrated: Record<string, StoredCartItem> = {};
        for (const [k, v] of Object.entries(legacy)) {
          if (!v?.product) continue;
          const pcs =
            typeof v.pieces === "number" && v.pieces > 0
              ? v.pieces
              : Math.max(1, (v.packs ?? 1) * Math.max(1, v.product.packPieces || 1));
          migrated[k] = { product: v.product, pieces: pcs };
        }
        window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(migrated));
        return migrated;
      }
    }
    return {};
  } catch {
    return {};
  }
}

function writeStoredCart(cart: Record<string, StoredCartItem>): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(cart));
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
  const piecePrice = getPiecePrice(product);
  const pieceWeightKg = getPieceWeightKg(product);
  const defaultPieces = piecePrice >= 100 ? 10 : piecePrice >= 15 ? 50 : 100;
  const minPiecesForOrder = Math.max(
    1,
    Math.ceil(MIN_ORDER_RUB / Math.max(0.01, piecePrice))
  );

  const [pieces, setPieces] = useState<number>(defaultPieces);
  const [cart, setCart] = useState<Record<string, StoredCartItem>>({});
  const [addedToast, setAddedToast] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setCart(readStoredCart());
    });
    pushEcomDetail({
      id: product.sku,
      name: product.name,
      price: piecePrice,
      category: product.categoryName || "Крепеж и метизы",
      variant: product.standardCode || undefined,
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [product, piecePrice]);

  const cartSummary = useMemo(() => {
    const items = Object.values(cart);
    let totalRub = 0;
    let totalWeightKg = 0;
    let totalPieces = 0;
    for (const item of items) {
      totalRub += getPiecePrice(item.product) * item.pieces;
      totalWeightKg += getPieceWeightKg(item.product) * item.pieces;
      totalPieces += item.pieces;
    }
    return {
      items,
      totalRub,
      totalWeightKg,
      totalPieces,
      isReady: totalRub >= MIN_ORDER_RUB,
      missingRub: Math.max(0, MIN_ORDER_RUB - totalRub),
    };
  }, [cart]);

  const lineRub = piecePrice * pieces;
  const lineWeightKg = pieceWeightKg * pieces;

  function handleAddToOrder(openCheckoutAfter = false) {
    const safePieces = Math.max(1, Math.floor(pieces || 1));
    const current = readStoredCart();
    const existing = current[product.sku];

    if (openCheckoutAfter && existing && existing.pieces > 0) {
      const currentTotal = Object.values(current).reduce(
        (acc, it) => acc + getPiecePrice(it.product) * it.pieces,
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
        pieces: (existing?.pieces ?? 0) + safePieces,
      },
    };
    writeStoredCart(nextCart);
    setCart(nextCart);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 2500);

    reachYmGoal("add_to_pallet", {
      sku: product.sku,
      pieces: safePieces,
      sumRub: Math.round(piecePrice * safePieces),
      source: "product_page",
    });
    pushEcomAdd(
      {
        id: product.sku,
        name: product.name,
        price: piecePrice,
        category: product.categoryName || "Крепеж и метизы",
        variant: product.standardCode || undefined,
      },
      safePieces
    );

    if (openCheckoutAfter) {
      const nextTotal = Object.values(nextCart).reduce(
        (acc, it) => acc + getPiecePrice(it.product) * it.pieces,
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
              {formatRub(piecePrice)} ₽{" "}
              <span className="text-sm font-normal text-[#475569]">/ шт.</span>
            </div>
            {product.weightPer1000Kg > 0 && (
              <div className="text-xs font-mono text-[#475569] mt-1 tabular-nums">
                Вес 1 000 шт.: {product.weightPer1000Kg} кг
                {product.pricePerKgRub > 0
                  ? ` · Справочно: ${product.pricePerKgRub.toFixed(0)} ₽/кг`
                  : ""}
              </div>
            )}
            <div className="flex flex-wrap gap-2 mt-2">
              {product.lomonosovQty > 0 && (
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-xs font-semibold">
                  Склад Ломоносов / Петергоф:{" "}
                  {product.lomonosovQty.toLocaleString("ru-RU")} шт.
                </span>
              )}
              {product.remoteInStock && (
                <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 font-mono text-xs">
                  Удалённый склад (1–2 дн.):{" "}
                  {product.remoteStockLabel || "в наличии"}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5">
            <label className="text-[11px] font-mono text-[#475569]">
              Количество, шт. (мин. сумма заказа 30 000 ₽)
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPieces((p) => Math.max(1, p - defaultPieces))}
                className="w-8 h-9 rounded border border-slate-300 bg-white hover:bg-slate-100 font-mono font-bold text-sm"
                aria-label="Уменьшить количество штук"
              >
                −
              </button>
              <input
                type="number"
                min={1}
                max={50000000}
                value={pieces}
                onChange={(e) => {
                  const val = Number.parseInt(e.target.value, 10);
                  setPieces(Number.isFinite(val) && val > 0 ? val : 1);
                }}
                className="w-24 h-9 rounded border border-slate-300 bg-white text-center font-mono text-sm font-semibold tabular-nums"
              />
              <button
                type="button"
                onClick={() => setPieces((p) => p + defaultPieces)}
                className="w-8 h-9 rounded border border-slate-300 bg-white hover:bg-slate-100 font-mono font-bold text-sm"
                aria-label="Увеличить количество штук"
              >
                +
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
              {[100, 500, 1000].map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => setPieces((p) => p + step)}
                  className="px-2 py-0.5 rounded bg-white hover:bg-amber-50 border border-slate-200 text-slate-700"
                >
                  +{step} шт
                </button>
              ))}
              {pieces !== minPiecesForOrder && (
                <button
                  type="button"
                  onClick={() => setPieces(minPiecesForOrder)}
                  className="px-2 py-0.5 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold"
                >
                  На 30 000 ₽ ({minPiecesForOrder.toLocaleString("ru-RU")} шт.)
                </button>
              )}
            </div>
            <div className="text-xs font-mono text-[#0f172a] tabular-nums">
              Итого: <strong>{formatRub(lineRub)} ₽</strong> (
              {pieces.toLocaleString("ru-RU")} шт.
              {lineWeightKg > 0 ? ` · ${lineWeightKg.toFixed(1)} кг` : ""})
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={() => handleAddToOrder(true)}
            className="px-4 py-2.5 rounded-lg bg-[#16a34a] hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {(cart[product.sku]?.pieces ?? 0) > 0 && cartSummary.isReady
              ? "Запросить счет по ИНН →"
              : lineRub + cartSummary.totalRub >= MIN_ORDER_RUB
                ? "Запросить счет по ИНН →"
                : "Добавить в заказ →"}
          </button>

          <button
            type="button"
            onClick={() => handleAddToOrder(false)}
            className="px-4 py-2.5 rounded-lg bg-[#0f172a] hover:bg-slate-800 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {addedToast ? "✓ Добавлено в Ваш заказ" : "+ В Ваш заказ"}
          </button>

          <Link
            href={`/?q=${encodeURIComponent(product.standardCode || product.sku)}`}
            className="px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-[#0f172a] text-sm font-medium transition-colors"
          >
            Все размеры в каталоге →
          </Link>
        </div>

        <div className="text-[11px] text-[#475569] leading-relaxed">
          Для заводских позиций с удалённого склада менеджер при выставлении счёта при необходимости согласует кратность стандартной коробки. Самовывоз со склада Ломоносов / Петергоф или доставка по СПб, Москве и всей РФ.
        </div>

        {cartSummary.totalPieces > 0 && (
          <div className="rounded-md bg-slate-900 text-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <div>
              Ваш заказ: <strong>{cartSummary.items.length} поз.</strong> ({cartSummary.totalPieces.toLocaleString("ru-RU")} шт.) на{" "}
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
