"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import BulkSpecImporter from "./BulkSpecImporter";
import CheckoutModal from "./CheckoutModal";
import SiteFooter from "./SiteFooter";
import SizeMatrixGrid from "./SizeMatrixGrid";
import {
  buildPalletMessageText,
  getMessengerLinks,
} from "@/lib/integrations/messengers";
import {
  pushEcomAdd,
  pushEcomRemove,
  reachYmGoal,
} from "@/lib/analytics/ym";
import { fetchWithShield } from "@/lib/security/fetch-with-shield";
import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import {
  STRENGTH_CLASS_OPTIONS,
  resolveContextFilterProfile,
} from "@/lib/catalog/context-filters";
import type {
  CatalogSortBy,
  CatalogStatsDTO,
  FilterSuggestionsDTO,
  PublicCategoryDTO,
  PublicProductDTO,
} from "@/lib/db/public-queries";

interface CaliperTerminalProps {
  initialProducts: PublicProductDTO[];
  categories: PublicCategoryDTO[];
  initialStats: CatalogStatsDTO;
  initialDiameters?: string[];
  initialSuggestions?: FilterSuggestionsDTO;
}

interface CartItem {
  product: PublicProductDTO;
  pieces: number;
}

const ORDER_STORAGE_KEY = "elar_order_pieces_v2";
const LEGACY_PALLET_KEY = "elar_pallet_v1";
const MIN_ORDER_RUB = 30000;

const QUICK_HINTS = [
  "болт 933 м6 8.8",
  "болт гост 7798 м12",
  "шайба 12 DIN 125",
  "саморез 4,2х50 сверло",
  "гайка м16 DIN 934",
  "шпилька м12 1000",
];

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

function getDefaultPieceStep(p: PublicProductDTO): number {
  const price = getEffectivePiecePrice(p);
  if (price >= 100) return 10;
  if (price >= 15) return 50;
  return 100;
}

const MATERIAL_FILTER_OPTIONS: Array<{
  id: string;
  label: string;
  tokens: string[];
}> = [
  { id: "steel", label: "Сталь", tokens: ["сталь", "ст.", "углерод"] },
  { id: "a2", label: "Нерж. А2", tokens: ["a2", "а2", "12х18н10т"] },
  { id: "a4", label: "Нерж. А4", tokens: ["a4", "а4", "кислот"] },
  { id: "brass", label: "Латунь", tokens: ["латун", "л63"] },
  { id: "alu", label: "Алюминий", tokens: ["алюмин"] },
  { id: "pa", label: "Полиамид", tokens: ["полиамид", "нейлон", "па6"] },
];

interface SuggestInputProps {
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder: string;
  disabled?: boolean;
  inputType?: "text" | "number";
}

