"use client";

import Link from "next/link";
import React, { useEffect, useMemo, useState } from "react";
import type { PublicProductDTO } from "@/lib/db/public-queries";
import { fetchWithShield } from "@/lib/security/fetch-with-shield";

const ORDER_STORAGE_KEY = "elar_order_pieces_v2";

interface AssemblyComponent {
  role: string;
  qtyPerNode: number;
  product: PublicProductDTO;
  mismatchNote?: string | null;
}

interface AssemblyResponse {
  engineering: {
    diameter: string;
    gripMm: number;
    requiredMinLengthMm: number;
    recommendedLengthMm: number;
    holeDiameterMm: number;
    pitchMm: number;
    torqueNm: number;
  };
  missingRoles?: string[];
  components: AssemblyComponent[];
}

interface CascadeOptions {
  categories: Array<{ id: number; slug: string; name: string; productCount: number }>;
  standards: string[];
  diameters: string[];
  lengths: number[];
}

function formatWeight1000(w: number): string {
  return w < 10 ? w.toFixed(3) : w.toFixed(2);
}

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

function getPiecePrice(p: PublicProductDTO): number {
  return p.pricePerPieceRub > 0
    ? p.pricePerPieceRub
    : p.pricePerPackRub / Math.max(1, p.packPieces || 1);
}

function getWeightPer1000(p: PublicProductDTO): number {
  if (p.weightPer1000Kg > 0) return p.weightPer1000Kg;
  if (p.pieceWeightKg > 0) return p.pieceWeightKg * 1000;
  if (p.packWeightKg > 0 && p.packPieces > 0) {
    return (p.packWeightKg / p.packPieces) * 1000;
  }
  return 0;
}

function addItemsToLocalOrder(
  entries: Array<{ product: PublicProductDTO; pieces: number }>
) {
  try {
    const raw = window.localStorage.getItem(ORDER_STORAGE_KEY);
    const current = raw
      ? (JSON.parse(raw) as Record<
          string,
          { product: PublicProductDTO; pieces: number }
        >)
      : {};
    for (const { product, pieces } of entries) {
      if (pieces <= 0) continue;
      const prev = current[product.sku]?.pieces ?? 0;
      current[product.sku] = { product, pieces: prev + pieces };
    }
    window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(current));
    return Object.values(current).reduce(
      (sum, it) => sum + getPiecePrice(it.product) * it.pieces,
      0
    );
  } catch {
    return 0;
  }
}

const QUICK_WEIGHT_PRESETS = [
  "DIN 933 М12х50",
  "DIN 934 М12",
  "DIN 125 М12",
  "DIN 912 М10х40",
  "ГОСТ 7798 М16х60",
];

const DIAMETERS = ["M6", "M8", "M10", "M12", "M14", "M16", "M20", "M24", "M30"];

