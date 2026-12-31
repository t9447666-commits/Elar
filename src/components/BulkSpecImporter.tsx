"use client";

import React, { useState } from "react";
import { reachYmGoal } from "@/lib/analytics/ym";
import { fetchWithShield } from "@/lib/security/fetch-with-shield";
import { getMessengerLinks } from "@/lib/integrations/messengers";
import type { PublicProductDTO } from "@/lib/db/public-queries";
import type {
  MatchedSpecItem,
  SpecMatchSummary,
} from "@/lib/matcher/spec-matcher";

interface BulkSpecImporterProps {
  onImportToOrder: (
    entries: Array<{ product: PublicProductDTO; pieces: number }>
  ) => void;
}

const SAMPLE_SPEC = `1. Болт М12х50 DIN 933 8.8 цб - 500 шт
2. Болт М20х120 ГОСТ Р 52644-2006 10.9 — 60 кг
Гайка М12 DIN 934 оц\t1500\tшт.
Шайба плоская М12 DIN 125 цинк; 25; кг
Болт М12х50 DIN 933 нерж А2-70 - 300 шт
Винт М8х30 DIN 912 8.8 - 1000 шт`;

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

function getEffectivePiecePrice(p: PublicProductDTO): number {
  return p.pricePerPieceRub > 0
    ? p.pricePerPieceRub
    : p.pricePerPackRub / Math.max(1, p.packPieces || 1);
}

function getEffectivePieceWeightKg(p: PublicProductDTO): number {
  if (p.pieceWeightKg > 0) return p.pieceWeightKg;
  if (p.weightPer1000Kg > 0) return p.weightPer1000Kg / 1000;
  if (p.packWeightKg > 0) return p.packWeightKg / Math.max(1, p.packPieces || 1);
  return 0;
}

