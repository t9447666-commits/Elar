"use client";

import React, { useEffect, useState } from "react";
import { fetchWithShield } from "@/lib/security/fetch-with-shield";
import type {
  PublicProductDTO,
  SizeMatrixDTO,
} from "@/lib/db/public-queries";

interface SizeMatrixGridProps {
  categorySlug: string;
  highStrengthOnly: boolean;
  cartQuantities: Record<string, number>;
  onAddPieces: (product: PublicProductDTO, deltaPieces?: number) => void;
  onSelectForAnalogs: (product: PublicProductDTO) => void;
}

type DisplayUnit = "piece" | "kg";

function getRecommendedStepPieces(p: PublicProductDTO): number {
  const price =
    p.pricePerPieceRub > 0
      ? p.pricePerPieceRub
      : p.pricePerPackRub / Math.max(1, p.packPieces || 1);
  if (price >= 100) return 10;
  if (price >= 15) return 50;
  return 100;
}

function formatPieceRub(price: number): string {
  if (price > 0 && price < 1) {
    return `${price.toFixed(2).replace(".", ",")} ₽`;
  }
  return `${price.toFixed(2).replace(".", ",")} ₽`;
}

export default function SizeMatrixGrid({
  categorySlug,
  highStrengthOnly,
  cartQuantities,
  onAddPieces,
  onSelectForAnalogs,
}: SizeMatrixGridProps) {
  const [standardCode, setStandardCode] = useState("all");
  const [displayUnit, setDisplayUnit] = useState<DisplayUnit>("piece");
  const [matrix, setMatrix] = useState<SizeMatrixDTO | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedCellProducts, setSelectedCellProducts] = useState<
    PublicProductDTO[]
  >([]);
  const [selectedCellLabel, setSelectedCellLabel] = useState<string>("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      try {
        const sp = new URLSearchParams();
        if (categorySlug !== "all") sp.set("category", categorySlug);
        if (standardCode !== "all") sp.set("standard", standardCode);
        if (highStrengthOnly) sp.set("hs", "1");

        const res = await fetchWithShield(`/api/catalog/matrix?${sp.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as SizeMatrixDTO;
          setMatrix(data);
        }
      } catch {
        // Игнорируем отмену
      } finally {
        setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [categorySlug, standardCode, highStrengthOnly]);

  function formatCellPrice(p: PublicProductDTO): string {
    if (displayUnit === "kg") {
      return p.pricePerKgRub > 0 ? `${p.pricePerKgRub.toFixed(0)} ₽` : "—";
    }
    return formatPieceRub(p.pricePerPieceRub);
  }

  return (
    <div className="space-y-3">
      {/* Панель управления Шахматкой */}
      <div className="rounded-lg bg-white border border-[#e2e8f0] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-[#0f172a]">
            Шахматка размеров (Диаметр × Длина)
          </div>

          <div className="inline-flex rounded-md bg-slate-100 p-0.5 text-xs font-mono">
            {(
              [
                { id: "piece", label: "₽ / шт." },
                { id: "kg", label: "₽ / кг" },
              ] as const
            ).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setDisplayUnit(u.id)}
                className={`px-2.5 py-1 rounded transition-colors ${
                  displayUnit === u.id
                    ? "bg-[#0f172a] text-white font-semibold"
                    : "text-[#475569] hover:text-[#0f172a]"
                }`}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>

        {/* Фильтр стандартов */}
        {matrix && matrix.availableStandards.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setStandardCode("all")}
              className={`shrink-0 px-2.5 py-1 rounded text-xs font-mono border ${
                standardCode === "all"
                  ? "bg-[#1d4ed8] text-white border-[#1d4ed8]"
                  : "bg-slate-50 text-[#475569] border-[#e2e8f0] hover:border-slate-400"
              }`}
            >
              Все стандарты
            </button>
            {matrix.availableStandards.map((st) => (
              <button
                key={st.code}
                type="button"
                onClick={() => setStandardCode(st.code)}
                className={`shrink-0 px-2.5 py-1 rounded text-xs font-mono border ${
                  standardCode === st.code
                    ? "bg-[#1d4ed8] text-white border-[#1d4ed8]"
                    : "bg-slate-50 text-[#475569] border-[#e2e8f0] hover:border-slate-400"
                }`}
              >
                {st.code}{" "}
                <span className="opacity-70">({st.count})</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Сетка Диаметр x Длина */}
      {loading ? (
        <div className="rounded-lg bg-white border border-[#e2e8f0] p-8 text-center font-mono text-xs text-[#475569]">
          Построение шахматки размеров...
        </div>
      ) : !matrix || matrix.diameters.length === 0 ? (
        <div className="rounded-lg bg-white border border-[#e2e8f0] p-8 text-center text-xs text-[#475569]">
          Для этой группы нет позиций с заданным диаметром и длиной. Выберите «Болты», «Винты» или «Все группы».
        </div>
      ) : (
        <div className="rounded-lg bg-white border border-[#e2e8f0] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs font-mono">
              <thead>
                <tr className="bg-[#0f172a] text-white">
                  <th className="sticky left-0 z-10 bg-[#0f172a] px-3 py-2 text-left border-b border-r border-slate-700 whitespace-nowrap">
                    Ø \ L (мм)
                  </th>
                  {matrix.lengths.map((len) => (
                    <th
                      key={len}
                      className="px-2.5 py-2 text-center border-b border-slate-800 whitespace-nowrap tabular-nums"
                    >
                      {len}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrix.diameters.map((dia) => (
                  <tr key={dia} className="hover:bg-slate-50">
                    <td className="sticky left-0 z-10 bg-slate-100 px-3 py-2 font-bold text-[#0f172a] border-b border-r border-[#e2e8f0] whitespace-nowrap">
                      {dia}
                    </td>
                    {matrix.lengths.map((len) => {
                      const key = `${dia}|${len}`;
                      const cellItems = matrix.cells[key];
                      if (!cellItems || cellItems.length === 0) {
                        return (
                          <td
                            key={key}
                            className="px-2 py-2 text-center text-slate-300 border-b border-r border-slate-100"
                          >
                            ·
                          </td>
                        );
                      }

                      const primary = cellItems[0];
                      const stepPcs = getRecommendedStepPieces(primary);
                      const piecesInCart = cellItems.reduce(
                        (sum, item) => sum + (cartQuantities[item.sku] ?? 0),
                        0
                      );

                      return (
                        <td
                          key={key}
                          className="p-1 border-b border-r border-slate-100 text-center"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onSelectForAnalogs(primary);
                              if (cellItems.length === 1) {
                                onAddPieces(primary, stepPcs);
                              } else {
                                setSelectedCellProducts(cellItems);
                                setSelectedCellLabel(`${dia} × ${len} мм`);
                              }
                            }}
                            title={`${primary.name} — ${formatPieceRub(primary.pricePerPieceRub)} / шт.`}
                            className={`w-full px-2 py-1.5 rounded transition-colors tabular-nums ${
                              piecesInCart > 0
                                ? "bg-amber-500 text-white font-bold shadow-sm"
                                : "bg-blue-50 hover:bg-amber-100 text-[#0f172a] border border-blue-200 hover:border-amber-400"
                            }`}
                          >
                            <div className="leading-none">
                              {formatCellPrice(primary)}
                            </div>
                            <div className="text-[9px] opacity-80 mt-0.5">
                              {piecesInCart > 0
                                ? `${piecesInCart.toLocaleString("ru-RU")} шт.`
                                : cellItems.length > 1
                                  ? `${cellItems.length} вар.`
                                  : `+${stepPcs} шт`}
                            </div>
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-3 py-2 bg-slate-50 border-t border-[#e2e8f0] text-[11px] text-[#475569] flex flex-wrap justify-between gap-2">
            <span>
              Клик по ячейке с 1 вариантом добавляет позицию в «Ваш заказ» (количество в штуках можно изменить вручную).
            </span>
            <span className="font-mono">
              Показано до 600 типоразмеров · Цены за 1 шт. с НДС 22%
            </span>
          </div>
        </div>
      )}

      {/* Выбор вариантов при клике на ячейку с несколькими покрытиями/классами прочности */}
      {selectedCellProducts.length > 1 && (
        <div className="rounded-lg bg-white border border-[#1d4ed8] p-3.5 space-y-2 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold font-mono text-[#0f172a]">
              Варианты для размера {selectedCellLabel}
            </div>
            <button
              type="button"
              onClick={() => setSelectedCellProducts([])}
              className="text-xs text-[#475569] hover:text-[#0f172a]"
            >
              Закрыть ✕
            </button>
          </div>
          <div className="space-y-1.5">
            {selectedCellProducts.map((item) => {
              const step = getRecommendedStepPieces(item);
              return (
                <div
                  key={item.sku}
                  className="flex flex-wrap items-center justify-between gap-2 p-2 rounded bg-[#f8fafc] border border-[#e2e8f0] text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-[#0f172a]">{item.name}</div>
                    <div className="font-mono text-[11px] text-[#475569]">
                      #{item.sku}
                      {item.strengthClass ? ` · кл. ${item.strengthClass}` : ""}
                      {item.lomonosovQty > 0
                        ? ` · Ломоносов/Петергоф: ${item.lomonosovQty.toLocaleString("ru-RU")} шт.`
                        : item.remoteInStock
                          ? ` · Удалённый склад: ${item.remoteStockLabel || "в наличии"}`
                          : ""}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold tabular-nums">
                      {formatPieceRub(item.pricePerPieceRub)} / шт.
                    </span>
                    <button
                      type="button"
                      onClick={() => onAddPieces(item, step)}
                      className="px-2.5 py-1 rounded bg-[#d97706] hover:bg-[#b45309] text-white font-semibold"
                    >
                      +{step} шт.
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