export default function WeightCalculator() {
  const [activeTab, setActiveTab] = useState<"weight" | "assembly">("assembly");

  // --- Вкладка 1: Вес и цена шт <-> кг по живой базе ---
  const [searchQ, setSearchQ] = useState("DIN 933 М12х50");
  const [searchResults, setSearchResults] = useState<PublicProductDTO[]>([]);
  const [selectedProd, setSelectedProd] = useState<PublicProductDTO | null>(null);
  const [manualWeight1000, setManualWeight1000] = useState("52.4");
  const [weightMode, setWeightMode] = useState<"pcs_to_kg" | "kg_to_pcs">(
    "pcs_to_kg"
  );
  const [weightInput, setWeightInput] = useState("1000");

  // Каскадный подбор: Категория -> Стандарт -> Диаметр -> Длина
  const [cascadeCat, setCascadeCat] = useState("all");
  const [cascadeStd, setCascadeStd] = useState("all");
  const [cascadeDia, setCascadeDia] = useState("all");
  const [cascadeLen, setCascadeLen] = useState("all");
  const [cascadeOpts, setCascadeOpts] = useState<CascadeOptions>({
    categories: [],
    standards: [],
    diameters: [],
    lengths: [],
  });

  // --- Вкладка 2: Конструктор болтового узла ---
  const [asmDiameter, setAsmDiameter] = useState("M12");
  const [asmGripMm, setAsmGripMm] = useState("30");
  const [asmBoltStd, setAsmBoltStd] = useState("DIN 933");
  const [asmNutStd, setAsmNutStd] = useState("DIN 934");
  const [asmFinish, setAsmFinish] = useState("zn");
  const [asmStrength, setAsmStrength] = useState("8.8");
  const [asmFlatWashers, setAsmFlatWashers] = useState(2);
  const [asmSpringWasher, setAsmSpringWasher] = useState(true);
  const [asmNodesCount, setAsmNodesCount] = useState("200");
  const [asmResult, setAsmResult] = useState<AssemblyResponse | null>(null);
  const [asmLoading, setAsmLoading] = useState(false);

  const [addedBanner, setAddedBanner] = useState<string | null>(null);

  // Загрузка каскадных опций и позиций при изменении фильтров каскада
  const isCascadeActive =
    cascadeCat !== "all" ||
    cascadeStd !== "all" ||
    cascadeDia !== "all" ||
    cascadeLen !== "all";

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const sp = new URLSearchParams({ mode: "cascade" });
        if (cascadeCat !== "all") sp.set("categorySlug", cascadeCat);
        if (cascadeStd !== "all") sp.set("standardCode", cascadeStd);
        if (cascadeDia !== "all") sp.set("diameter", cascadeDia);
        if (cascadeLen !== "all") sp.set("lengthMm", cascadeLen);

        const res = await fetchWithShield(`/api/catalog/calculator?${sp.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          options?: CascadeOptions;
          items?: PublicProductDTO[];
        };
        if (data.options) setCascadeOpts(data.options);
        if (isCascadeActive && data.items) {
          setSearchResults(data.items);
          setSelectedProd(data.items[0] ?? null);
        }
      } catch {
        // ignore abort
      }
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cascadeCat, cascadeStd, cascadeDia, cascadeLen, isCascadeActive]);

  // Живой поиск позиций для вкладки веса (когда каскад не перекрывает поиск)
  useEffect(() => {
    if (isCascadeActive) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetchWithShield(
          `/api/catalog/calculator?mode=search&q=${encodeURIComponent(searchQ)}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { items?: PublicProductDTO[] };
        if (data.items) {
          setSearchResults(data.items);
          setSelectedProd((prev) => prev ?? data.items![0] ?? null);
        }
      } catch {
        // ignore abort
      }
    }, 200);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQ, isCascadeActive]);

  // Автоматический расчёт болтового узла при изменении параметров
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setAsmLoading(true);
      try {
        const sp = new URLSearchParams({
          mode: "assembly",
          diameter: asmDiameter,
          gripMm: String(Number.parseFloat(asmGripMm) || 30),
          boltStd: asmBoltStd,
          nutStd: asmNutStd,
          finish: asmFinish,
          strength: asmStrength,
          flatWashers: String(asmFlatWashers),
          springWasher: asmSpringWasher ? "1" : "0",
        });
        const res = await fetchWithShield(`/api/catalog/calculator?${sp.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as AssemblyResponse;
        setAsmResult(data);
      } catch {
        // ignore abort
      } finally {
        setAsmLoading(false);
      }
    }, 180);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    asmDiameter,
    asmGripMm,
    asmBoltStd,
    asmNutStd,
    asmFinish,
    asmStrength,
    asmFlatWashers,
    asmSpringWasher,
  ]);

  const effectiveW1000 = useMemo(() => {
    if (selectedProd) {
      const dbW = getWeightPer1000(selectedProd);
      if (dbW > 0) return dbW;
    }
    return Math.max(0.01, Number.parseFloat(manualWeight1000) || 1);
  }, [selectedProd, manualWeight1000]);

  const weightCalc = useMemo(() => {
    const val = Math.max(0, Number.parseFloat(weightInput) || 0);
    const pieces =
      weightMode === "pcs_to_kg"
        ? Math.round(val)
        : Math.max(0, Math.round((val * 1000) / effectiveW1000));
    const kg =
      weightMode === "pcs_to_kg" ? (pieces * effectiveW1000) / 1000 : val;
    const piecePrice = selectedProd ? getPiecePrice(selectedProd) : 0;
    const totalRub = pieces * piecePrice;
    const pricePerKg =
      piecePrice > 0 && effectiveW1000 > 0
        ? (piecePrice * 1000) / effectiveW1000
        : 0;
    return { pieces, kg, piecePrice, totalRub, pricePerKg };
  }, [weightInput, weightMode, effectiveW1000, selectedProd]);

  const nodesQty = Math.max(1, Number.parseInt(asmNodesCount, 10) || 1);

  const assemblyTotals = useMemo(() => {
    if (!asmResult) return { perNodeRub: 0, totalRub: 0, totalWeightKg: 0 };
    let perNodeRub = 0;
    let totalWeightKg = 0;
    for (const c of asmResult.components) {
      const price = getPiecePrice(c.product);
      const w1000 = getWeightPer1000(c.product);
      perNodeRub += price * c.qtyPerNode;
      totalWeightKg += (w1000 / 1000) * c.qtyPerNode * nodesQty;
    }
    return {
      perNodeRub,
      totalRub: perNodeRub * nodesQty,
      totalWeightKg,
    };
  }, [asmResult, nodesQty]);

  function handleAddSingleToOrder() {
    if (!selectedProd || weightCalc.pieces <= 0) return;
    const orderTotal = addItemsToLocalOrder([
      { product: selectedProd, pieces: weightCalc.pieces },
    ]);
    setAddedBanner(
      `Добавлено: ${selectedProd.name} — ${weightCalc.pieces.toLocaleString("ru-RU")} шт. (Ваш заказ: ${formatRub(orderTotal)} ₽)`
    );
  }

  function handleAddAssemblyToOrder() {
    if (!asmResult || asmResult.components.length === 0) return;
    const entries = asmResult.components.map((c) => ({
      product: c.product,
      pieces: c.qtyPerNode * nodesQty,
    }));
    const orderTotal = addItemsToLocalOrder(entries);
    setAddedBanner(
      `Комплект из ${entries.length} поз. (${nodesQty.toLocaleString("ru-RU")} узлов) добавлен в «Ваш заказ» — сумма заказа: ${formatRub(orderTotal)} ₽`
    );
  }

  return (
    <div className="space-y-5">
      {/* Переключатель 2 главных режимов */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => {
            setActiveTab("assembly");
            setAddedBanner(null);
          }}
          className={`p-4 rounded-xl border text-left transition-all ${
            activeTab === "assembly"
              ? "bg-[#0f172a] text-white border-[#0f172a] shadow-md"
              : "bg-white text-[#0f172a] border-slate-200 hover:border-amber-400"
          }`}
        >
          <div className="font-bold text-sm sm:text-base flex items-center justify-between">
            <span>Конструктор болтового узла</span>
            <span className="px-2 py-0.5 rounded bg-amber-500 text-white text-[10px] font-mono">
              ХИТ ДЛЯ СНАБЖЕНЦА
            </span>
          </div>
          <div
            className={`text-xs mt-1 ${
              activeTab === "assembly" ? "text-slate-300" : "text-slate-500"
            }`}
          >
            Толщина металла → длина болта + гайка + шайбы + момент затяжки + смета из базы
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTab("weight");
            setAddedBanner(null);
          }}
          className={`p-4 rounded-xl border text-left transition-all ${
            activeTab === "weight"
              ? "bg-[#0f172a] text-white border-[#0f172a] shadow-md"
              : "bg-white text-[#0f172a] border-slate-200 hover:border-amber-400"
          }`}
        >
          <div className="font-bold text-sm sm:text-base">
            Калькулятор веса и цены (шт ↔ кг)
          </div>
          <div
            className={`text-xs mt-1 ${
              activeTab === "weight" ? "text-slate-300" : "text-slate-500"
            }`}
          >
            Автоподбор веса 1000 шт. и цены с НДС 22% прямо из каталога 15 000+ SKU
          </div>
        </button>
      </div>

      {addedBanner && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-emerald-900">
          <span className="font-medium">✅ {addedBanner}</span>
          <Link
            href="/"
            className="px-4 py-2 rounded-lg bg-[#16a34a] hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            Открыть «Ваш заказ» в каталоге →
          </Link>
        </div>
      )}

      {/* РЕЖИМ 1: КОНСТРУКТОР БОЛТОВОГО УЗЛА */}
      {activeTab === "assembly" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
            <h2 className="font-bold text-base text-[#0f172a]">
              1. Параметры соединения
            </h2>

            {/* Диаметр */}
            <div className="space-y-1.5">
              <div className="text-xs font-mono font-bold text-slate-600 uppercase">
                Диаметр резьбы
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DIAMETERS.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setAsmDiameter(d)}
                    className={`px-2.5 py-1.5 rounded-md font-mono text-xs font-bold border transition-colors ${
                      asmDiameter === d
                        ? "bg-[#d97706] text-white border-[#d97706]"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            {/* Толщина пакета и кол-во узлов */}
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-mono font-bold text-slate-600 uppercase">
                  Толщина пакета (мм)
                </span>
                <input
                  type="number"
                  min={2}
                  max={260}
                  value={asmGripMm}
                  onChange={(e) => setAsmGripMm(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm font-bold"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-mono font-bold text-slate-600 uppercase">
                  Кол-во узлов (шт.)
                </span>
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  value={asmNodesCount}
                  onChange={(e) => setAsmNodesCount(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-sm font-bold"
                />
              </label>
            </div>

            {/* Стандарты болта и гайки */}
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-mono text-slate-600">
                  Стандарт болта
                </span>
                <select
                  value={asmBoltStd}
                  onChange={(e) => setAsmBoltStd(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono text-xs bg-white"
                >
                  <option value="DIN 933">DIN 933 (полная резьба)</option>
                  <option value="DIN 931">DIN 931 (неполная резьба)</option>
                  <option value="ГОСТ 7798-70">ГОСТ 7798-70</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-mono text-slate-600">
                  Стандарт гайки
                </span>
                <select
                  value={asmNutStd}
                  onChange={(e) => setAsmNutStd(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono text-xs bg-white"
                >
                  <option value="DIN 934">DIN 934 (шестигр.)</option>
                  <option value="ГОСТ 5915-70">ГОСТ 5915-70</option>
                  <option value="DIN 985">DIN 985 (самоконтр.)</option>
                </select>
              </label>
            </div>

            {/* Материал/покрытие и прочность */}
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-mono text-slate-600">
                  Материал / покрытие
                </span>
                <select
                  value={asmFinish}
                  onChange={(e) => setAsmFinish(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono text-xs bg-white"
                >
                  <option value="zn">Цинк (Zn)</option>
                  <option value="hdg">Горячий цинк (HDG)</option>
                  <option value="st">Сталь без покрытия (St)</option>
                  <option value="a2">Нерж. А2 (AISI 304)</option>
                  <option value="a4">Нерж. А4 (AISI 316)</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-mono text-slate-600">
                  Класс прочности
                </span>
                <select
                  value={asmStrength}
                  disabled={asmFinish === "a2" || asmFinish === "a4"}
                  onChange={(e) => setAsmStrength(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono text-xs bg-white disabled:opacity-40"
                >
                  <option value="5.8">5.8 (стандарт)</option>
                  <option value="8.8">8.8 (повышенная)</option>
                  <option value="10.9">10.9 (высокопроч.)</option>
                  <option value="12.9">12.9 (сверхпроч.)</option>
                </select>
              </label>
            </div>

            {/* Шайбы */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-xs font-mono font-bold text-slate-600 uppercase">
                Шайбы в одном узле
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {[
                  { val: 2, label: "2 плоских (DIN 125)" },
                  { val: 1, label: "1 плоская" },
                  { val: 0, label: "Без плоской" },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setAsmFlatWashers(opt.val)}
                    className={`px-2.5 py-1 rounded border font-mono ${
                      asmFlatWashers === opt.val
                        ? "bg-[#1d4ed8] text-white border-[#1d4ed8]"
                        : "bg-slate-50 text-slate-700 border-slate-200"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={asmSpringWasher}
                  onChange={(e) => setAsmSpringWasher(e.target.checked)}
                />
                <span>Добавить пружинную шайбу-гровер (DIN 127)</span>
              </label>
            </div>
          </div>

          {/* Правая панель: Инженерный расчёт и смета комплекта */}
          <div className="lg:col-span-7 space-y-4">
            {asmResult && (
              <div className="rounded-xl bg-[#0f172a] text-white p-5 space-y-4 shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono font-bold text-sm text-amber-400 uppercase">
                    Инженерный расчёт узла ({asmResult.engineering.diameter})
                  </div>
                  <span className="text-xs font-mono text-slate-300">
                    Шаг резьбы: {asmResult.engineering.pitchMm} мм
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center font-mono">
                  <div className="bg-[#1e293b] rounded-lg p-2.5 border border-slate-700">
                    <div className="text-[10px] text-slate-400">РЕКОМ. БОЛТ</div>
                    <div className="text-base font-bold text-amber-400 mt-0.5">
                      {asmResult.engineering.diameter}×
                      {asmResult.engineering.recommendedLengthMm}
                    </div>
                  </div>
                  <div className="bg-[#1e293b] rounded-lg p-2.5 border border-slate-700">
                    <div className="text-[10px] text-slate-400">МИН. ДЛИНА</div>
                    <div className="text-base font-bold mt-0.5">
                      {asmResult.engineering.requiredMinLengthMm} мм
                    </div>
                  </div>
                  <div className="bg-[#1e293b] rounded-lg p-2.5 border border-slate-700">
                    <div className="text-[10px] text-slate-400">ОТВЕРСТИЕ</div>
                    <div className="text-base font-bold text-sky-300 mt-0.5">
                      Ø {asmResult.engineering.holeDiameterMm} мм
                    </div>
                  </div>
                  <div className="bg-[#1e293b] rounded-lg p-2.5 border border-slate-700">
                    <div className="text-[10px] text-slate-400">МОМЕНТ ЗАТЯЖКИ</div>
                    <div className="text-base font-bold text-emerald-400 mt-0.5">
                      {asmResult.engineering.torqueNm} Н·м
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-xl bg-white border border-slate-200 p-5 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-bold text-base text-[#0f172a]">
                  2. Подобранный комплект из наличия ELAR.GROUP
                </h2>
                {asmLoading && (
                  <span className="text-xs font-mono text-amber-700">
                    Подбор позиций...
                  </span>
                )}
              </div>

              {!asmResult || asmResult.components.length === 0 ? (
                <div className="text-xs text-slate-500 py-4">
                  Не удалось подобрать полный комплект с такими параметрами — попробуйте изменить стандарт или покрытие.
                </div>
              ) : (
                <>
                  <div className="divide-y divide-slate-100">
                    {asmResult.components.map((comp) => {
                      const pPrice = getPiecePrice(comp.product);
                      const qtyTotal = comp.qtyPerNode * nodesQty;
                      const lineRub = pPrice * qtyTotal;
                      return (
                        <div
                          key={`${comp.role}-${comp.product.sku}`}
                          className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-center gap-2 font-mono">
                              <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#1d4ed8] font-semibold">
                                {comp.role} ({comp.qtyPerNode} шт/узел)
                              </span>
                              <span className="text-slate-500">
                                #{comp.product.sku}
                              </span>
                            </div>
                            <Link
                              href={`/product/${comp.product.slug}`}
                              className="block font-semibold text-sm text-[#0f172a] hover:text-[#1d4ed8]"
                            >
                              {comp.product.name}
                            </Link>
                            {comp.mismatchNote && (
                              <div className="inline-block mt-0.5 px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-[11px] font-mono text-amber-800">
                                ⚠ {comp.mismatchNote}
                              </div>
                            )}
                          </div>
                          <div className="text-right font-mono tabular-nums shrink-0">
                            <div className="font-bold text-sm text-[#0f172a]">
                              {formatRub(lineRub)} ₽
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {qtyTotal.toLocaleString("ru-RU")} шт. ×{" "}
                              {formatRub(pPrice)} ₽
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="font-mono text-xs space-y-0.5">
                      <div>
                        Цена 1 узла:{" "}
                        <strong className="text-[#0f172a]">
                          {formatRub(assemblyTotals.perNodeRub)} ₽
                        </strong>
                      </div>
                      <div>
                        Итого за {nodesQty.toLocaleString("ru-RU")} узлов (с НДС 22%):{" "}
                        <strong className="text-base text-[#0f172a]">
                          {formatRub(assemblyTotals.totalRub)} ₽
                        </strong>{" "}
                        · Вес для ТК:{" "}
                        <strong>{assemblyTotals.totalWeightKg.toFixed(1)} кг</strong>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddAssemblyToOrder}
                      className="px-4 py-2.5 rounded-lg bg-[#16a34a] hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors shadow-xs"
                    >
                      Добавить весь комплект в Ваш заказ →
                    </button>
                  </div>

                  {asmResult.missingRoles && asmResult.missingRoles.length > 0 && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-mono text-amber-900">
                      Не найдено в выбранном исполнении (не подмешиваем несовместимый металл):{" "}
                      <strong>{asmResult.missingRoles.join(", ")}</strong>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* РЕЖИМ 2: КАЛЬКУЛЯТОР ВЕСА И СТОИМОСТИ ШТ <-> КГ */}
      {activeTab === "weight" && (
        <div className="rounded-xl bg-white border border-slate-200 p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-slate-600 uppercase">
                1. Подберите крепёж из каталога (списком или поиском)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_WEIGHT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setCascadeCat("all");
                      setCascadeStd("all");
                      setCascadeDia("all");
                      setCascadeLen("all");
                      setSearchQ(preset);
                      setSelectedProd(null);
                    }}
                    className="px-2 py-1 rounded bg-slate-100 hover:bg-amber-50 border border-slate-200 text-[11px] font-mono text-slate-700"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            {/* Каскадный выбор: Тип -> Стандарт -> Диаметр -> Длина */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200">
              <label className="block space-y-1">
                <span className="text-[11px] font-mono text-slate-500">Категория</span>
                <select
                  value={cascadeCat}
                  onChange={(e) => {
                    setCascadeCat(e.target.value);
                    setCascadeStd("all");
                    setCascadeDia("all");
                    setCascadeLen("all");
                  }}
                  className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs font-mono"
                >
                  <option value="all">Все категории</option>
                  {cascadeOpts.categories.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-mono text-slate-500">Стандарт</span>
                <select
                  value={cascadeStd}
                  onChange={(e) => {
                    setCascadeStd(e.target.value);
                    setCascadeDia("all");
                    setCascadeLen("all");
                  }}
                  className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs font-mono"
                >
                  <option value="all">Любой стандарт</option>
                  {cascadeOpts.standards.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-mono text-slate-500">Диаметр</span>
                <select
                  value={cascadeDia}
                  onChange={(e) => {
                    setCascadeDia(e.target.value);
                    setCascadeLen("all");
                  }}
                  className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs font-mono"
                >
                  <option value="all">Любой Ø</option>
                  {cascadeOpts.diameters.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-mono text-slate-500">Длина (мм)</span>
                <select
                  value={cascadeLen}
                  onChange={(e) => setCascadeLen(e.target.value)}
                  disabled={cascadeOpts.lengths.length === 0}
                  className="w-full px-2 py-1.5 rounded border border-slate-300 bg-white text-xs font-mono disabled:opacity-50"
                >
                  <option value="all">
                    {cascadeOpts.lengths.length === 0 ? "Без длины" : "Любая длина"}
                  </option>
                  {cascadeOpts.lengths.map((len) => (
                    <option key={len} value={String(len)}>
                      {len} мм
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <input
              type="text"
              value={searchQ}
              onChange={(e) => {
                setCascadeCat("all");
                setCascadeStd("all");
                setCascadeDia("all");
                setCascadeLen("all");
                setSearchQ(e.target.value);
                setSelectedProd(null);
              }}
              placeholder="Или введите текстом: DIN 933 М12х50, гайка DIN 934 М16, шпилька м12 1000..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 font-mono text-sm focus:border-[#d97706] focus:outline-none"
            />

            {searchResults.length > 0 && (
              <div className="max-h-44 overflow-y-auto rounded-lg border border-slate-200 divide-y divide-slate-100">
                {searchResults.slice(0, 8).map((p) => {
                  const isSel = selectedProd?.sku === p.sku;
                  const w = getWeightPer1000(p);
                  return (
                    <button
                      key={p.sku}
                      type="button"
                      onClick={() => {
                        setSelectedProd(p);
                        if (w > 0) setManualWeight1000(String(w));
                      }}
                      className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 transition-colors ${
                        isSel
                          ? "bg-amber-50 text-[#0f172a] font-semibold"
                          : "hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span className="truncate">
                        {p.name}{" "}
                        <span className="font-mono text-slate-400">#{p.sku}</span>
                      </span>
                      <span className="font-mono shrink-0 text-[#475569]">
                        {formatWeight1000(w)} кг/1000 шт · {formatRub(getPiecePrice(p))} ₽/шт
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setWeightMode("pcs_to_kg")}
              className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold border ${
                weightMode === "pcs_to_kg"
                  ? "bg-[#0f172a] text-white border-[#0f172a]"
                  : "bg-slate-50 text-slate-700 border-slate-200"
              }`}
            >
              Штуки → Вес (кг) и Сумма
            </button>
            <button
              type="button"
              onClick={() => setWeightMode("kg_to_pcs")}
              className={`px-4 py-2 rounded-lg text-xs font-mono font-semibold border ${
                weightMode === "kg_to_pcs"
                  ? "bg-[#0f172a] text-white border-[#0f172a]"
                  : "bg-slate-50 text-slate-700 border-slate-200"
              }`}
            >
              Килограммы → Штуки и Сумма
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-mono text-slate-500">
                {weightMode === "pcs_to_kg" ? "Количество (шт.)" : "Масса (кг)"}
              </span>
              <input
                type="number"
                min={0}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 font-mono text-base font-bold"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-mono text-slate-500">
                Масса 1 000 шт. (кг)
              </span>
              <input
                type="number"
                min={0.001}
                step="0.001"
                value={selectedProd ? formatWeight1000(effectiveW1000) : manualWeight1000}
                onChange={(e) => {
                  setSelectedProd(null);
                  setManualWeight1000(e.target.value);
                }}
                className="w-full px-3 py-2.5 rounded-lg border border-slate-300 font-mono text-base"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
            <div className="rounded-lg bg-slate-50 p-3.5">
              <div className="text-[11px] font-mono text-slate-500">ШТУК</div>
              <div className="text-lg font-mono font-bold text-[#0f172a] mt-0.5">
                {weightCalc.pieces.toLocaleString("ru-RU")} шт.
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3.5">
              <div className="text-[11px] font-mono text-slate-500">ВЕС ДЛЯ ТК</div>
              <div className="text-lg font-mono font-bold text-[#1d4ed8] mt-0.5">
                {weightCalc.kg < 1 ? weightCalc.kg.toFixed(3) : weightCalc.kg.toFixed(2)} кг
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3.5">
              <div className="text-[11px] font-mono text-slate-500">СТОИМОСТЬ (С НДС)</div>
              <div className="text-lg font-mono font-bold text-emerald-700 mt-0.5">
                {weightCalc.totalRub > 0 ? `${formatRub(weightCalc.totalRub)} ₽` : "—"}
              </div>
            </div>
            <div className="rounded-lg bg-slate-50 p-3.5">
              <div className="text-[11px] font-mono text-slate-500">ЦЕНА ЗА 1 КГ</div>
              <div className="text-lg font-mono font-bold text-slate-700 mt-0.5">
                {weightCalc.pricePerKg > 0
                  ? `${formatRub(weightCalc.pricePerKg)} ₽/кг`
                  : "—"}
              </div>
            </div>
          </div>

          {selectedProd && weightCalc.pieces > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs font-mono text-slate-600">
                Выбрано: <strong>{selectedProd.name}</strong> (#{selectedProd.sku})
              </div>
              <button
                type="button"
                onClick={handleAddSingleToOrder}
                className="px-4 py-2.5 rounded-lg bg-[#16a34a] hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors"
              >
                + Добавить {weightCalc.pieces.toLocaleString("ru-RU")} шт. в Ваш заказ
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
