"use client";

import React, { useEffect, useMemo, useState } from "react";
import BulkSpecImporter from "./BulkSpecImporter";
import CheckoutModal from "./CheckoutModal";
import SizeMatrixGrid from "./SizeMatrixGrid";
import {
  buildPalletMessageText,
  getMessengerLinks,
} from "@/lib/integrations/messengers";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import {
  STRENGTH_CLASS_OPTIONS,
  resolveContextFilterProfile,
} from "@/lib/catalog/context-filters";
import type {
  CatalogStatsDTO,
  PublicCategoryDTO,
  PublicProductDTO,
} from "@/lib/db/public-queries";

interface CaliperTerminalProps {
  initialProducts: PublicProductDTO[];
  categories: PublicCategoryDTO[];
  initialStats: CatalogStatsDTO;
  initialDiameters?: string[];
}

interface CartItem {
  product: PublicProductDTO;
  packs: number;
}

const MIN_ORDER_RUB = 30000;

const QUICK_HINTS = [
  "болт 12х50 8.8",
  "шайба 12 DIN 125",
  "саморез 4,2х50 сверло",
  "гайка м16",
  "шпилька м12 1000",
  "нерж А2",
];

function formatRub(val: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

const MATERIAL_FILTER_OPTIONS: Array<{
  id: string;
  label: string;
  tokens: string[];
}> = [
  { id: "steel", label: "Сталь", tokens: ["сталь", "ст.", "углерод"] },
  { id: "a2", label: "A2 (нерж.)", tokens: ["a2", "а2", "нерж", "12х18н10т"] },
  { id: "a4", label: "A4 (кислот.)", tokens: ["a4", "а4", "кислот"] },
  { id: "brass", label: "Латунь", tokens: ["латун", "л63"] },
  { id: "alu", label: "Алюминий", tokens: ["алюмин"] },
  { id: "pa", label: "Полиамид", tokens: ["полиамид", "нейлон", "па6"] },
];

export default function CaliperTerminal({
  initialProducts,
  categories,
  initialStats,
  initialDiameters,
}: CaliperTerminalProps) {
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedDiameter, setSelectedDiameter] = useState("all");
  const [customDiameter, setCustomDiameter] = useState("");
  const [selectedLengthId, setSelectedLengthId] = useState("all");
  const [exactLengthInput, setExactLengthInput] = useState("");
  const [customStandard, setCustomStandard] = useState("");
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(
    null
  );
  const [customMaterial, setCustomMaterial] = useState("");
  const [selectedStrengthClass, setSelectedStrengthClass] = useState("all");
  const [customStrength, setCustomStrength] = useState("");
  const [selectedSubtypeId, setSelectedSubtypeId] = useState<string | null>(null);
  const [selectedFinishId, setSelectedFinishId] = useState<string | null>(null);
  const [customCoating, setCustomCoating] = useState("");
  const [highStrengthOnly, setHighStrengthOnly] = useState(false);

  const contextProfile = useMemo(
    () => resolveContextFilterProfile(selectedCategory, query),
    [selectedCategory, query]
  );

  const [filteredProducts, setFilteredProducts] =
    useState<PublicProductDTO[]>(initialProducts);
  const [dynamicDiameters, setDynamicDiameters] = useState<string[] | null>(
    initialDiameters && initialDiameters.length > 0
      ? ["all", ...initialDiameters]
      : null
  );
  const [stats, setStats] = useState<CatalogStatsDTO>(initialStats);
  const [loading, setLoading] = useState(false);

  const [activeAnalogTarget, setActiveAnalogTarget] =
    useState<PublicProductDTO | null>(initialProducts[0] ?? null);
  const [analogs, setAnalogs] = useState<PublicProductDTO[]>([]);
  const [loadingAnalogs, setLoadingAnalogs] = useState(false);

  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [checkoutNotice, setCheckoutNotice] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "matrix" | "spec">("list");

  const hasFilters =
    query.trim().length > 0 ||
    selectedCategory !== "all" ||
    selectedDiameter !== "all" ||
    customDiameter.trim().length > 0 ||
    selectedLengthId !== "all" ||
    exactLengthInput.trim().length > 0 ||
    customStandard.trim().length > 0 ||
    selectedMaterialId !== null ||
    customMaterial.trim().length > 0 ||
    selectedStrengthClass !== "all" ||
    customStrength.trim().length > 0 ||
    selectedSubtypeId !== null ||
    selectedFinishId !== null ||
    customCoating.trim().length > 0 ||
    highStrengthOnly;

  const products = hasFilters ? filteredProducts : initialProducts;
  const displayedDiameters =
    hasFilters && dynamicDiameters
      ? dynamicDiameters
      : !hasFilters && initialDiameters && initialDiameters.length > 0
        ? ["all", ...initialDiameters]
        : contextProfile.diameters;

  function handleSelectCategory(slug: string) {
    setSelectedCategory(slug);
    setSelectedDiameter("all");
    setCustomDiameter("");
    setSelectedLengthId("all");
    setExactLengthInput("");
    setSelectedMaterialId(null);
    setCustomMaterial("");
    setSelectedStrengthClass("all");
    setCustomStrength("");
    setSelectedSubtypeId(null);
    setSelectedFinishId(null);
    setCustomCoating("");
    setActiveAnalogTarget(slug === "all" ? (initialProducts[0] ?? null) : null);
  }

  // Запрос к супер-поисковику (мгновенно для кликов по фильтрам, 180мс для ручного ввода)
  useEffect(() => {
    if (!hasFilters) {
      return;
    }

    const isTextTyping =
      query.trim().length > 0 ||
      customStandard.trim().length > 0 ||
      customDiameter.trim().length > 0 ||
      exactLengthInput.trim().length > 0 ||
      customMaterial.trim().length > 0 ||
      customCoating.trim().length > 0 ||
      customStrength.trim().length > 0;
    const delayMs = isTextTyping ? 180 : 0;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const lenRange =
          contextProfile.showLength && !exactLengthInput.trim()
            ? contextProfile.lengthPresets.find((l) => l.id === selectedLengthId)
            : undefined;
        const subChip = contextProfile.subtypeChips.find(
          (c) => c.id === selectedSubtypeId
        );
        const finChip = contextProfile.finishChips.find(
          (c) => c.id === selectedFinishId
        );
        const matChip = MATERIAL_FILTER_OPTIONS.find(
          (m) => m.id === selectedMaterialId
        );

        const sp = new URLSearchParams();
        if (query.trim()) sp.set("q", query.trim());
        if (selectedCategory !== "all") sp.set("category", selectedCategory);
        if (customDiameter.trim()) {
          sp.set("diameter", customDiameter.trim());
        } else if (selectedDiameter !== "all") {
          sp.set("diameter", selectedDiameter);
        }
        if (exactLengthInput.trim() && contextProfile.showLength) {
          sp.set("lenExact", exactLengthInput.trim());
        } else {
          if (lenRange?.min !== undefined) sp.set("lenMin", String(lenRange.min));
          if (lenRange?.max !== undefined) sp.set("lenMax", String(lenRange.max));
        }
        if (customStandard.trim()) sp.set("std", customStandard.trim());
        if (customStrength.trim()) {
          sp.set("strength", customStrength.trim());
        } else if (selectedStrengthClass !== "all") {
          sp.set("strength", selectedStrengthClass);
        }
        if (subChip) sp.set("subtype", subChip.tokens.join(","));

        const finishList: string[] = [];
        if (finChip) finishList.push(...finChip.tokens);
        if (customCoating.trim()) finishList.push(customCoating.trim());
        if (finishList.length > 0) sp.set("finish", finishList.join(","));

        const materialList: string[] = [];
        if (matChip) materialList.push(...matChip.tokens);
        if (customMaterial.trim()) materialList.push(customMaterial.trim());
        if (materialList.length > 0) sp.set("material", materialList.join(","));

        if (highStrengthOnly) sp.set("hs", "1");

        const res = await fetch(`/api/catalog/search?${sp.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          products?: PublicProductDTO[];
          availableDiameters?: string[];
          stats?: CatalogStatsDTO;
        };
        if (data.products) {
          setFilteredProducts(data.products);
          setActiveAnalogTarget(data.products[0] ?? null);
        }
        if (Array.isArray(data.availableDiameters)) {
          setDynamicDiameters(
            data.availableDiameters.length > 0
              ? ["all", ...data.availableDiameters]
              : contextProfile.diameters
          );
        }
        if (data.stats) setStats(data.stats);
      } catch {
        // Игнорируем отмену запроса
      } finally {
        setLoading(false);
      }
    }, delayMs);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    query,
    selectedCategory,
    selectedDiameter,
    customDiameter,
    selectedLengthId,
    exactLengthInput,
    customStandard,
    selectedMaterialId,
    customMaterial,
    selectedStrengthClass,
    customStrength,
    selectedSubtypeId,
    selectedFinishId,
    customCoating,
    highStrengthOnly,
    hasFilters,
    contextProfile,
  ]);

  // Загрузка применимых аналогов для выбранной позиции
  async function loadAnalogsFor(product: PublicProductDTO) {
    setActiveAnalogTarget(product);
    setLoadingAnalogs(true);
    try {
      const res = await fetch(
        `/api/catalog/search?analogsFor=${encodeURIComponent(product.sku)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { analogs?: PublicProductDTO[] };
        setAnalogs(data.analogs ?? []);
      }
    } catch {
      setAnalogs([]);
    } finally {
      setLoadingAnalogs(false);
    }
  }

  function addPack(product: PublicProductDTO, delta = 1) {
    setCart((prev) => {
      const existing = prev[product.sku];
      const nextPacks = (existing?.packs ?? 0) + delta;
      if (nextPacks <= 0) {
        const copy = { ...prev };
        delete copy[product.sku];
        return copy;
      }
      return {
        ...prev,
        [product.sku]: { product, packs: nextPacks },
      };
    });
  }

  function importSpecToPallet(
    entries: Array<{ product: PublicProductDTO; packs: number }>
  ) {
    setCart((prev) => {
      const next = { ...prev };
      for (const { product, packs } of entries) {
        const existing = next[product.sku];
        next[product.sku] = {
          product,
          packs: (existing?.packs ?? 0) + packs,
        };
      }
      return next;
    });
  }

  const cartSummary = useMemo(() => {
    const items = Object.values(cart);
    let totalRub = 0;
    let totalPacks = 0;
    let totalPieces = 0;
    let totalWeightKg = 0;

    for (const item of items) {
      totalRub += item.product.pricePerPackRub * item.packs;
      totalPacks += item.packs;
      totalPieces += item.product.packPieces * item.packs;
      totalWeightKg += item.product.packWeightKg * item.packs;
    }

    const progressPct = Math.min(100, Math.round((totalRub / MIN_ORDER_RUB) * 100));
    const missingRub = Math.max(0, MIN_ORDER_RUB - totalRub);
    return {
      items,
      totalRub,
      totalPacks,
      totalPieces,
      totalWeightKg,
      progressPct,
      missingRub,
      isReady: totalRub >= MIN_ORDER_RUB,
    };
  }, [cart]);

  const activeBlueprint = useMemo(() => {
    if (activeAnalogTarget) return activeAnalogTarget.blueprintPath;
    const cat = categories.find((c) => c.slug === selectedCategory);
    return cat?.blueprintPath ?? "/images/blueprints/bolty.svg";
  }, [activeAnalogTarget, categories, selectedCategory]);

  const messengerLinks = useMemo(() => {
    const msg = buildPalletMessageText(
      cartSummary.items,
      cartSummary.totalRub,
      cartSummary.totalWeightKg
    );
    return getMessengerLinks(msg);
  }, [cartSummary.items, cartSummary.totalRub, cartSummary.totalWeightKg]);

  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafc] text-[#0f172a] overflow-x-clip">
      {/* 1. Приборная панель шапки */}
      <header className="bg-[#0f172a] text-white border-b border-[#1e293b]">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[#d97706] flex items-center justify-center font-mono font-bold text-white text-base shadow-inner">
              EL
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-lg">
                  ELAR.GROUP
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono uppercase rounded bg-[#1e293b] text-amber-400 border border-slate-700">
                  Терминал B2B
                </span>
              </div>
              <div className="text-xs text-slate-400">
                Федеральный опт крепежа и метизов ·{" "}
                <span className="font-mono text-emerald-400 tabular-nums">
                  {stats.productsCount.toLocaleString("ru-RU")} SKU
                </span>{" "}
                в базе
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 rounded bg-[#1e293b] text-slate-200 border border-slate-700">
              ЮЛ И ИП · С НДС
            </span>
            <span className="px-2.5 py-1 rounded bg-[#1e293b] text-amber-400 border border-slate-700">
              ОТ 30 000 ₽ · КРАТНО УПАКОВКАМ
            </span>
            <a
              href={COMPANY_REQUISITES.phoneHref}
              className="px-2.5 py-1 rounded bg-[#1e293b] hover:bg-slate-700 text-white border border-slate-700 transition-colors"
            >
              {COMPANY_REQUISITES.phoneDisplay}
            </a>
            <div className="flex items-center gap-1">
              <a
                href={messengerLinks.telegram}
                target="_blank"
                rel="noopener noreferrer"
                title="Заказать через Telegram"
                className="px-2 py-1 rounded bg-sky-600/20 hover:bg-sky-600/40 text-sky-300 border border-sky-500/30 transition-colors"
              >
                TG
              </a>
              <a
                href={messengerLinks.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                title="Написать в WhatsApp"
                className="px-2 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 transition-colors"
              >
                WA
              </a>
              <a
                href={messengerLinks.max}
                target="_blank"
                rel="noopener noreferrer"
                title="Написать в MAX"
                className="px-2 py-1 rounded bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 transition-colors"
              >
                MAX
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Цифровой Штангенциркуль и Супер-Поисковик */}
      <section className="bg-[#0f172a] text-white border-b border-slate-800 pb-5 pt-4 [overflow-anchor:none]">
        <div className="max-w-[1720px] mx-auto px-4 sm:px-6 space-y-3.5">
          {/* Командная строка супер-поиска */}
          <div className="relative">
            <div className="flex items-center bg-[#1e293b] border border-slate-600 focus-within:border-[#d97706] rounded-lg px-3.5 py-2.5 shadow-lg transition-colors">
              <svg
                className="w-5 h-5 text-amber-400 shrink-0 mr-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.75}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35m0 0A7.5 7.5 0 1010.5 18a7.5 7.5 0 006.15-3.35z"
                />
              </svg>
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Введите запрос снабженца: болт 12х50 8.8, DIN 933, ГОСТ 7798, артикул..."
                className="w-full bg-transparent text-white placeholder-slate-400 text-sm sm:text-base focus:outline-none font-mono"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="ml-2 text-xs font-mono text-slate-400 hover:text-white px-2 py-1 rounded bg-slate-800"
                >
                  Сброс
                </button>
              )}
            </div>

            {/* Быстрые подсказки */}
            <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-400 mr-1">Примеры:</span>
              {QUICK_HINTS.map((hint) => (
                <button
                  key={hint}
                  type="button"
                  onClick={() => setQuery(hint)}
                  className="px-2 py-0.5 rounded bg-[#1e293b] hover:bg-slate-700 text-slate-300 hover:text-amber-300 border border-slate-700 font-mono transition-colors"
                >
                  {hint}
                </button>
              ))}
            </div>
          </div>

          {/* Кассетная лента категорий (фиксированная позиция под поиском — не прыгает под курсором) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => handleSelectCategory("all")}
              className={`shrink-0 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                selectedCategory === "all"
                  ? "bg-white text-[#0f172a] border-white font-semibold"
                  : "bg-[#1e293b] text-slate-300 border-slate-700 hover:text-white"
              }`}
            >
              Все группы ({stats.productsCount.toLocaleString("ru-RU")})
            </button>
            {categories.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => handleSelectCategory(cat.slug)}
                  className={`shrink-0 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? "bg-white text-[#0f172a] border-white font-semibold"
                      : "bg-[#1e293b] text-slate-300 border-slate-700 hover:text-white"
                  }`}
                >
                  {cat.name}{" "}
                  <span className="font-mono opacity-75">
                    ({cat.productCount})
                  </span>
                </button>
              );
            })}
          </div>

          {/* Шкала Цифрового Штангенциркуля (6-строчный блок фильтров) */}
          <div className="rounded-lg bg-[#111827] border border-slate-700/80 p-3 flex flex-col gap-2">
            {/* 1. Стандарт + ручной ввод */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
                <span className="shrink-0 text-[11px] font-mono text-slate-400 mr-0.5 w-28">
                  1. СТАНДАРТ:
                </span>
                {contextProfile.subtypeChips.length > 0 ? (
                  contextProfile.subtypeChips.map((chip) => {
                    const active = selectedSubtypeId === chip.id;
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        onClick={() =>
                          setSelectedSubtypeId(active ? null : chip.id)
                        }
                        className={`shrink-0 px-2.5 py-1 rounded text-xs font-medium border transition-colors ${
                          active
                            ? "bg-[#1d4ed8] text-white border-blue-400"
                            : "bg-[#1e293b] text-slate-300 border-slate-700 hover:border-slate-500"
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })
                ) : (
                  <span className="shrink-0 text-xs font-mono text-slate-500">
                    Все стандарты DIN / ГОСТ / ISO
                  </span>
                )}
              </div>
              <input
                type="text"
                value={customStandard}
                onChange={(e) => setCustomStandard(e.target.value)}
                placeholder="Свой: DIN 933, ГОСТ..."
                className="shrink-0 px-2.5 py-1 rounded text-xs font-mono bg-[#0f172a] text-white placeholder-slate-500 border border-slate-700 focus:border-amber-500 focus:outline-none w-40 sm:w-48"
              />
            </div>

            {/* 2. Диаметр + ручной ввод */}
            <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
                <span className="shrink-0 text-[11px] font-mono text-slate-400 mr-0.5 w-28">
                  2. ДИАМЕТР:
                </span>
                {displayedDiameters.map((d) => {
                  const active = !customDiameter.trim() && selectedDiameter === d;
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => {
                        setCustomDiameter("");
                        setSelectedDiameter(d);
                      }}
                      className={`shrink-0 px-2.5 py-1 rounded font-mono text-xs transition-colors border ${
                        active
                          ? "bg-[#d97706] text-white border-amber-400 font-bold shadow"
                          : "bg-[#1e293b] text-slate-300 border-slate-700 hover:border-slate-500"
                      }`}
                    >
                      {d === "all" ? "ВСЕ" : d}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={customDiameter}
                onChange={(e) => setCustomDiameter(e.target.value)}
                placeholder="Свой: М12, 10..."
                className="shrink-0 px-2.5 py-1 rounded text-xs font-mono bg-[#0f172a] text-white placeholder-slate-500 border border-slate-700 focus:border-amber-500 focus:outline-none w-40 sm:w-48"
              />
            </div>

            {/* 3. Длина + ручной ввод */}
            <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
                <span className="shrink-0 text-[11px] font-mono text-slate-400 mr-0.5 w-28">
                  3. ДЛИНА:
                </span>
                {contextProfile.showLength ? (
                  contextProfile.lengthPresets.map((lr) => {
                    const active =
                      !exactLengthInput.trim() && selectedLengthId === lr.id;
                    return (
                      <button
                        key={lr.id}
                        type="button"
                        onClick={() => {
                          setExactLengthInput("");
                          setSelectedLengthId(lr.id);
                        }}
                        className={`shrink-0 px-2 py-1 rounded font-mono text-xs border transition-colors ${
                          active
                            ? "bg-blue-700 text-white border-blue-400"
                            : "bg-[#1e293b] text-slate-300 border-slate-700 hover:border-slate-500"
                        }`}
                      >
                        {lr.label}
                      </button>
                    );
                  })
                ) : (
                  <span className="shrink-0 text-xs font-mono text-slate-500">
                    Безразмерная группа (только диаметр Ø)
                  </span>
                )}
              </div>
              <input
                type="number"
                min={1}
                max={6000}
                step="0.5"
                disabled={!contextProfile.showLength}
                value={exactLengthInput}
                onChange={(e) => setExactLengthInput(e.target.value)}
                placeholder={contextProfile.showLength ? "Точно, мм" : "— мм"}
                className="shrink-0 px-2.5 py-1 rounded font-mono text-xs bg-[#0f172a] text-white placeholder-slate-500 border border-slate-700 focus:border-blue-400 focus:outline-none w-40 sm:w-48 disabled:opacity-40"
              />
            </div>

            {/* 4. Материал + ручной ввод */}
            <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
                <span className="shrink-0 text-[11px] font-mono text-slate-400 mr-0.5 w-28">
                  4. МАТЕРИАЛ:
                </span>
                {MATERIAL_FILTER_OPTIONS.map((mat) => {
                  const active = selectedMaterialId === mat.id;
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      onClick={() =>
                        setSelectedMaterialId(active ? null : mat.id)
                      }
                      className={`shrink-0 px-2.5 py-1 rounded font-mono text-xs border transition-colors ${
                        active
                          ? "bg-cyan-700 text-white border-cyan-400"
                          : "bg-[#1e293b] text-slate-300 border-slate-700 hover:border-slate-500"
                      }`}
                    >
                      {mat.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={customMaterial}
                onChange={(e) => setCustomMaterial(e.target.value)}
                placeholder="Свой: 40Х, 09Г2С..."
                className="shrink-0 px-2.5 py-1 rounded text-xs font-mono bg-[#0f172a] text-white placeholder-slate-500 border border-slate-700 focus:border-cyan-400 focus:outline-none w-40 sm:w-48"
              />
            </div>

            {/* 5. Покрытие + ручной ввод */}
            <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
                <span className="shrink-0 text-[11px] font-mono text-slate-400 mr-0.5 w-28">
                  5. ПОКРЫТИЕ:
                </span>
                {contextProfile.finishChips.map((chip) => {
                  const active = selectedFinishId === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() =>
                        setSelectedFinishId(active ? null : chip.id)
                      }
                      className={`shrink-0 px-2 py-1 rounded font-mono text-xs border transition-colors ${
                        active
                          ? "bg-emerald-700 text-white border-emerald-400"
                          : "bg-[#1e293b] text-slate-300 border-slate-700 hover:border-slate-500"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
              <input
                type="text"
                value={customCoating}
                onChange={(e) => setCustomCoating(e.target.value)}
                placeholder="Своё: Цинк, Кд, RAL..."
                className="shrink-0 px-2.5 py-1 rounded text-xs font-mono bg-[#0f172a] text-white placeholder-slate-500 border border-slate-700 focus:border-emerald-400 focus:outline-none w-40 sm:w-48"
              />
            </div>

            {/* 6. Класс прочности + Высокопрочка + ручной ввод */}
            <div className="pt-1.5 border-t border-slate-800 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
                <span className="shrink-0 text-[11px] font-mono text-slate-400 mr-0.5 w-28">
                  6. ПРОЧНОСТЬ:
                </span>
                {contextProfile.showStrengthClasses ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomStrength("");
                        setSelectedStrengthClass("all");
                      }}
                      className={`shrink-0 px-2 py-1 rounded font-mono text-xs border transition-colors ${
                        !customStrength.trim() && selectedStrengthClass === "all"
                          ? "bg-[#d97706] text-white border-amber-400 font-semibold"
                          : "bg-[#1e293b] text-slate-300 border-slate-700 hover:border-slate-500"
                      }`}
                    >
                      Все
                    </button>
                    {STRENGTH_CLASS_OPTIONS.map((sc) => {
                      const active =
                        !customStrength.trim() &&
                        selectedStrengthClass === sc.value;
                      return (
                        <button
                          key={sc.value}
                          type="button"
                          onClick={() => {
                            setCustomStrength("");
                            setSelectedStrengthClass(active ? "all" : sc.value);
                          }}
                          className={`shrink-0 px-2.5 py-1 rounded font-mono text-xs border transition-colors ${
                            active
                              ? "bg-[#d97706] text-white border-amber-400 font-bold"
                              : "bg-[#1e293b] text-slate-300 border-slate-700 hover:border-slate-500"
                          }`}
                        >
                          {sc.label}
                        </button>
                      );
                    })}
                  </>
                ) : (
                  <span className="shrink-0 text-xs font-mono text-slate-500">
                    Не применяется для этой группы
                  </span>
                )}
              </div>

              <div className="shrink-0 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHighStrengthOnly((v) => !v)}
                  className={`shrink-0 px-2.5 py-1 rounded font-mono text-xs border transition-colors flex items-center gap-1.5 ${
                    highStrengthOnly
                      ? "bg-amber-600 text-white border-amber-400 font-semibold"
                      : "bg-[#1e293b] text-slate-300 border-slate-700 hover:border-amber-500/50"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      highStrengthOnly ? "bg-white" : "bg-amber-500"
                    }`}
                  />
                  Высокопроч.
                </button>
                <input
                  type="text"
                  value={customStrength}
                  onChange={(e) => setCustomStrength(e.target.value)}
                  placeholder="Свой: 10.9, HV..."
                  className="shrink-0 px-2.5 py-1 rounded text-xs font-mono bg-[#0f172a] text-white placeholder-slate-500 border border-slate-700 focus:border-amber-500 focus:outline-none w-32 sm:w-36"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Основная рабочая область: Выдача + Чертеж/Аналоги + Паллета */}
      <main className="max-w-[1720px] w-full mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1 [overflow-anchor:none]">
        {/* Левая колонка: Таблица позиций или Шахматка размеров */}
        <div className="lg:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                  viewMode === "list"
                    ? "bg-[#0f172a] text-white border-[#0f172a]"
                    : "bg-white text-[#475569] border-[#e2e8f0] hover:text-[#0f172a]"
                }`}
              >
                Список и Аналоги ({products.length}
                {products.length >= 50 ? "+" : ""})
              </button>
              <button
                type="button"
                onClick={() => setViewMode("matrix")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                  viewMode === "matrix"
                    ? "bg-[#0f172a] text-white border-[#0f172a]"
                    : "bg-white text-[#475569] border-[#e2e8f0] hover:text-[#0f172a]"
                }`}
              >
                Шахматка размеров (Ø × L)
              </button>
              <button
                type="button"
                onClick={() => setViewMode("spec")}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                  viewMode === "spec"
                    ? "bg-[#d97706] text-white border-[#d97706]"
                    : "bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100"
                }`}
              >
                Вставить заявку списком / Excel
              </button>
            </div>
            <div className="text-xs font-mono text-[#475569]">
              {loading
                ? "Поиск в базе метизов..."
                : "Отгрузка кратно 1 упаковке · Цены с НДС"}
            </div>
          </div>

          {viewMode === "spec" ? (
            <BulkSpecImporter onImportToPallet={importSpecToPallet} />
          ) : viewMode === "matrix" ? (
            <SizeMatrixGrid
              key={selectedCategory}
              categorySlug={selectedCategory}
              highStrengthOnly={highStrengthOnly}
              cartQuantities={Object.fromEntries(
                Object.entries(cart).map(([k, v]) => [k, v.packs])
              )}
              onAddPack={addPack}
              onSelectForAnalogs={loadAnalogsFor}
            />
          ) : (
          <div
            className={`space-y-2.5 transition-opacity duration-150 ${
              loading ? "opacity-60" : "opacity-100"
            }`}
          >
            {products.length === 0 ? (
              <div className="rounded-lg bg-white border border-[#e2e8f0] p-8 text-center">
                <div className="text-sm font-semibold text-[#0f172a]">
                  По заданным параметрам позиции не найдены
                </div>
                <p className="text-xs text-[#475569] mt-1">
                  Попробуйте сбросить диаметр, длину или указать стандарт в формате DIN / ГОСТ.
                </p>
              </div>
            ) : (
              products.map((item) => {
                const inCart = cart[item.sku];
                const isSelected = activeAnalogTarget?.sku === item.sku;
                return (
                  <div
                    key={item.sku}
                    className={`rounded-lg bg-white border p-3.5 sm:p-4 transition-all ${
                      isSelected
                        ? "border-[#1d4ed8] ring-1 ring-blue-500/20"
                        : "border-[#e2e8f0] hover:border-slate-300"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      {/* Описание и параметры */}
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[#475569]">
                            #{item.sku}
                          </span>
                          {item.standardCode && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#1d4ed8] font-semibold">
                              {item.standardCode}
                            </span>
                          )}
                          {item.isHighStrength && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                              ВЫСОКОПРОЧ. {item.strengthClass ?? item.hardness ?? ""}
                            </span>
                          )}
                          {!item.isHighStrength && item.strengthClass && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                              кл. {item.strengthClass}
                            </span>
                          )}
                          {item.coating && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700">
                              {item.coating}
                            </span>
                          )}
                        </div>

                        <div className="font-semibold text-sm sm:text-[15px] text-[#0f172a] leading-snug">
                          {item.name}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569]">
                          {item.diameter && (
                            <span className="font-mono">
                              Размер:{" "}
                              <strong className="text-[#0f172a]">
                                {item.diameter}
                                {item.lengthMm ? `×${item.lengthMm}` : ""}
                              </strong>
                            </span>
                          )}
                          <span className="font-mono">
                            Тара:{" "}
                            <strong className="text-[#0f172a]">
                              {item.packPieces} шт
                            </strong>
                            {item.packWeightKg > 0
                              ? ` · ${item.packWeightKg} кг`
                              : ""}
                          </span>
                          {item.lomonosovQty > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono text-[11px]">
                              Склад Ломоносов: {item.lomonosovQty.toLocaleString("ru-RU")} шт.
                            </span>
                          )}
                          {item.remoteInStock && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 font-mono text-[11px]">
                              Удаленный склад: в наличии (1–3 дн.)
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => loadAnalogsFor(item)}
                            className="text-[#1d4ed8] hover:underline font-medium inline-flex items-center gap-1"
                          >
                            Подобрать аналоги
                            {item.analogCodes.length > 0
                              ? ` (${item.analogCodes.length})`
                              : ""}
                          </button>
                        </div>
                      </div>

                      {/* Цена за 1 шт. (Гибрид 1Б) и кнопка в паллету */}
                      <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 pt-2.5 sm:pt-0 border-slate-100">
                        <div className="text-left sm:text-right">
                          <div className="font-mono font-bold text-base sm:text-lg text-[#0f172a] tabular-nums">
                            {formatRub(item.pricePerPieceRub)} ₽{" "}
                            <span className="text-xs font-normal text-[#475569]">
                              / шт.
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-[#475569] tabular-nums">
                            Тара {item.packPieces} шт: {formatRub(item.pricePerPackRub)} ₽
                            {item.pricePerKgRub > 0
                              ? ` · ${item.pricePerKgRub.toFixed(0)} ₽/кг`
                              : ""}
                          </div>
                        </div>

                        {inCart ? (
                          <div className="inline-flex items-center rounded-md border border-[#d97706] bg-amber-50">
                            <button
                              type="button"
                              onClick={() => addPack(item, -1)}
                              className="px-2.5 py-1.5 font-mono font-bold text-amber-800 hover:bg-amber-100"
                            >
                              −
                            </button>
                            <span className="px-2.5 py-1.5 font-mono text-xs font-bold text-[#0f172a] tabular-nums">
                              {inCart.packs} уп.
                            </span>
                            <button
                              type="button"
                              onClick={() => addPack(item, 1)}
                              className="px-2.5 py-1.5 font-mono font-bold text-amber-800 hover:bg-amber-100"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => addPack(item, 1)}
                            className="px-3.5 py-2 rounded-md bg-[#d97706] hover:bg-[#b45309] text-white text-xs font-semibold transition-colors shadow-sm whitespace-nowrap"
                          >
                            + 1 уп. в заказ
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
          )}
        </div>

        {/* Правая колонка: Чертеж + Аналоги + Паллета отгрузки */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Блок Паллета отгрузки (Корзина B2B) */}
          <div className="rounded-xl bg-[#0f172a] text-white border border-slate-800 p-4 shadow-md sticky top-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm tracking-wide uppercase font-mono">
                Паллета отгрузки
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold ${
                  cartSummary.isReady
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                }`}
              >
                {cartSummary.isReady ? "ПОРОГ ПРОЙДЕН" : "МИНИМУМ 30 000 ₽"}
              </span>
            </div>

            {/* Прогресс-бар до 30 000 ₽ */}
            <div>
              <div className="flex justify-between text-xs font-mono mb-1 tabular-nums">
                <span className="text-slate-300">
                  Сумма: {formatRub(cartSummary.totalRub)} ₽
                </span>
                <span className="text-amber-400">{cartSummary.progressPct}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    cartSummary.isReady ? "bg-[#16a34a]" : "bg-[#d97706]"
                  }`}
                  style={{ width: `${cartSummary.progressPct}%` }}
                />
              </div>
              {!cartSummary.isReady && (
                <div className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                  До минимального опта осталось:{" "}
                  {formatRub(cartSummary.missingRub)} ₽
                </div>
              )}
            </div>

            {/* Сводка веса и упаковок */}
            <div className="grid grid-cols-3 gap-2 text-center bg-[#1e293b] rounded-lg p-2.5 border border-slate-700 font-mono">
              <div>
                <div className="text-[10px] text-slate-400">УПАКОВОК</div>
                <div className="text-sm font-bold tabular-nums">
                  {cartSummary.totalPacks}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">ШТУК</div>
                <div className="text-sm font-bold tabular-nums">
                  {cartSummary.totalPieces.toLocaleString("ru-RU")}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">ВЕС (ТК)</div>
                <div className="text-sm font-bold tabular-nums text-amber-400">
                  {cartSummary.totalWeightKg.toFixed(1)} кг
                </div>
              </div>
            </div>

            {/* Список позиций в паллете */}
            {cartSummary.items.length > 0 && (
              <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                {cartSummary.items.map(({ product, packs }) => (
                  <div
                    key={product.sku}
                    className="flex items-center justify-between gap-2 text-xs bg-[#1e293b]/70 rounded p-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-slate-100">
                        {product.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {packs} уп. × {formatRub(product.pricePerPackRub)} ₽
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => addPack(product, -packs)}
                      className="text-slate-400 hover:text-red-400 px-1.5"
                      title="Убрать"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={!cartSummary.isReady}
              onClick={() => setCheckoutNotice(true)}
              className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-colors ${
                cartSummary.isReady
                  ? "bg-[#16a34a] hover:bg-emerald-700 text-white shadow"
                  : "bg-slate-800 text-slate-500 cursor-not-allowed"
              }`}
            >
              {cartSummary.isReady
                ? "Оформить счет по ИНН →"
                : "Добавьте товары от 30 000 ₽"}
            </button>

            <div className="space-y-1.5 pt-1">
              <div className="text-[11px] font-mono text-slate-400 text-center">
                Или отправить заявку в мессенджер:
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-xs font-mono">
                <a
                  href={messengerLinks.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1.5 rounded bg-sky-600/20 hover:bg-sky-600/40 text-sky-300 border border-sky-500/30 text-center transition-colors"
                >
                  Telegram
                </a>
                <a
                  href={messengerLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1.5 rounded bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 text-center transition-colors"
                >
                  WhatsApp
                </a>
                <a
                  href={messengerLinks.max}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-1.5 rounded bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 text-center transition-colors"
                >
                  MAX
                </a>
              </div>
            </div>

            {checkoutNotice && (
              <CheckoutModal
                items={cartSummary.items}
                totalRub={cartSummary.totalRub}
                totalWeightKg={cartSummary.totalWeightKg}
                onClose={() => setCheckoutNotice(false)}
                onSuccessClearCart={() => setCart({})}
              />
            )}

            {/* Блок чертежа ELAR.GROUP и аналогов */}
            <div className="pt-3 border-t border-slate-800 space-y-3">
              <div className="text-xs font-mono text-slate-400 uppercase">
                Инженерная схема & Аналоги
              </div>
              <div className="rounded-lg overflow-hidden border border-slate-700 bg-[#0f172a] aspect-[4/3] flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeBlueprint}
                  alt={
                    activeAnalogTarget
                      ? `Чертеж: ${activeAnalogTarget.name}`
                      : "Чертеж крепежа ELAR.GROUP"
                  }
                  className="w-full h-full object-contain block transition-opacity duration-150"
                />
              </div>

              {activeAnalogTarget && (
                <div className="space-y-2">
                  <div className="text-xs text-slate-300">
                    Аналоги для{" "}
                    <span className="font-mono text-amber-400">
                      #{activeAnalogTarget.sku}
                    </span>
                    {activeAnalogTarget.analogCodes.length > 0 && (
                      <div className="text-[11px] font-mono text-blue-300 mt-0.5">
                        Стандарты: {activeAnalogTarget.analogCodes.join(" · ")}
                      </div>
                    )}
                  </div>

                  {loadingAnalogs ? (
                    <div className="text-xs font-mono text-slate-400">
                      Поиск применимых аналогов...
                    </div>
                  ) : analogs.length > 0 ? (
                    <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                      {analogs.map((an) => (
                        <div
                          key={an.sku}
                          className="rounded bg-[#1e293b] border border-slate-700 p-2 text-xs flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-slate-100 font-medium">
                              {an.name}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                              {formatRub(an.pricePerPackRub)} ₽/уп ({an.packPieces} шт)
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => addPack(an, 1)}
                            className="shrink-0 px-2 py-1 rounded bg-[#d97706] hover:bg-[#b45309] text-white font-mono text-[11px]"
                          >
                            +1 уп
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-400">
                      Нажмите «Подобрать аналоги» у нужной позиции для сравнения замен.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </aside>
      </main>

      <footer className="bg-[#0f172a] text-slate-300 border-t border-slate-800 px-4 sm:px-6 py-6 text-xs">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1">
            <div className="font-mono font-bold text-white text-sm">
              {COMPANY_REQUISITES.brand} · {COMPANY_REQUISITES.shortName}
            </div>
            <div className="text-slate-400">
              ИНН {COMPANY_REQUISITES.inn} · КПП {COMPANY_REQUISITES.kpp} · ОГРН{" "}
              {COMPANY_REQUISITES.ogrn}
            </div>
            <div className="text-slate-400">
              {COMPANY_REQUISITES.warehouseAddress}
            </div>
          </div>

          <div className="space-y-1">
            <div className="font-mono text-slate-400 uppercase text-[10px]">
              Отдел оптовых продаж (ЮЛ и ИП, НДС 22%)
            </div>
            <div className="flex flex-wrap items-center gap-3 font-mono">
              <a
                href={COMPANY_REQUISITES.phoneHref}
                className="text-white hover:text-amber-400 font-semibold"
              >
                {COMPANY_REQUISITES.phoneDisplay}
              </a>
              <a
                href={`mailto:${COMPANY_REQUISITES.email}`}
                className="text-amber-400 hover:underline"
              >
                {COMPANY_REQUISITES.email}
              </a>
            </div>
            <div className="text-slate-400 font-mono">
              WhatsApp / MAX:{" "}
              <a
                href={COMPANY_REQUISITES.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-emerald-400 hover:underline"
              >
                {COMPANY_REQUISITES.messengerPhoneDisplay}
              </a>{" "}
              · Telegram:{" "}
              <a
                href={COMPANY_REQUISITES.telegramBotUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sky-400 hover:underline"
              >
                @ELAR_service_bot
              </a>
            </div>
          </div>

          <div className="space-y-1 md:text-right text-slate-400">
            <div className="font-mono text-slate-300">
              {COMPANY_REQUISITES.bank.name}
            </div>
            <div className="font-mono text-[11px]">
              Р/С {COMPANY_REQUISITES.bank.rs} · БИК {COMPANY_REQUISITES.bank.bik}
            </div>
            <div className="text-[11px] text-slate-500">
              Обработка данных по{" "}
              <a
                href="/privacy"
                className="text-slate-300 underline hover:text-amber-400"
              >
                152-ФЗ РФ
              </a>
              . Отгрузка кратно упаковкам от 30 000 ₽.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
