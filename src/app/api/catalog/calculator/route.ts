import { NextRequest, NextResponse } from "next/server";
import {
  getCalculatorCascadeOptions,
  searchPublicProductsAdvanced,
  type PublicProductDTO,
} from "@/lib/db/public-queries";
import { guardCatalogApi } from "@/lib/security/shield";

// Справочные параметры метрической резьбы для инженерного расчёта болтового узла (DIN 933/934/125/127)
const THREAD_SPECS: Record<
  string,
  {
    pitchMm: number;
    nutHeightMm: number; // DIN 934 / ГОСТ 5915
    flatWasherThicknessMm: number; // DIN 125
    springWasherThicknessMm: number; // DIN 127
    holeDiameterMm: number; // Нормальный ряд отверстий
    torque88Nm: number; // Рекомендуемый момент затяжки кл. 8.8
    torque109Nm: number; // кл. 10.9
    torqueA2Nm: number; // нерж. А2-70
  }
> = {
  M5: { pitchMm: 0.8, nutHeightMm: 4.7, flatWasherThicknessMm: 1.0, springWasherThicknessMm: 1.3, holeDiameterMm: 5.5, torque88Nm: 5.5, torque109Nm: 8.1, torqueA2Nm: 4.0 },
  M6: { pitchMm: 1.0, nutHeightMm: 5.2, flatWasherThicknessMm: 1.6, springWasherThicknessMm: 1.6, holeDiameterMm: 6.6, torque88Nm: 9.5, torque109Nm: 14, torqueA2Nm: 6.9 },
  M8: { pitchMm: 1.25, nutHeightMm: 6.8, flatWasherThicknessMm: 1.6, springWasherThicknessMm: 2.0, holeDiameterMm: 9.0, torque88Nm: 23, torque109Nm: 34, torqueA2Nm: 17 },
  M10: { pitchMm: 1.5, nutHeightMm: 8.4, flatWasherThicknessMm: 2.0, springWasherThicknessMm: 2.2, holeDiameterMm: 11.0, torque88Nm: 46, torque109Nm: 68, torqueA2Nm: 33 },
  M12: { pitchMm: 1.75, nutHeightMm: 10.8, flatWasherThicknessMm: 2.5, springWasherThicknessMm: 2.5, holeDiameterMm: 13.5, torque88Nm: 79, torque109Nm: 117, torqueA2Nm: 57 },
  M14: { pitchMm: 2.0, nutHeightMm: 12.8, flatWasherThicknessMm: 2.5, springWasherThicknessMm: 3.0, holeDiameterMm: 15.5, torque88Nm: 126, torque109Nm: 185, torqueA2Nm: 91 },
  M16: { pitchMm: 2.0, nutHeightMm: 14.8, flatWasherThicknessMm: 3.0, springWasherThicknessMm: 3.5, holeDiameterMm: 17.5, torque88Nm: 195, torque109Nm: 285, torqueA2Nm: 140 },
  M20: { pitchMm: 2.5, nutHeightMm: 18.0, flatWasherThicknessMm: 3.0, springWasherThicknessMm: 4.0, holeDiameterMm: 22.0, torque88Nm: 385, torque109Nm: 560, torqueA2Nm: 270 },
  M24: { pitchMm: 3.0, nutHeightMm: 21.5, flatWasherThicknessMm: 4.0, springWasherThicknessMm: 5.0, holeDiameterMm: 26.0, torque88Nm: 660, torque109Nm: 970, torqueA2Nm: 470 },
  M30: { pitchMm: 3.5, nutHeightMm: 25.6, flatWasherThicknessMm: 4.0, springWasherThicknessMm: 6.0, holeDiameterMm: 33.0, torque88Nm: 1330, torque109Nm: 1950, torqueA2Nm: 940 },
};

const STANDARD_BOLT_LENGTHS = [
  10, 12, 14, 16, 20, 22, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 90,
  100, 110, 120, 130, 140, 150, 160, 180, 200, 220, 240, 260, 280, 300,
];

function getFinishTokensForAssembly(finish: string): {
  materialTokens?: string[];
  finishTokens?: string[];
  label: string;
} {
  if (finish === "a2") return { materialTokens: ["a2", "а2", "нерж"], label: "нерж. А2" };
  if (finish === "a4") return { materialTokens: ["a4", "а4", "кислот"], label: "нерж. А4" };
  if (finish === "hdg") return { finishTokens: ["hdg", "горяч"], label: "горячий цинк (HDG)" };
  if (finish === "st") return { finishTokens: ["st", "окс"], label: "сталь б/п (St)" };
  return { finishTokens: ["zn", "цинк"], label: "цинк (Zn)" };
}