function SuggestInput({
  value,
  onChange,
  options,
  placeholder,
  disabled = false,
  inputType = "text",
}: SuggestInputProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filtered = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return options.slice(0, 12);
    return options
      .filter((opt) => opt.toLowerCase().includes(q))
      .slice(0, 12);
  }, [options, value]);

  return (
    <div ref={wrapRef} className="relative w-full">
      <div className="relative flex items-center">
        <input
          type={inputType}
          disabled={disabled}
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
          placeholder={placeholder}
          className="w-full px-3 py-1.5 rounded-md text-[13px] font-mono bg-[#f8fafc] text-[#0f172a] placeholder-slate-400 border border-slate-300 focus:border-[#d97706] focus:bg-white focus:outline-none disabled:opacity-40 pr-7"
        />
        {value && !disabled && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
            aria-label="Очистить поле"
            className="absolute right-2 text-xs text-slate-400 hover:text-slate-700"
          >
            ✕
          </button>
        )}
      </div>

      {open && !disabled && filtered.length > 0 && (
        <div className="absolute left-0 right-0 top-full mt-1 z-30 max-h-48 overflow-y-auto rounded-md bg-white border border-slate-300 shadow-lg py-1">
          {filtered.map((opt) => (
            <button
              key={opt}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onChange(opt);
                setOpen(false);
              }}
              className="w-full text-left px-3 py-1.5 text-[13px] font-mono text-[#0f172a] hover:bg-amber-50 hover:text-amber-900 transition-colors"
            >
              {opt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CaliperTerminal({
  initialProducts,
  categories,
  initialStats,
  initialDiameters,
  initialSuggestions,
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
  const [onlyLocalStock, setOnlyLocalStock] = useState(false);
  const [sortBy, setSortBy] = useState<CatalogSortBy>("size_asc");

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
  const [suggestions, setSuggestions] = useState<FilterSuggestionsDTO>(
    initialSuggestions ?? {
      standards: [],
      lengths: [],
      materials: [
        "Сталь",
        "A2 (нерж. AISI 304)",
        "A4 (кислот. AISI 316)",
        "Латунь",
        "40Х",
        "09Г2С",
      ],
      coatings: [
        "Цинк (Zn)",
        "Горячий цинк (HDG)",
        "Желтый цинк (YZN)",
        "Цинк-ламель (flZn)",
        "Оксидированный (Окс)",
        "Без покрытия (St)",
      ],
      strengthClasses: ["4.8", "5.8", "8.8", "10.9", "12.9", "A2-70", "A4-80"],
    }
  );
  const [stats, setStats] = useState<CatalogStatsDTO>(initialStats);
  const [loading, setLoading] = useState(false);

  const [activeAnalogTarget, setActiveAnalogTarget] =
    useState<PublicProductDTO | null>(initialProducts[0] ?? null);
  const [analogs, setAnalogs] = useState<PublicProductDTO[]>([]);
  const [loadingAnalogs, setLoadingAnalogs] = useState(false);

  const [cart, setCart] = useState<Record<string, CartItem>>({});
  const [cartHydrated, setCartHydrated] = useState(false);
  const [checkoutNotice, setCheckoutNotice] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "matrix" | "spec">("list");

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        const raw = window.localStorage.getItem(ORDER_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Record<string, CartItem>;
          if (parsed && typeof parsed === "object") {
            setCart(parsed);
          }
        } else {
          const legacyRaw = window.localStorage.getItem(LEGACY_PALLET_KEY);
          if (legacyRaw) {
            const legacy = JSON.parse(legacyRaw) as Record<
              string,
              { product: PublicProductDTO; packs?: number; pieces?: number }
            >;
            if (legacy && typeof legacy === "object") {
              const migrated: Record<string, CartItem> = {};
              for (const [k, v] of Object.entries(legacy)) {
                if (!v?.product) continue;
                const pcs =
                  typeof v.pieces === "number" && v.pieces > 0
                    ? v.pieces
                    : Math.max(
                        1,
                        (v.packs ?? 1) * Math.max(1, v.product.packPieces || 1)
                      );
                migrated[k] = { product: v.product, pieces: pcs };
              }
              setCart(migrated);
              window.localStorage.setItem(
                ORDER_STORAGE_KEY,
                JSON.stringify(migrated)
              );
            }
          }
        }
        const sp = new URLSearchParams(window.location.search);
        const qParam = sp.get("q")?.trim();
        if (qParam) setQuery(qParam);
        if (sp.get("import") === "1") {
          setViewMode("spec");
        }
      } catch {
        // ignore storage/url errors
      } finally {
        setCartHydrated(true);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    if (!cartHydrated) return;
    try {
      window.localStorage.setItem(ORDER_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart, cartHydrated]);

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [expandedAnalogSku, setExpandedAnalogSku] = useState<string | null>(null);
  const [maxCopiedToast, setMaxCopiedToast] = useState(false);
  const [tgLoading, setTgLoading] = useState(false);

  const activeFiltersCount =
    (selectedCategory !== "all" ? 1 : 0) +
    (onlyLocalStock ? 1 : 0) +
    (selectedDiameter !== "all" || customDiameter.trim().length > 0 ? 1 : 0) +
    (selectedLengthId !== "all" || exactLengthInput.trim().length > 0 ? 1 : 0) +
    (customStandard.trim().length > 0 || selectedSubtypeId !== null ? 1 : 0) +
    (selectedMaterialId !== null || customMaterial.trim().length > 0 ? 1 : 0) +
    (selectedFinishId !== null || customCoating.trim().length > 0 ? 1 : 0) +
    (selectedStrengthClass !== "all" ||
    customStrength.trim().length > 0 ||
    highStrengthOnly
      ? 1
      : 0);

  const hasFilters =
    query.trim().length > 0 ||
    selectedCategory !== "all" ||
    onlyLocalStock ||
    sortBy !== "size_asc" ||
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
  const displayedDiameters = useMemo(
    () =>
      hasFilters && dynamicDiameters
        ? dynamicDiameters
        : !hasFilters && initialDiameters && initialDiameters.length > 0
          ? ["all", ...initialDiameters]
          : contextProfile.diameters,
    [hasFilters, dynamicDiameters, initialDiameters, contextProfile.diameters]
  );

  // Полный автосброс фильтров при переходе в новую группу/позицию (#18)
  function resetParameterFilters() {
    setSelectedDiameter("all");
    setCustomDiameter("");
    setSelectedLengthId("all");
    setExactLengthInput("");
    setCustomStandard("");
    setSelectedMaterialId(null);
    setCustomMaterial("");
    setSelectedStrengthClass("all");
    setCustomStrength("");
    setSelectedSubtypeId(null);
    setSelectedFinishId(null);
    setCustomCoating("");
    setHighStrengthOnly(false);
    setExpandedAnalogSku(null);
  }

  function handleSelectCategory(slug: string) {
    setSelectedCategory(slug);
    setQuery("");
    resetParameterFilters();
    setActiveAnalogTarget(slug === "all" ? (initialProducts[0] ?? null) : null);
  }

  function handleResetAllFilters() {
    setSelectedCategory("all");
    setQuery("");
    setOnlyLocalStock(false);
    setSortBy("size_asc");
    resetParameterFilters();
    setActiveAnalogTarget(initialProducts[0] ?? null);
  }

  function handleApplyQuickHint(hint: string) {
    setSelectedCategory("all");
    resetParameterFilters();
    setQuery(hint);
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
        if (onlyLocalStock) sp.set("local", "1");
        sp.set("sort", sortBy);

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
        if (customCoating.trim()) {
          const cleanCoat = customCoating
            .replace(/\(([^)]+)\)/g, " $1 ")
            .trim()
            .split(/\s+/)[0];
          if (cleanCoat) finishList.push(cleanCoat);
        }
        if (finishList.length > 0) sp.set("finish", finishList.join(","));

        const materialList: string[] = [];
        if (matChip) materialList.push(...matChip.tokens);
        if (customMaterial.trim()) {
          const cleanMat = customMaterial.split("(")[0].trim();
          if (cleanMat) materialList.push(cleanMat);
        }
        if (materialList.length > 0) sp.set("material", materialList.join(","));

        if (highStrengthOnly) sp.set("hs", "1");

        const res = await fetchWithShield(`/api/catalog/search?${sp.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          products?: PublicProductDTO[];
          availableDiameters?: string[];
          suggestions?: FilterSuggestionsDTO;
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
        if (data.suggestions) {
          setSuggestions(data.suggestions);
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
    onlyLocalStock,
    sortBy,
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

  // Загрузка применимых аналогов для выбранной позиции (с раскрытием прямо в карточке)
  async function loadAnalogsFor(product: PublicProductDTO) {
    if (expandedAnalogSku === product.sku) {
      setExpandedAnalogSku(null);
      return;
    }
    setActiveAnalogTarget(product);
    setExpandedAnalogSku(product.sku);
    setLoadingAnalogs(true);
    try {
      const res = await fetchWithShield(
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

  function addPieces(product: PublicProductDTO, deltaPieces?: number) {
    const step = deltaPieces ?? getDefaultPieceStep(product);
    const piecePrice = getEffectivePiecePrice(product);
    const absPieces = Math.abs(step);

    if (step > 0) {
      reachYmGoal("add_to_pallet", {
        sku: product.sku,
        pieces: step,
        sumRub: Math.round(piecePrice * step),
        source: "terminal",
      });
      pushEcomAdd(
        {
          id: product.sku,
          name: product.name,
          price: piecePrice,
          category: product.categoryName || "Крепеж и метизы",
          variant: product.standardCode || undefined,
        },
        absPieces
      );
    } else if (step < 0) {
      pushEcomRemove(
        {
          id: product.sku,
          name: product.name,
          price: piecePrice,
          category: product.categoryName || "Крепеж и метизы",
        },
        absPieces
      );
    }

    setCart((prev) => {
      const existing = prev[product.sku];
      const nextPieces = (existing?.pieces ?? 0) + step;
      if (nextPieces <= 0) {
        const copy = { ...prev };
        delete copy[product.sku];
        return copy;
      }
      return {
        ...prev,
        [product.sku]: { product, pieces: nextPieces },
      };
    });
  }

  function setPieceCount(product: PublicProductDTO, rawCount: number) {
    const safeCount = Number.isFinite(rawCount)
      ? Math.max(0, Math.floor(rawCount))
      : 0;
    const prevCount = cart[product.sku]?.pieces ?? 0;
    const piecePrice = getEffectivePiecePrice(product);

    if (safeCount > prevCount) {
      reachYmGoal("add_to_pallet", {
        sku: product.sku,
        pieces: safeCount - prevCount,
        sumRub: Math.round(piecePrice * (safeCount - prevCount)),
        source: "terminal_input",
      });
      pushEcomAdd(
        {
          id: product.sku,
          name: product.name,
          price: piecePrice,
          category: product.categoryName || "Крепеж и метизы",
          variant: product.standardCode || undefined,
        },
        safeCount - prevCount
      );
    } else if (safeCount < prevCount) {
      pushEcomRemove(
        {
          id: product.sku,
          name: product.name,
          price: piecePrice,
          category: product.categoryName || "Крепеж и метизы",
        },
        prevCount - safeCount
      );
    }

    setCart((prev) => {
      if (safeCount <= 0) {
        const copy = { ...prev };
        delete copy[product.sku];
        return copy;
      }
      return {
        ...prev,
        [product.sku]: { product, pieces: safeCount },
      };
    });
  }

  function importSpecToOrder(
    entries: Array<{ product: PublicProductDTO; pieces: number }>
  ) {
    setCart((prev) => {
      const next = { ...prev };
      for (const { product, pieces } of entries) {
        const existing = next[product.sku];
        next[product.sku] = {
          product,
          pieces: (existing?.pieces ?? 0) + pieces,
        };
      }
      return next;
    });
  }

  const cartSummary = useMemo(() => {
    const items = Object.values(cart);
    let totalRub = 0;
    let totalPieces = 0;
    let totalWeightKg = 0;

    for (const item of items) {
      totalRub += getEffectivePiecePrice(item.product) * item.pieces;
      totalPieces += item.pieces;
      totalWeightKg += getEffectivePieceWeightKg(item.product) * item.pieces;
    }

    const progressPct = Math.min(
      100,
      Math.round((totalRub / MIN_ORDER_RUB) * 100)
    );
    const missingRub = Math.max(0, MIN_ORDER_RUB - totalRub);
    return {
      items,
      positionsCount: items.length,
      totalRub,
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

  const orderMessageText = useMemo(
    () =>
      buildPalletMessageText(
        cartSummary.items,
        cartSummary.totalRub,
        cartSummary.totalWeightKg
      ),
    [cartSummary.items, cartSummary.totalRub, cartSummary.totalWeightKg]
  );

  const messengerLinks = useMemo(
    () => getMessengerLinks(orderMessageText),
    [orderMessageText]
  );

  function handleMaxClick() {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(orderMessageText).catch(() => {});
      setMaxCopiedToast(true);
      setTimeout(() => setMaxCopiedToast(false), 4500);
    }
  }

  async function handleTelegramOrderClick(
    e: React.MouseEvent<HTMLAnchorElement>
  ) {
    if (cartSummary.items.length === 0) return;
    e.preventDefault();
    if (tgLoading) return;
    setTgLoading(true);
    const popup = window.open("about:blank", "_blank");
    if (popup) popup.opener = null;
    let targetUrl = messengerLinks.telegram;
    try {
      const res = await fetch("/api/pallet-share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartSummary.items.map(({ product, pieces }) => ({
            sku: product.sku,
            pieces,
          })),
          totalRub: cartSummary.totalRub,
          totalWeightKg: cartSummary.totalWeightKg,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { token?: string };
        if (data.token) {
          targetUrl = `${COMPANY_REQUISITES.telegramBotUrl}?start=${encodeURIComponent(data.token)}`;
        }
      }
    } catch {
      // fallback на messengerLinks.telegram
    } finally {
      setTgLoading(false);
    }
    if (popup && !popup.closed) {
      popup.location.href = targetUrl;
    } else {
      window.open(targetUrl, "_self");
    }
  }

  const diameterSuggestionOptions = useMemo(
    () => displayedDiameters.filter((d) => d !== "all"),
    [displayedDiameters]
  );
  const lengthSuggestionOptions = useMemo(
    () => suggestions.lengths.map((l) => String(l)),
    [suggestions.lengths]
  );

  function renderFilterSidebarContent() {
    return (
      <div className="space-y-4 text-sm">
        {/* Верхний заголовок фильтров + Сброс */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200">
          <div className="font-bold text-sm text-[#0f172a] uppercase font-mono">
            Фильтры подбора
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={handleResetAllFilters}
              className="text-xs font-mono font-semibold text-amber-700 hover:text-amber-900 underline"
            >
              Сбросить всё
            </button>
          )}
        </div>

        {/* #22: Фильтр «Только Склад Ломоносов / Петергоф» */}
        <button
          type="button"
          onClick={() => setOnlyLocalStock((v) => !v)}
          className={`w-full px-3 py-2.5 rounded-lg border text-left transition-all flex items-center justify-between gap-2 ${
            onlyLocalStock
              ? "bg-emerald-600 text-white border-emerald-700 shadow-sm"
              : "bg-emerald-50/70 hover:bg-emerald-50 text-[#0f172a] border-emerald-200"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                onlyLocalStock ? "bg-white" : "bg-emerald-600"
              }`}
            />
            <div className="min-w-0">
              <div className="text-[13px] font-bold leading-tight">
                Склад Ломоносов / Петергоф
              </div>
              <div
                className={`text-[11px] leading-tight mt-0.5 ${
                  onlyLocalStock ? "text-emerald-100" : "text-slate-600"
                }`}
              >
                В наличии · отгрузка сегодня
              </div>
            </div>
          </div>
          <span
            className={`text-[11px] font-mono font-bold px-1.5 py-0.5 rounded ${
              onlyLocalStock
                ? "bg-emerald-800 text-white"
                : "bg-white text-emerald-700 border border-emerald-200"
            }`}
          >
            {onlyLocalStock ? "ВКЛ" : "ВСЕ"}
          </span>
        </button>

        {/* 1. Стандарт (DIN / ГОСТ / ISO) */}
        <div className="space-y-2 pt-1">
          <div className="text-xs font-mono font-bold text-slate-700 uppercase">
            1. Стандарт (DIN / ГОСТ / ISO)
          </div>
          {contextProfile.subtypeChips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {contextProfile.subtypeChips.map((chip) => {
                const active = selectedSubtypeId === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() =>
                      setSelectedSubtypeId(active ? null : chip.id)
                    }
                    className={`px-2.5 py-1 rounded-md text-[13px] font-medium border transition-colors ${
                      active
                        ? "bg-[#1d4ed8] text-white border-[#1d4ed8]"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          )}
          <SuggestInput
            value={customStandard}
            onChange={setCustomStandard}
            options={suggestions.standards}
            placeholder="Свой: DIN 933, ГОСТ 7798..."
          />
        </div>

        {/* 2. Диаметр */}
        <div className="space-y-2 pt-2.5 border-t border-slate-200">
          <div className="text-xs font-mono font-bold text-slate-700 uppercase">
            2. Диаметр
          </div>
          <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto pr-0.5">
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
                  className={`px-2.5 py-1 rounded-md font-mono text-[13px] transition-colors border ${
                    active
                      ? "bg-[#d97706] text-white border-[#d97706] font-bold shadow-xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {d === "all" ? "Все" : d}
                </button>
              );
            })}
          </div>
          <SuggestInput
            value={customDiameter}
            onChange={(val) => {
              setCustomDiameter(val);
              if (val.trim()) setSelectedDiameter("all");
            }}
            options={diameterSuggestionOptions}
            placeholder="Свой диаметр: М12, 4.2..."
          />
        </div>

        {/* 3. Длина */}
        <div className="space-y-2 pt-2.5 border-t border-slate-200">
          <div className="text-xs font-mono font-bold text-slate-700 uppercase">
            3. Длина (мм)
          </div>
          {contextProfile.showLength ? (
            <>
              <div className="flex flex-wrap gap-1.5">
                {contextProfile.lengthPresets.map((lr) => {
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
                      className={`px-2.5 py-1 rounded-md font-mono text-[13px] border transition-colors ${
                        active
                          ? "bg-[#1d4ed8] text-white border-[#1d4ed8] font-semibold"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                      }`}
                    >
                      {lr.label}
                    </button>
                  );
                })}
              </div>
              <SuggestInput
                value={exactLengthInput}
                onChange={(val) => {
                  setExactLengthInput(val);
                  if (val.trim()) setSelectedLengthId("all");
                }}
                options={lengthSuggestionOptions}
                placeholder="Точная длина, мм (напр. 50)"
              />
            </>
          ) : (
            <div className="text-xs font-mono text-slate-500">
              Для этой группы выбирается только диаметр Ø
            </div>
          )}
        </div>

        {/* 4. Материал (#17: А2, А4, Латунь строго здесь) */}
        <div className="space-y-2 pt-2.5 border-t border-slate-200">
          <div className="text-xs font-mono font-bold text-slate-700 uppercase">
            4. Материал
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MATERIAL_FILTER_OPTIONS.map((mat) => {
              const active = selectedMaterialId === mat.id;
              return (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() =>
                    setSelectedMaterialId(active ? null : mat.id)
                  }
                  className={`px-2.5 py-1 rounded-md text-[13px] font-medium border transition-colors ${
                    active
                      ? "bg-cyan-700 text-white border-cyan-700 font-semibold"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {mat.label}
                </button>
              );
            })}
          </div>
          <SuggestInput
            value={customMaterial}
            onChange={setCustomMaterial}
            options={suggestions.materials}
            placeholder="Свой материал: 40Х, 09Г2С..."
          />
        </div>

        {/* 5. Покрытие (#17: только покрытия, без нержавейки и латуни) */}
        <div className="space-y-2 pt-2.5 border-t border-slate-200">
          <div className="text-xs font-mono font-bold text-slate-700 uppercase">
            5. Покрытие
          </div>
          <div className="flex flex-wrap gap-1.5">
            {contextProfile.finishChips.map((chip) => {
              const active = selectedFinishId === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() =>
                    setSelectedFinishId(active ? null : chip.id)
                  }
                  className={`px-2.5 py-1 rounded-md text-[13px] font-medium border transition-colors ${
                    active
                      ? "bg-emerald-700 text-white border-emerald-700 font-semibold"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
          <SuggestInput
            value={customCoating}
            onChange={setCustomCoating}
            options={suggestions.coatings}
            placeholder="Своё покрытие: HDG, YZN, RAL..."
          />
        </div>

        {/* 6. Класс прочности */}
        <div className="space-y-2 pt-2.5 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-mono font-bold text-slate-700 uppercase">
              6. Класс прочности
            </span>
            <button
              type="button"
              onClick={() => setHighStrengthOnly((v) => !v)}
              className={`px-2 py-0.5 rounded font-mono text-xs border transition-colors flex items-center gap-1 ${
                highStrengthOnly
                  ? "bg-amber-600 text-white border-amber-600 font-semibold"
                  : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100"
              }`}
            >
              Высокопроч.
            </button>
          </div>
          {contextProfile.showStrengthClasses && (
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCustomStrength("");
                  setSelectedStrengthClass("all");
                }}
                className={`px-2.5 py-1 rounded-md font-mono text-[13px] border transition-colors ${
                  !customStrength.trim() && selectedStrengthClass === "all"
                    ? "bg-[#0f172a] text-white border-[#0f172a] font-semibold"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                }`}
              >
                Все
              </button>
              {STRENGTH_CLASS_OPTIONS.map((sc) => {
                const active =
                  !customStrength.trim() && selectedStrengthClass === sc.value;
                return (
                  <button
                    key={sc.value}
                    type="button"
                    onClick={() => {
                      setCustomStrength("");
                      setSelectedStrengthClass(active ? "all" : sc.value);
                    }}
                    className={`px-2.5 py-1 rounded-md font-mono text-[13px] border transition-colors ${
                      active
                        ? "bg-[#d97706] text-white border-[#d97706] font-bold"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400"
                    }`}
                  >
                    {sc.label}
                  </button>
                );
              })}
            </div>
          )}
          <SuggestInput
            value={customStrength}
            onChange={(val) => {
              setCustomStrength(val);
              if (val.trim()) setSelectedStrengthClass("all");
            }}
            options={suggestions.strengthClasses}
            placeholder="Свой класс: 8.8, 10.9, A2-70..."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh flex flex-col bg-[#f8fafc] text-[#0f172a] overflow-x-clip">
      {/* 1. Шапка с очевидной навигацией «О компании / Доставка / Склад» (#21) */}
      <header className="bg-[#0f172a] text-white border-b border-[#1e293b]">
        <div className="max-w-[1760px] mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-md bg-[#d97706] flex items-center justify-center font-mono font-bold text-white text-sm sm:text-base shadow-inner shrink-0">
              EL
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold tracking-tight text-base sm:text-lg">
                  ELAR.GROUP
                </span>
                <span className="hidden sm:inline-block px-2 py-0.5 text-[11px] font-mono uppercase rounded bg-[#1e293b] text-amber-400 border border-slate-700">
                  Оптовый терминал B2B
                </span>
              </div>
              <div className="text-xs text-slate-300 leading-tight">
                <span className="hidden sm:inline">
                  Крепеж и метизы DIN · ГОСТ · ISO ·{" "}
                </span>
                <span className="font-mono text-emerald-400 tabular-nums">
                  {stats.productsCount.toLocaleString("ru-RU")} SKU
                </span>
                <span> · ЮЛ и ИП с НДС 22%</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs sm:text-[13px] font-mono">
            <Link
              href="/account"
              className="px-2.5 py-1.5 rounded bg-emerald-700/80 hover:bg-emerald-600 text-white border border-emerald-500/50 transition-colors font-semibold"
            >
              Кабинет ЮЛ/ИП
            </Link>
            <Link
              href="/calculator"
              className="hidden sm:inline-block px-2.5 py-1.5 rounded bg-[#1e293b] hover:bg-slate-700 text-sky-300 hover:text-sky-200 border border-slate-700 transition-colors font-semibold"
            >
              Калькулятор
            </Link>
            <Link
              href="/about#delivery"
              className="px-2.5 py-1.5 rounded bg-[#1e293b] hover:bg-slate-700 text-amber-300 hover:text-amber-200 border border-slate-700 transition-colors font-semibold"
            >
              Доставка и отгрузка
            </Link>
            <Link
              href="/about"
              className="hidden sm:inline-block px-2.5 py-1.5 rounded bg-[#1e293b] hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 transition-colors"
            >
              О компании
            </Link>
            <Link
              href="/contacts"
              className="hidden md:inline-block px-2.5 py-1.5 rounded bg-[#1e293b] hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 transition-colors"
            >
              Склад и контакты
            </Link>
            <Link
              href="/spravochnik"
              className="hidden xl:inline-block px-2.5 py-1.5 rounded bg-[#1e293b] hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 transition-colors"
            >
              Справочник
            </Link>
            <a
              href={COMPANY_REQUISITES.phoneHref}
              className="px-2.5 py-1.5 rounded bg-[#1e293b] hover:bg-slate-700 text-white border border-slate-700 transition-colors font-semibold"
            >
              <span className="sm:hidden">Позвонить</span>
              <span className="hidden sm:inline">
                {COMPANY_REQUISITES.phoneDisplay}
              </span>
            </a>
            <div className="flex items-center gap-1">
              <a
                href={messengerLinks.telegram}
                target="_blank"
                rel="noopener noreferrer"
                title="Заказать через Telegram"
                className="px-2 py-1.5 rounded bg-sky-600/20 hover:bg-sky-600/40 text-sky-300 border border-sky-500/30 transition-colors"
              >
                TG
              </a>
              <a
                href={messengerLinks.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                title="Написать в WhatsApp"
                className="px-2 py-1.5 rounded bg-emerald-600/20 hover:bg-emerald-600/40 text-emerald-300 border border-emerald-500/30 transition-colors"
              >
                WA
              </a>
              <a
                href={messengerLinks.max}
                target="_blank"
                rel="noopener noreferrer"
                title="Написать в MAX"
                className="px-2 py-1.5 rounded bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 transition-colors"
              >
                MAX
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* 2. Супер-Поисковик (укрупненный шрифт #20) и лента категорий */}
      <section className="bg-[#0f172a] text-white border-b border-slate-800 pb-3.5 pt-3 [overflow-anchor:none] sticky top-0 z-30 lg:static">
        <div className="max-w-[1760px] mx-auto px-3 sm:px-6 space-y-3">
          {/* Поисковая строка */}
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center bg-[#1e293b] border border-slate-600 focus-within:border-[#d97706] rounded-lg px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-lg transition-colors min-w-0">
              <svg
                className="w-5 h-5 text-amber-400 shrink-0 mr-3"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.85}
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
                placeholder="Поиск крепежа: болт 933 м6 8.8, гост 7798 м12х50, гайка м16..."
                className="w-full bg-transparent text-white placeholder-slate-400 text-base sm:text-lg focus:outline-none font-mono min-w-0"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Очистить поиск"
                  className="ml-2 text-xs sm:text-sm font-mono text-slate-300 hover:text-white px-2.5 py-1 rounded bg-slate-800 shrink-0"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Мобильная кнопка фильтров */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((v) => !v)}
              className={`lg:hidden shrink-0 px-3 py-3 rounded-lg text-sm font-mono font-semibold border transition-colors flex items-center gap-1.5 ${
                mobileFiltersOpen || activeFiltersCount > 0
                  ? "bg-[#d97706] text-white border-amber-400"
                  : "bg-[#1e293b] text-slate-200 border-slate-600"
              }`}
            >
              <svg
                className="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={1.85}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 4.5h18M6 12h12m-9 7.5h6"
                />
              </svg>
              <span>
                Фильтры{activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ""}
              </span>
            </button>
          </div>

          {/* Быстрые подсказки */}
          <div
            className={`flex items-center gap-2 text-xs sm:text-[13px] overflow-x-auto pb-0.5 ${
              query.trim() ? "hidden sm:flex" : "flex"
            } sm:flex-wrap`}
          >
            <span className="text-slate-400 shrink-0">Быстрый поиск:</span>
            {QUICK_HINTS.map((hint) => (
              <button
                key={hint}
                type="button"
                onClick={() => handleApplyQuickHint(hint)}
                className="shrink-0 px-2.5 py-1 rounded bg-[#1e293b] hover:bg-slate-700 text-slate-200 hover:text-amber-300 border border-slate-700 font-mono transition-colors"
              >
                {hint}
              </button>
            ))}
          </div>

          {/* Мобильная полоса быстрого выбора склада и диаметров */}
          <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-0.5">
            <button
              type="button"
              onClick={() => setOnlyLocalStock((v) => !v)}
              className={`shrink-0 px-2.5 py-1 rounded font-mono text-xs border ${
                onlyLocalStock
                  ? "bg-emerald-600 text-white border-emerald-400 font-bold"
                  : "bg-[#1e293b] text-emerald-300 border-emerald-700/60"
              }`}
            >
              Склад Ломоносов/Петергоф
            </button>
            {displayedDiameters.slice(0, 12).map((d) => {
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
                      ? "bg-[#d97706] text-white border-amber-400 font-bold"
                      : "bg-[#1e293b] text-slate-300 border-slate-700"
                  }`}
                >
                  {d === "all" ? "Все Ø" : d}
                </button>
              );
            })}
          </div>

          {/* Кассетная лента категорий с автосбросом фильтров (#18) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => handleSelectCategory("all")}
              className={`shrink-0 px-3.5 py-1.5 rounded-md text-[13px] sm:text-sm font-medium border transition-colors ${
                selectedCategory === "all"
                  ? "bg-white text-[#0f172a] border-white font-bold"
                  : "bg-[#1e293b] text-slate-200 border-slate-700 hover:text-white"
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
                  className={`shrink-0 px-3.5 py-1.5 rounded-md text-[13px] sm:text-sm font-medium border transition-colors ${
                    active
                      ? "bg-white text-[#0f172a] border-white font-bold"
                      : "bg-[#1e293b] text-slate-200 border-slate-700 hover:text-white"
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
        </div>
      </section>

      {/* Полоса очевидной информации о компании, доставке и условиях отгрузки (#21) */}
      <div className="bg-amber-50/90 border-b border-amber-200/80 text-[#0f172a]">
        <div className="max-w-[1760px] mx-auto px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-[13px]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>
              <strong>Поставщик:</strong> {COMPANY_REQUISITES.shortName} (с НДС 22%, ЭДО)
            </span>
            <span>
              <strong>Самовывоз:</strong> Склад Ломоносов / Петергоф (Пн–Пт 09:00–19:00)
            </span>
            <span>
              <strong>Доставка:</strong> СПб, ЛО, Москва и вся РФ (Деловые Линии, ПЭК, СДЭК)
            </span>
            <span>
              <strong>Мин. заказ:</strong> от 30 000 ₽ · расчёт поштучно
            </span>
          </div>
          <Link
            href="/about#delivery"
            className="font-mono font-semibold text-[#1d4ed8] hover:underline shrink-0"
          >
            Условия доставки и отгрузки →
          </Link>
        </div>
      </div>

      {/* Мобильная выдвижная шторка фильтров */}
      {mobileFiltersOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 flex justify-start">
          <div className="w-full max-w-sm bg-white h-full overflow-y-auto p-4 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <span className="font-bold text-base">Фильтры крепежа</span>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="px-3 py-1 rounded bg-slate-100 text-sm font-mono"
              >
                Готово ({products.length}) ✕
              </button>
            </div>
            {renderFilterSidebarContent()}
          </div>
        </div>
      )}

      {/* 3. Основная 3-колоночная рабочая область (#16): Левый сайдбар фильтров [3] + Выдача [6] + Ваш заказ [3] */}
      <main className="max-w-[1760px] w-full mx-auto px-3 sm:px-6 py-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start flex-1 [overflow-anchor:none]">
        {/* ЛЕВАЯ КОЛОНКА (десктоп): Сайдбар фильтров (#16, #10, #12, #17, #20, #22) */}
        <aside className="hidden lg:block lg:col-span-3 rounded-xl bg-white border border-[#e2e8f0] p-4 shadow-xs sticky top-4 max-h-[calc(100dvh-2rem)] overflow-y-auto">
          {renderFilterSidebarContent()}
        </aside>

        {/* ЦЕНТРАЛЬНАЯ КОЛОНКА: Выдача товаров, Шахматка или Импорт Excel */}
        <div className="lg:col-span-6 space-y-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-[#e2e8f0] rounded-lg p-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-[13px] font-semibold border transition-colors ${
                  viewMode === "list"
                    ? "bg-[#0f172a] text-white border-[#0f172a]"
                    : "bg-slate-50 text-[#475569] border-[#e2e8f0] hover:text-[#0f172a]"
                }`}
              >
                Список ({products.length}
                {products.length >= 60 ? "+" : ""})
              </button>
              <button
                type="button"
                onClick={() => setViewMode("matrix")}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-[13px] font-semibold border transition-colors ${
                  viewMode === "matrix"
                    ? "bg-[#0f172a] text-white border-[#0f172a]"
                    : "bg-slate-50 text-[#475569] border-[#e2e8f0] hover:text-[#0f172a]"
                }`}
              >
                Шахматка (Ø × L)
              </button>
              <button
                type="button"
                onClick={() => setViewMode("spec")}
                className={`px-3 py-1.5 rounded-md text-xs sm:text-[13px] font-semibold border transition-colors ${
                  viewMode === "spec"
                    ? "bg-[#d97706] text-white border-[#d97706]"
                    : "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100"
                }`}
              >
                Загрузить список / Excel
              </button>
            </div>

            {/* Сортировка выдачи (#14) */}
            {viewMode === "list" && (
              <div className="flex items-center gap-1.5 text-xs sm:text-[13px]">
                <span className="text-slate-500 font-mono hidden sm:inline">
                  Сортировка:
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as CatalogSortBy)}
                  aria-label="Сортировка позиций"
                  className="rounded-md border border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-xs sm:text-[13px] text-[#0f172a] focus:border-[#d97706] focus:outline-none"
                >
                  <option value="size_asc">По размеру: от меньшего (М3 → М48)</option>
                  <option value="stock_first">Сначала Склад Ломоносов / Петергоф</option>
                  <option value="price_asc">По цене за 1 шт. (возрастание)</option>
                </select>
              </div>
            )}
          </div>

          {viewMode === "spec" ? (
            <BulkSpecImporter onImportToOrder={importSpecToOrder} />
          ) : viewMode === "matrix" ? (
            <SizeMatrixGrid
              key={selectedCategory}
              categorySlug={selectedCategory}
              highStrengthOnly={highStrengthOnly}
              cartQuantities={Object.fromEntries(
                Object.entries(cart).map(([k, v]) => [k, v.pieces])
              )}
              onAddPieces={addPieces}
              onSelectForAnalogs={loadAnalogsFor}
            />
          ) : (
            <div
              className={`space-y-2.5 transition-opacity duration-150 ${
                loading ? "opacity-60" : "opacity-100"
              }`}
            >
              {products.length === 0 ? (
                <div className="rounded-lg bg-white border border-[#e2e8f0] p-6 sm:p-8 text-center space-y-3">
                  <div className="text-base font-semibold text-[#0f172a]">
                    По выбранным фильтрам позиции не найдены
                  </div>
                  <p className="text-sm text-[#475569]">
                    Попробуйте сбросить фильтры или отключить ограничение «Только Склад Ломоносов / Петергоф».
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetAllFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#d97706] hover:bg-[#b45309] text-white text-sm font-semibold transition-colors shadow-sm"
                    >
                      Сбросить все фильтры →
                    </button>
                  </div>
                </div>
              ) : (
                products.map((item) => {
                  const inCart = cart[item.sku];
                  const isSelected = activeAnalogTarget?.sku === item.sku;
                  const piecePrice = getEffectivePiecePrice(item);
                  const stepPcs = getDefaultPieceStep(item);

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
                          <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[#475569]">
                              #{item.sku}
                            </span>
                            {item.standardCode && (
                              <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1d4ed8] font-semibold">
                                {item.standardCode}
                              </span>
                            )}
                            {item.isHighStrength && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                                ВЫСОКОПРОЧ. {item.strengthClass ?? item.hardness ?? ""}
                              </span>
                            )}
                            {!item.isHighStrength && item.strengthClass && (
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                кл. {item.strengthClass}
                              </span>
                            )}
                            {item.material && item.material !== "Сталь" && (
                              <span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-200">
                                {item.material}
                              </span>
                            )}
                            {item.coating && (
                              <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                {item.coating}
                              </span>
                            )}
                          </div>

                          <Link
                            href={`/product/${item.slug}`}
                            className="block font-semibold text-[15px] sm:text-base text-[#0f172a] hover:text-[#1d4ed8] leading-snug"
                          >
                            {item.name}
                          </Link>

                          <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-[13px] text-[#475569]">
                            {item.diameter && (
                              <span className="font-mono">
                                Размер:{" "}
                                <strong className="text-[#0f172a]">
                                  {item.diameter}
                                  {item.lengthMm ? `×${item.lengthMm}` : ""}
                                </strong>
                              </span>
                            )}
                            {item.lomonosovQty > 0 && (
                              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-xs font-semibold">
                                Склад Ломоносов / Петергоф:{" "}
                                {item.lomonosovQty.toLocaleString("ru-RU")} шт.
                              </span>
                            )}
                            {item.remoteInStock && (
                              <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-mono text-xs">
                                Удалённый склад (1–2 дн.):{" "}
                                {item.remoteStockLabel || "в наличии"}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => loadAnalogsFor(item)}
                              className="text-[#1d4ed8] hover:underline font-medium inline-flex items-center gap-1"
                            >
                              Аналоги DIN/ГОСТ
                              {item.analogCodes.length > 0
                                ? ` (${item.analogCodes.length})`
                                : ""}
                            </button>
                          </div>
                        </div>

                        {/* Цена за 1 шт. и штучный ввод в «Ваш заказ» (#7, #15, #23) */}
                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 border-t sm:border-t-0 pt-2.5 sm:pt-0 border-slate-100">
                          <div className="text-left sm:text-right">
                            <div className="font-mono font-bold text-base sm:text-lg text-[#0f172a] tabular-nums">
                              {formatRub(piecePrice)} ₽{" "}
                              <span className="text-xs font-normal text-[#475569]">
                                / шт.
                              </span>
                            </div>
                            <div className="text-[11px] font-mono text-[#475569] tabular-nums">
                              с НДС 22%
                              {item.weightPer1000Kg > 0
                                ? ` · 1000 шт = ${item.weightPer1000Kg} кг`
                                : ""}
                            </div>
                          </div>

                          {inCart ? (
                            <div className="flex flex-col items-end gap-1">
                              <div className="inline-flex items-center rounded-md border border-[#d97706] bg-amber-50">
                                <button
                                  type="button"
                                  onClick={() => addPieces(item, -stepPcs)}
                                  className="px-2.5 py-1.5 font-mono font-bold text-amber-800 hover:bg-amber-100"
                                >
                                  −
                                </button>
                                <input
                                  type="number"
                                  inputMode="numeric"
                                  min={1}
                                  value={inCart.pieces}
                                  onChange={(e) => {
                                    const v = Number.parseInt(e.target.value, 10);
                                    if (Number.isFinite(v)) setPieceCount(item, v);
                                  }}
                                  aria-label="Количество штук"
                                  className="w-16 text-center bg-transparent font-mono text-xs sm:text-[13px] font-bold text-[#0f172a] tabular-nums focus:outline-none"
                                />
                                <span className="pr-1.5 font-mono text-[11px] text-amber-900">
                                  шт
                                </span>
                                <button
                                  type="button"
                                  onClick={() => addPieces(item, stepPcs)}
                                  className="px-2.5 py-1.5 font-mono font-bold text-amber-800 hover:bg-amber-100"
                                >
                                  +
                                </button>
                              </div>
                              <div className="flex items-center gap-1 text-[10px] font-mono">
                                {[100, 500, 1000].map((addN) => (
                                  <button
                                    key={addN}
                                    type="button"
                                    onClick={() => addPieces(item, addN)}
                                    className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-amber-100 text-slate-700 border border-slate-200"
                                  >
                                    +{addN}
                                  </button>
                                ))}
                              </div>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addPieces(item, stepPcs)}
                              className="px-3.5 py-2 rounded-md bg-[#d97706] hover:bg-[#b45309] text-white text-xs sm:text-[13px] font-semibold transition-colors shadow-sm whitespace-nowrap"
                            >
                              + В заказ ({stepPcs} шт.)
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Inline-блок применимых аналогов прямо внутри карточки */}
                      {expandedAnalogSku === item.sku && (
                        <div className="mt-3 pt-3 border-t border-slate-200 bg-slate-50/80 -mx-3.5 sm:-mx-4 px-3.5 sm:px-4 pb-1 rounded-b-lg">
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <div className="text-xs font-mono font-semibold text-[#0f172a]">
                              Применимые аналоги{" "}
                              {item.standardCode ? `для ${item.standardCode}` : ""}
                              {item.analogCodes.length > 0 && (
                                <span className="text-[#1d4ed8] font-normal ml-1.5">
                                  ({item.analogCodes.join(" · ")})
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => setExpandedAnalogSku(null)}
                              className="text-xs font-mono text-slate-500 hover:text-slate-800 px-1.5 py-0.5"
                            >
                              Свернуть ✕
                            </button>
                          </div>
                          {loadingAnalogs ? (
                            <div className="text-xs font-mono text-slate-500 py-2">
                              Поиск применимых аналогов...
                            </div>
                          ) : analogs.length === 0 ? (
                            <div className="text-xs text-slate-500 py-2">
                              Точных конструктивных аналогов этого размера в наличии не найдено.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {analogs.map((an) => {
                                const anInCart = cart[an.sku];
                                const anPiecePrice = getEffectivePiecePrice(an);
                                const anStep = getDefaultPieceStep(an);
                                return (
                                  <div
                                    key={an.sku}
                                    className="rounded-md bg-white border border-slate-200 p-2.5 flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="text-xs font-semibold text-[#0f172a] truncate">
                                        {an.name}
                                      </div>
                                      <div className="text-[11px] font-mono text-[#475569] tabular-nums">
                                        {formatRub(anPiecePrice)} ₽ / шт.
                                        {an.lomonosovQty > 0
                                          ? ` · Ломоносов: ${an.lomonosovQty.toLocaleString("ru-RU")} шт.`
                                          : ""}
                                      </div>
                                    </div>
                                    {anInCart ? (
                                      <span className="shrink-0 px-2 py-1 rounded bg-amber-100 text-amber-800 font-mono text-[11px] font-bold">
                                        {anInCart.pieces.toLocaleString("ru-RU")} шт.
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => addPieces(an, anStep)}
                                        className="shrink-0 px-2.5 py-1.5 rounded bg-[#d97706] hover:bg-[#b45309] text-white font-mono text-[11px] font-semibold"
                                      >
                                        +{anStep} шт
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* ПРАВАЯ КОЛОНКА: «Ваш заказ» (#23) + Компактный чертеж и Условия доставки (#21) */}
        <aside className="lg:col-span-3 space-y-4">
          <div className="rounded-xl bg-[#0f172a] text-white border border-slate-800 p-4 shadow-md sticky top-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-sm tracking-wide uppercase font-mono">
                Ваш заказ
              </div>
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-mono font-semibold ${
                  cartSummary.isReady
                    ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                    : "bg-amber-500/20 text-amber-300 border border-amber-500/40"
                }`}
              >
                {cartSummary.isReady ? "ГОТОВ К СЧЁТУ" : "ОПТ ОТ 30 000 ₽"}
              </span>
            </div>

            {/* Прогресс-бар до 30 000 ₽ */}
            <div>
              <div className="flex justify-between text-xs font-mono mb-1 tabular-nums">
                <span className="text-slate-200 font-semibold">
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
                  До минимального счёта осталось:{" "}
                  {formatRub(cartSummary.missingRub)} ₽
                </div>
              )}
            </div>

            {/* Сводка позиций, штук и веса */}
            <div className="grid grid-cols-3 gap-1.5 text-center bg-[#1e293b] rounded-lg p-2.5 border border-slate-700 font-mono">
              <div>
                <div className="text-[10px] text-slate-400">ПОЗИЦИЙ</div>
                <div className="text-sm font-bold tabular-nums">
                  {cartSummary.positionsCount}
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

            {/* Список позиций в заказе */}
            {cartSummary.items.length > 0 && (
              <div className="max-h-52 overflow-y-auto space-y-2 pr-1">
                {cartSummary.items.map(({ product, pieces }) => {
                  const pPrice = getEffectivePiecePrice(product);
                  return (
                    <div
                      key={product.sku}
                      className="flex items-center justify-between gap-2 text-xs bg-[#1e293b]/80 rounded p-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-slate-100">
                          {product.name}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 font-mono text-[11px] text-slate-300 tabular-nums">
                          <input
                            type="number"
                            min={1}
                            value={pieces}
                            onChange={(e) => {
                              const v = Number.parseInt(e.target.value, 10);
                              if (Number.isFinite(v)) setPieceCount(product, v);
                            }}
                            className="w-16 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-white text-center font-bold"
                          />
                          <span>шт. = {formatRub(pPrice * pieces)} ₽</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPieceCount(product, 0)}
                        className="text-slate-400 hover:text-red-400 px-1.5"
                        title="Удалить из заказа"
                      >
                        ✕
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              disabled={!cartSummary.isReady}
              onClick={() => {
                reachYmGoal("checkout_open", {
                  totalRub: Math.round(cartSummary.totalRub),
                  source: "terminal",
                });
                setCheckoutNotice(true);
              }}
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
                Или отправить заказ в мессенджер:
              </div>
              <div className="grid grid-cols-3 gap-1.5 text-xs font-mono">
                <a
                  href={messengerLinks.telegram}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleTelegramOrderClick}
                  className="py-1.5 rounded bg-sky-600/20 hover:bg-sky-600/40 text-sky-300 border border-sky-500/30 text-center transition-colors"
                >
                  {tgLoading ? "..." : "Telegram"}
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
                  onClick={handleMaxClick}
                  className="py-1.5 rounded bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 border border-indigo-500/30 text-center transition-colors"
                >
                  MAX
                </a>
              </div>
              {maxCopiedToast && (
                <div className="text-[11px] font-mono text-indigo-300 text-center bg-indigo-950/60 border border-indigo-500/30 rounded py-1 px-2">
                  Заказ скопирован в буфер — вставьте (Ctrl+V) в чате MAX
                </div>
              )}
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

            {/* Компактная инженерная схема и блок условий отгрузки (#21) */}
            <div className="pt-3 border-t border-slate-800 space-y-3">
              <div className="rounded-lg overflow-hidden border border-slate-700 bg-[#0f172a] aspect-[16/10] flex items-center justify-center">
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

              <div className="rounded-lg bg-[#1e293b]/70 border border-slate-700/80 p-3 space-y-1.5 text-xs text-slate-300">
                <div className="font-mono font-bold text-amber-400 uppercase text-[11px]">
                  Отгрузка и доставка B2B
                </div>
                <div>• Только ЮЛ и ИП · безнал с НДС 22% (УПД / ЭДО)</div>
                <div>• Склад самовывоза: Ломоносов / Петергоф</div>
                <div>• Отправка ТК по СПб, Москве и всей России</div>
                <div className="text-[11px] text-slate-400 pt-0.5">
                  По отдельным позициям удалённого склада менеджер при выставлении счёта может согласовать кратность заводской коробки.
                </div>
                <div className="pt-1 flex flex-wrap gap-3 font-mono text-[11px]">
                  <Link
                    href="/about#delivery"
                    className="text-sky-300 hover:underline"
                  >
                    Подробнее о доставке →
                  </Link>
                  <Link href="/contacts" className="text-slate-300 hover:underline">
                    Реквизиты →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </main>

      <SiteFooter />

      {/* Фиксированная нижняя панель «Ваш заказ» на смартфоне */}
      {cartSummary.totalPieces > 0 && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0f172a] text-white border-t border-slate-700 px-3 py-2.5 shadow-2xl">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setMobileCartOpen(true)}
              className="flex-1 text-left min-w-0"
            >
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm tabular-nums text-white">
                  {formatRub(cartSummary.totalRub)} ₽
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold ${
                    cartSummary.isReady
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {cartSummary.isReady ? "ГОТОВО" : `${cartSummary.progressPct}%`}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400 truncate">
                {cartSummary.positionsCount} поз. ·{" "}
                {cartSummary.totalPieces.toLocaleString("ru-RU")} шт. ·{" "}
                {cartSummary.totalWeightKg.toFixed(1)} кг
              </div>
            </button>
            <button
              type="button"
              onClick={() =>
                cartSummary.isReady
                  ? setCheckoutNotice(true)
                  : setMobileCartOpen(true)
              }
              className={`shrink-0 px-3.5 py-2 rounded-lg font-semibold text-xs transition-colors ${
                cartSummary.isReady
                  ? "bg-[#16a34a] text-white"
                  : "bg-[#d97706] text-white"
              }`}
            >
              {cartSummary.isReady ? "Счёт по ИНН →" : "Ваш заказ ↑"}
            </button>
          </div>
        </div>
      )}

      {/* Выезжающая шторка «Ваш заказ» для мобильных */}
      {mobileCartOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 flex items-end">
          <div className="w-full bg-[#0f172a] text-white rounded-t-2xl border-t border-slate-700 p-4 max-h-[85vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between">
              <div className="font-mono font-bold text-sm uppercase">
                Ваш заказ ({cartSummary.positionsCount} поз. ·{" "}
                {cartSummary.totalPieces.toLocaleString("ru-RU")} шт.)
              </div>
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                className="px-2.5 py-1 rounded bg-slate-800 text-xs font-mono text-slate-300"
              >
                Закрыть ✕
              </button>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {cartSummary.items.map(({ product, pieces }) => {
                const pPrice = getEffectivePiecePrice(product);
                const step = getDefaultPieceStep(product);
                return (
                  <div
                    key={product.sku}
                    className="flex items-center justify-between gap-2 text-xs bg-[#1e293b] rounded-lg p-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-medium text-slate-100">
                        {product.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {pieces.toLocaleString("ru-RU")} шт. ×{" "}
                        {formatRub(pPrice)} ₽ = {formatRub(pieces * pPrice)} ₽
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => addPieces(product, -step)}
                        className="px-2 py-1 rounded bg-slate-700 font-mono font-bold"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={() => addPieces(product, step)}
                        className="px-2 py-1 rounded bg-slate-700 font-mono font-bold"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => setPieceCount(product, 0)}
                        className="px-2 py-1 text-red-400"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={!cartSummary.isReady}
              onClick={() => {
                setMobileCartOpen(false);
                setCheckoutNotice(true);
              }}
              className={`w-full py-3 rounded-lg font-semibold text-sm ${
                cartSummary.isReady
                  ? "bg-[#16a34a] text-white"
                  : "bg-slate-800 text-slate-400"
              }`}
            >
              {cartSummary.isReady
                ? "Оформить счёт по ИНН →"
                : `Добавьте ещё на ${formatRub(cartSummary.missingRub)} ₽`}
            </button>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono">
              <a
                href={messengerLinks.telegram}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleTelegramOrderClick}
                className="py-2 rounded bg-sky-600/20 text-sky-300 border border-sky-500/30 text-center"
              >
                {tgLoading ? "..." : "Telegram"}
              </a>
              <a
                href={messengerLinks.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="py-2 rounded bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 text-center"
              >
                WhatsApp
              </a>
              <a
                href={messengerLinks.max}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleMaxClick}
                className="py-2 rounded bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 text-center"
              >
                MAX
              </a>
            </div>
            {maxCopiedToast && (
              <div className="text-[11px] font-mono text-indigo-300 text-center bg-indigo-950/60 border border-indigo-500/30 rounded py-1.5 px-2">
                Список скопирован — вставьте в чат MAX
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