export default function BulkSpecImporter({
  onImportToOrder,
}: BulkSpecImporterProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SpecMatchSummary | null>(null);
  const [pieceOverrides, setPieceOverrides] = useState<Record<number, number>>({});
  const [productOverrides, setProductOverrides] = useState<
    Record<number, PublicProductDTO>
  >({});
  const [importedBanner, setImportedBanner] = useState(false);

  async function handleMatch() {
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    setImportedBanner(false);
    try {
      const res = await fetchWithShield("/api/catalog/match-spec", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json()) as SpecMatchSummary & { error?: string };
      if (!res.ok) {
        setError(data.error || "Ошибка распознавания спецификации");
        return;
      }
      setResult(data);
      setPieceOverrides({});
      setProductOverrides({});
      reachYmGoal("spec_import", { itemsCount: data.items?.length ?? 0 });
    } catch {
      setError("Сетевая ошибка при распознавании списка");
    } finally {
      setLoading(false);
    }
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const lowerName = file.name.toLowerCase();
    if (lowerName.endsWith(".xlsx") || lowerName.endsWith(".xls")) {
      try {
        const XLSX = await import("xlsx");
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: "array" });
        const firstSheet = wb.SheetNames[0];
        if (firstSheet) {
          const rows = XLSX.utils.sheet_to_json<unknown[]>(
            wb.Sheets[firstSheet],
            { header: 1 }
          );
          const lines = rows
            .map((r) =>
              Array.isArray(r)
                ? r
                    .map((cell) => String(cell ?? "").trim())
                    .filter(Boolean)
                    .join(" ")
                : ""
            )
            .filter(Boolean);
          setText(lines.join("\n"));
          setImportedBanner(false);
        }
      } catch {
        setError("Не удалось прочитать Excel-файл (.xlsx / .xls)");
      }
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      setText(content);
      setImportedBanner(false);
    };
    reader.readAsText(file, "UTF-8");
  }

  function getActiveProduct(item: MatchedSpecItem): PublicProductDTO | null {
    return productOverrides[item.lineNumber] ?? item.matchedProduct;
  }

  function getActivePieces(item: MatchedSpecItem): number {
    return pieceOverrides[item.lineNumber] ?? item.resultingPieces;
  }

  function handleSendAllToOrder() {
    if (!result) return;
    const entries: Array<{ product: PublicProductDTO; pieces: number }> = [];
    for (const item of result.items) {
      const prod = getActiveProduct(item);
      const pieces = getActivePieces(item);
      if (prod && pieces > 0) {
        entries.push({ product: prod, pieces });
      }
    }
    if (entries.length > 0) {
      onImportToOrder(entries);
      setImportedBanner(true);
    }
  }

  const computedTotals = React.useMemo(() => {
    if (!result) return { pieces: 0, weightKg: 0, rub: 0, count: 0 };
    let pieces = 0;
    let weightKg = 0;
    let rub = 0;
    let count = 0;
    for (const item of result.items) {
      const prod = productOverrides[item.lineNumber] ?? item.matchedProduct;
      const pcs = pieceOverrides[item.lineNumber] ?? item.resultingPieces;
      if (prod && pcs > 0) {
        count += 1;
        pieces += pcs;
        weightKg += getEffectivePieceWeightKg(prod) * pcs;
        rub += getEffectivePiecePrice(prod) * pcs;
      }
    }
    return {
      pieces,
      weightKg: Math.round(weightKg * 100) / 100,
      rub: Math.round(rub * 100) / 100,
      count,
    };
  }, [result, pieceOverrides, productOverrides]);

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-white border border-[#e2e8f0] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#0f172a]">
              Умный импорт заявки (вставьте из Excel, сметы или загрузите CSV/TXT)
            </h2>
            <p className="text-xs text-[#475569] mt-0.5">
              Автоматически распознает ГОСТ / DIN / ISO, размеры, прочность и рассчитает заказ в штуках с весом партии для ТК.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setText(SAMPLE_SPEC);
                setImportedBanner(false);
              }}
              className="px-2.5 py-1.5 rounded text-xs font-mono bg-slate-100 hover:bg-slate-200 text-[#0f172a] border border-[#e2e8f0]"
            >
              Вставить пример
            </button>
            <label className="px-2.5 py-1.5 rounded text-xs font-mono bg-blue-50 hover:bg-blue-100 text-[#1d4ed8] border border-blue-200 cursor-pointer">
              Загрузить Excel / CSV
              <input
                type="file"
                accept=".xlsx,.xls,.csv,.tsv,.txt"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder={`Вставьте строки прямо из Excel или списка, например:\nБолт М12х50 DIN 933 8.8 цб - 500 шт\nГайка М12 DIN 934\t1500\tшт\nШайба 12 DIN 125; 25; кг`}
          className="w-full rounded-md border border-slate-300 focus:border-[#d97706] focus:outline-none p-3 font-mono text-xs sm:text-sm text-[#0f172a] bg-[#f8fafc]"
        />

        {error && (
          <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-mono text-[#475569]">
            До 150 позиций за раз · Либо скиньте файл в{" "}
            <a
              href={getMessengerLinks("Здравствуйте! Отправляю спецификацию на расчет.", "spec").telegram}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#1d4ed8] hover:underline"
            >
              Telegram
            </a>
            {" / "}
            <a
              href={getMessengerLinks("Здравствуйте! Отправляю спецификацию на расчет.").whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#16a34a] hover:underline"
            >
              WhatsApp
            </a>
            {" / "}
            <a
              href={getMessengerLinks("Здравствуйте! Отправляю спецификацию на расчет.").max}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-700 hover:underline"
            >
              MAX
            </a>
          </div>
          <button
            type="button"
            disabled={loading || !text.trim()}
            onClick={handleMatch}
            className="px-4 py-2 rounded-md bg-[#d97706] hover:bg-[#b45309] disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold transition-colors shadow-sm"
          >
            {loading ? "Распознаем номенклатуру..." : "Подобрать позиции →"}
          </button>
        </div>
      </div>

      {/* Результаты разбора */}
      {result && (
        <div className="rounded-lg bg-white border border-[#e2e8f0] overflow-hidden">
          <div className="bg-[#0f172a] text-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                Точно: {result.exactCount}
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                Аналоги: {result.analogCount}
              </span>
              {result.notFoundCount > 0 && (
                <span className="px-2 py-0.5 rounded bg-red-500/20 text-red-300">
                  Не найдено: {result.notFoundCount}
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs sm:text-sm tabular-nums">
                Итого: <strong>{formatRub(computedTotals.rub)} ₽</strong> (
                {computedTotals.pieces.toLocaleString("ru-RU")} шт. · {computedTotals.weightKg} кг)
              </span>
              <button
                type="button"
                disabled={computedTotals.count === 0}
                onClick={handleSendAllToOrder}
                className="px-3.5 py-1.5 rounded bg-[#16a34a] hover:bg-emerald-700 disabled:bg-slate-700 text-white text-xs font-semibold transition-colors"
              >
                Добавить всё в заказ ({computedTotals.count})
              </button>
            </div>
          </div>

          {importedBanner && (
            <div className="px-4 py-2 bg-emerald-50 border-b border-emerald-200 text-xs text-emerald-800 font-medium">
              ✅ Подобранные позиции добавлены в «Ваш заказ»!
            </div>
          )}

          <div className="divide-y divide-[#e2e8f0]">
            {result.items.map((item) => {
              const activeProd = getActiveProduct(item);
              const activePieces = getActivePieces(item);
              const badgeColor =
                item.confidence === "EXACT"
                  ? "bg-emerald-100 text-emerald-800"
                  : item.confidence === "ANALOG"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-red-100 text-red-800";
              const badgeLabel =
                item.confidence === "EXACT"
                  ? "ТОЧНО"
                  : item.confidence === "ANALOG"
                    ? "АНАЛОГ"
                    : "НЕТ В БАЗЕ";

              const piecePrice = activeProd ? getEffectivePiecePrice(activeProd) : 0;
              const lineWeight = activeProd
                ? Math.round(getEffectivePieceWeightKg(activeProd) * activePieces * 100) / 100
                : 0;

              return (
                <div
                  key={item.lineNumber}
                  className="p-3.5 space-y-2 hover:bg-slate-50/70"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
                        <span className="text-[#475569]">
                          #{item.lineNumber}
                        </span>
                        <span className={`px-1.5 py-0.5 rounded font-bold ${badgeColor}`}>
                          {badgeLabel}
                        </span>
                        <span className="text-[#475569] truncate">
                          Запрос: «{item.rawLine}»
                        </span>
                      </div>

                      {activeProd ? (
                        <div>
                          <div className="font-semibold text-sm text-[#0f172a]">
                            {activeProd.name}{" "}
                            <span className="font-mono text-xs text-[#475569]">
                              (#{activeProd.sku})
                            </span>
                          </div>
                          <div className="text-xs font-mono text-[#475569] mt-0.5">
                            Цена: {formatRub(piecePrice)} ₽ / шт.
                            {activeProd.lomonosovQty > 0
                              ? ` · Склад Ломоносов/Петергоф: ${activeProd.lomonosovQty.toLocaleString("ru-RU")} шт.`
                              : activeProd.remoteInStock
                                ? ` · Удалённый склад: ${activeProd.remoteStockLabel || "в наличии"}`
                                : ""}
                            {item.note && (
                              <span className="ml-2 text-amber-700 font-sans">
                                ({item.note})
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-red-700">{item.note}</div>
                      )}
                    </div>

                    {activeProd && (
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="inline-flex items-center rounded border border-slate-300 bg-white">
                          <button
                            type="button"
                            onClick={() =>
                              setPieceOverrides((prev) => ({
                                ...prev,
                                [item.lineNumber]: Math.max(0, activePieces - 100),
                              }))
                            }
                            className="px-2 py-1 font-mono font-bold text-[#0f172a] hover:bg-slate-100"
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min={0}
                            value={activePieces}
                            onChange={(e) => {
                              const v = Number.parseInt(e.target.value, 10);
                              setPieceOverrides((prev) => ({
                                ...prev,
                                [item.lineNumber]: Number.isFinite(v) && v >= 0 ? v : 0,
                              }));
                            }}
                            className="w-20 text-center py-1 font-mono text-xs font-bold tabular-nums focus:outline-none"
                          />
                          <span className="pr-2 font-mono text-[11px] text-[#475569]">
                            шт.
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setPieceOverrides((prev) => ({
                                ...prev,
                                [item.lineNumber]: activePieces + 100,
                              }))
                            }
                            className="px-2 py-1 font-mono font-bold text-[#0f172a] hover:bg-slate-100"
                          >
                            +
                          </button>
                        </div>

                        <div className="text-right font-mono text-xs tabular-nums min-w-[96px]">
                          <div className="font-bold text-[#0f172a]">
                            {formatRub(piecePrice * activePieces)} ₽
                          </div>
                          <div className="text-[11px] text-[#475569]">
                            {lineWeight > 0 ? `${lineWeight} кг` : `${activePieces.toLocaleString("ru-RU")} шт.`}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Альтернативы / замены */}
                  {item.alternatives.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-[#475569]">
                        Замены:
                      </span>
                      {item.alternatives.map((alt) => (
                        <button
                          key={alt.sku}
                          type="button"
                          onClick={() =>
                            setProductOverrides((prev) => ({
                              ...prev,
                              [item.lineNumber]: alt,
                            }))
                          }
                          className={`px-2 py-0.5 rounded text-[11px] font-mono border transition-colors ${
                            activeProd?.sku === alt.sku
                              ? "bg-[#1d4ed8] text-white border-[#1d4ed8]"
                              : "bg-slate-100 hover:bg-slate-200 text-[#0f172a] border-[#e2e8f0]"
                          }`}
                        >
                          {alt.standardCode ?? `#${alt.sku}`} ·{" "}
                          {formatRub(getEffectivePiecePrice(alt))} ₽/шт
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