/**
 * Отсеивает крепёж с мелким шагом резьбы (М16х1,5, М12х1,25) и левой резьбой (LH),
 * чтобы не скомплектовать несовместимую пару к основному шагу.
 */
function isCoarseRightHandThread(p: PublicProductDTO): boolean {
  const n = p.name.toLowerCase();
  if (/\blh\b|лев(?:ая|ой|ую)|мелк(?:ий|им|ого)\s+шаг/i.test(n)) {
    return false;
  }
  // Для гаек (lengthMm отсутствует) выражение вроде "М16х1,5" или "М12x1.25" означает мелкий шаг
  if (!p.lengthMm && /[mм]\d+\s*[xх]\s*\d+(?:[.,]\d+)?/i.test(n)) {
    return false;
  }
  // Для болтов/шпилек: "М16х1,5х60" или "М12x1.25x50" — тройное измерение с мелким шагом
  if (/[mм]\d+\s*[xх]\s*[0-3](?:[.,]\d+)?\s*[xх]\s*\d+/i.test(n)) {
    return false;
  }
  return true;
}

function sortCandidatesForAssembly(
  items: PublicProductDTO[],
  targetLengthMm?: number
): PublicProductDTO[] {
  return items.filter(isCoarseRightHandThread).sort((a, b) => {
    if (typeof targetLengthMm === "number") {
      const da = Math.abs((a.lengthMm ?? 9999) - targetLengthMm);
      const db = Math.abs((b.lengthMm ?? 9999) - targetLengthMm);
      if (Math.abs(da - db) > 0.1) return da - db;
    }
    const pa = a.pricePerPieceRub > 0 ? a.pricePerPieceRub : a.pricePerPackRub;
    const pb = b.pricePerPieceRub > 0 ? b.pricePerPieceRub : b.pricePerPackRub;
    return pa - pb;
  });
}

function findBestMatch(params: {
  standardQuery: string;
  diameter: string;
  lengthMin?: number;
  lengthMax?: number;
  finish: string;
  strengthClass?: string;
}): { product: PublicProductDTO | null; mismatchNote: string | null } {
  const fInfo = getFinishTokensForAssembly(params.finish);
  const isStainless = params.finish === "a2" || params.finish === "a4";

  // 1. Точное совпадение: стандарт + диаметр + длина + покрытие/материал + прочность
  const exact = sortCandidatesForAssembly(
    searchPublicProductsAdvanced({
      standardQuery: params.standardQuery,
      diameter: params.diameter,
      lengthMin: params.lengthMin,
      lengthMax: params.lengthMax,
      strengthClass: isStainless ? undefined : params.strengthClass,
      materialTokens: fInfo.materialTokens,
      finishTokens: fInfo.finishTokens,
      sortBy: "size_asc",
      limit: 30,
    }),
    params.lengthMin
  );
  if (exact.length > 0) {
    const picked = exact[0];
    if (
      params.lengthMin &&
      picked.lengthMm &&
      picked.lengthMm > params.lengthMin
    ) {
      return {
        product: picked,
        mismatchNote: `Ближайшая длина в наличии: ${picked.lengthMm} мм`,
      };
    }
    return { product: picked, mismatchNote: null };
  }

  // 2. Мягкий фолбэк в том же материале/покрытии без ограничения класса прочности (для шайб/гаек/болтов 5.8 вместо 8.8)
  const soft = sortCandidatesForAssembly(
    searchPublicProductsAdvanced({
      standardQuery: params.standardQuery,
      diameter: params.diameter,
      lengthMin: params.lengthMin,
      lengthMax: params.lengthMax,
      materialTokens: fInfo.materialTokens,
      finishTokens: fInfo.finishTokens,
      sortBy: "size_asc",
      limit: 30,
    }),
    params.lengthMin
  );
  if (soft.length > 0) {
    const picked = soft[0];
    const reqSc = params.strengthClass;
    const gotSc = picked.strengthClass;
    const scMismatch =
      !isStainless &&
      reqSc &&
      gotSc &&
      gotSc !== reqSc &&
      !(reqSc === "8.8" && gotSc === "8") &&
      !(reqSc === "10.9" && gotSc === "10") &&
      !(reqSc === "12.9" && gotSc === "12") &&
      !(reqSc === "5.8" && gotSc === "5");
    return {
      product: picked,
      mismatchNote: scMismatch
        ? `Внимание: кл. прочности ${gotSc} вместо запрошенного ${reqSc}`
        : null,
    };
  }

  // 3. Строгий запрет смешивания нержавейки (А2/А4) с обычной/оцинкованной сталью (гальваническая пара!)
  if (isStainless) {
    const altStainless = params.finish === "a2" ? "a4" : "a2";
    const altInfo = getFinishTokensForAssembly(altStainless);
    const altMatches = sortCandidatesForAssembly(
      searchPublicProductsAdvanced({
        standardQuery: params.standardQuery,
        diameter: params.diameter,
        lengthMin: params.lengthMin,
        lengthMax: params.lengthMax,
        materialTokens: altInfo.materialTokens,
        sortBy: "size_asc",
        limit: 25,
      }),
      params.lengthMin
    );
    if (altMatches.length > 0) {
      return {
        product: altMatches[0],
        mismatchNote: `Замена внутри нерж.: ${altInfo.label} (нет ${fInfo.label})`,
      };
    }
    return { product: null, mismatchNote: null };
  }

  // 4. Для HDG (горячий цинк) — безопасный фолбэк сначала на обычный цинк (Zn), а не на чёрную сталь
  if (params.finish === "hdg") {
    const znMatches = sortCandidatesForAssembly(
      searchPublicProductsAdvanced({
        standardQuery: params.standardQuery,
        diameter: params.diameter,
        lengthMin: params.lengthMin,
        lengthMax: params.lengthMax,
        strengthClass: params.strengthClass,
        finishTokens: ["zn", "цинк"],
        sortBy: "size_asc",
        limit: 25,
      }),
      params.lengthMin
    );
    if (znMatches.length > 0) {
      return {
        product: znMatches[0],
        mismatchNote: "Нет в горячем цинке (HDG) — подобран электроцинк (Zn)",
      };
    }
  }

  // 5. Фолбэк только по стандарту и размеру с обязательным предупреждением о замене покрытия/прочности
  const bare = sortCandidatesForAssembly(
    searchPublicProductsAdvanced({
      standardQuery: params.standardQuery,
      diameter: params.diameter,
      lengthMin: params.lengthMin,
      lengthMax: params.lengthMax,
      sortBy: "size_asc",
      limit: 25,
    }),
    params.lengthMin
  );
  if (bare.length > 0) {
    const picked = bare[0];
    return {
      product: picked,
      mismatchNote: `Аналог без точного совпадения (${picked.strengthClass ? `кл. ${picked.strengthClass}, ` : ""}${picked.coating || picked.material || "St"})`,
    };
  }

  return { product: null, mismatchNote: null };
}

export async function GET(request: NextRequest) {
  const guard = guardCatalogApi(request, "calculator", 60);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.message }, { status: guard.status });
  }

  const sp = request.nextUrl.searchParams;
  const mode = sp.get("mode") || "search";

  if (mode === "cascade") {
    const categorySlug = sp.get("categorySlug") || undefined;
    const standardCode = sp.get("standardCode") || undefined;
    const diameter = sp.get("diameter") || undefined;
    const lengthMmRaw = sp.get("lengthMm");
    const lengthMm = lengthMmRaw ? Number.parseFloat(lengthMmRaw) : undefined;

    const options = getCalculatorCascadeOptions({
      categorySlug,
      standardCode,
      diameter,
    });

    const items = searchPublicProductsAdvanced({
      categorySlug: categorySlug && categorySlug !== "all" ? categorySlug : undefined,
      standardQuery: standardCode && standardCode !== "all" ? standardCode : undefined,
      diameter: diameter && diameter !== "all" ? diameter : undefined,
      exactLengthMm:
        lengthMm && Number.isFinite(lengthMm) && lengthMm > 0
          ? lengthMm
          : undefined,
      sortBy: "size_asc",
      limit: 20,
    }).filter((p) => p.weightPer1000Kg > 0 || p.pieceWeightKg > 0);

    return NextResponse.json({ options, items });
  }

  if (mode === "search") {
    const q = (sp.get("q") || "").trim();
    if (!q) {
      const popular = searchPublicProductsAdvanced({
        q: "DIN 933 М12",
        limit: 8,
      }).filter((p) => p.weightPer1000Kg > 0 || p.pieceWeightKg > 0);
      return NextResponse.json({ items: popular });
    }
    const found = searchPublicProductsAdvanced({
      q,
      sortBy: "size_asc",
      limit: 20,
    }).filter((p) => p.weightPer1000Kg > 0 || p.pieceWeightKg > 0);
    return NextResponse.json({ items: found });
  }

  // Режим "assembly": инженерный конструктор болтового узла
  const diaRaw = (sp.get("diameter") || "M12").toUpperCase().replace("М", "M");
  const spec = THREAD_SPECS[diaRaw] ?? THREAD_SPECS.M12;
  const gripMm = Math.min(
    Math.max(Number.parseFloat(sp.get("gripMm") || "30") || 30, 2),
    260
  );
  const boltStd = sp.get("boltStd") || "DIN 933";
  const nutStd = sp.get("nutStd") || "DIN 934";
  const finish = sp.get("finish") || "zn";
  const strengthClass = sp.get("strength") || "8.8";
  const includeNut = sp.get("nut") !== "0";
  const flatWashersPerNode = Math.min(
    Math.max(Number.parseInt(sp.get("flatWashers") || "2", 10) || 0, 0),
    2
  );
  const includeSpringWasher = sp.get("springWasher") === "1";

  const washersTotal =
    flatWashersPerNode * spec.flatWasherThicknessMm +
    (includeSpringWasher ? spec.springWasherThicknessMm : 0);
  const nutTotal = includeNut ? spec.nutHeightMm : 0;
  const threadProtrusion = includeNut ? Math.max(4, spec.pitchMm * 2.5) : 0;
  const requiredMinLengthMm =
    Math.round((gripMm + washersTotal + nutTotal + threadProtrusion) * 10) / 10;

  const recommendedLengthMm =
    STANDARD_BOLT_LENGTHS.find((l) => l >= requiredMinLengthMm) ??
    Math.ceil(requiredMinLengthMm / 10) * 10;

  const lengthWindow = recommendedLengthMm >= 100 ? 40 : 25;

  let boltRes = findBestMatch({
    standardQuery: boltStd,
    diameter: diaRaw,
    lengthMin: recommendedLengthMm,
    lengthMax: recommendedLengthMm + lengthWindow,
    finish,
    strengthClass,
  });

  // Автопереход DIN 933 -> DIN 931 на длинных болтах, если полная резьба не выпускается в этой длине
  if (!boltRes.product && boltStd.toUpperCase() === "DIN 933") {
    const fallback931 = findBestMatch({
      standardQuery: "DIN 931",
      diameter: diaRaw,
      lengthMin: recommendedLengthMm,
      lengthMax: recommendedLengthMm + lengthWindow,
      finish,
      strengthClass,
    });
    if (fallback931.product) {
      boltRes = {
        product: fallback931.product,
        mismatchNote: fallback931.mismatchNote
          ? `Переход на DIN 931 (неполная резьба); ${fallback931.mismatchNote}`
          : "Для такой длины подобран DIN 931 (неполная резьба)",
      };
    }
  }

  const nutRes = includeNut
    ? findBestMatch({
        standardQuery: nutStd,
        diameter: diaRaw,
        finish,
        strengthClass,
      })
    : { product: null, mismatchNote: null };

  const flatWasherRes =
    flatWashersPerNode > 0
      ? findBestMatch({
          standardQuery: "DIN 125",
          diameter: diaRaw,
          finish,
        })
      : { product: null, mismatchNote: null };

  const springWasherRes = includeSpringWasher
    ? findBestMatch({
        standardQuery: "DIN 127",
        diameter: diaRaw,
        finish,
      })
    : { product: null, mismatchNote: null };

  const torqueNm =
    finish === "a2" || finish === "a4"
      ? spec.torqueA2Nm
      : strengthClass === "10.9" || strengthClass === "12.9"
        ? spec.torque109Nm
        : spec.torque88Nm;

  const missingRoles: string[] = [];
  if (!boltRes.product) missingRoles.push(`Болт ${boltStd} ${diaRaw}×${recommendedLengthMm}`);
  if (includeNut && !nutRes.product) missingRoles.push(`Гайка ${nutStd} ${diaRaw}`);
  if (flatWashersPerNode > 0 && !flatWasherRes.product) missingRoles.push(`Шайба DIN 125 ${diaRaw}`);
  if (includeSpringWasher && !springWasherRes.product) missingRoles.push(`Гровер DIN 127 ${diaRaw}`);

  return NextResponse.json({
    engineering: {
      diameter: diaRaw,
      gripMm,
      requiredMinLengthMm,
      recommendedLengthMm,
      holeDiameterMm: spec.holeDiameterMm,
      pitchMm: spec.pitchMm,
      torqueNm,
    },
    missingRoles,
    components: [
      boltRes.product
        ? {
            role: "Болт",
            qtyPerNode: 1,
            product: boltRes.product,
            mismatchNote: boltRes.mismatchNote,
          }
        : null,
      nutRes.product
        ? {
            role: "Гайка",
            qtyPerNode: 1,
            product: nutRes.product,
            mismatchNote: nutRes.mismatchNote,
          }
        : null,
      flatWasherRes.product
        ? {
            role: "Шайба плоская",
            qtyPerNode: flatWashersPerNode,
            product: flatWasherRes.product,
            mismatchNote: flatWasherRes.mismatchNote,
          }
        : null,
      springWasherRes.product
        ? {
            role: "Шайба пружинная (гровер)",
            qtyPerNode: 1,
            product: springWasherRes.product,
            mismatchNote: springWasherRes.mismatchNote,
          }
        : null,
    ].filter(Boolean),
  });
}
