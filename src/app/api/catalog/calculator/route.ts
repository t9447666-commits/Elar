import { NextRequest, NextResponse } from "next/server";
import {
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
} {
  if (finish === "a2") return { materialTokens: ["a2", "а2", "нерж"] };
  if (finish === "a4") return { materialTokens: ["a4", "а4", "кислот"] };
  if (finish === "hdg") return { finishTokens: ["hdg", "горяч"] };
  if (finish === "st") return { finishTokens: ["st", "окс"] };
  return { finishTokens: ["zn", "цинк"] };
}

function findBestMatch(params: {
  standardQuery: string;
  diameter: string;
  lengthMin?: number;
  lengthMax?: number;
  finish: string;
  strengthClass?: string;
}): PublicProductDTO | null {
  const fTokens = getFinishTokensForAssembly(params.finish);
  const exact = searchPublicProductsAdvanced({
    standardQuery: params.standardQuery,
    diameter: params.diameter,
    lengthMin: params.lengthMin,
    lengthMax: params.lengthMax,
    strengthClass:
      params.finish === "a2" || params.finish === "a4"
        ? undefined
        : params.strengthClass,
    materialTokens: fTokens.materialTokens,
    finishTokens: fTokens.finishTokens,
    sortBy: "price_asc",
    limit: 5,
  });
  if (exact.length > 0) return exact[0];

  // Мягкий фолбэк без ограничения класса прочности (например для шайб/гаек)
  const soft = searchPublicProductsAdvanced({
    standardQuery: params.standardQuery,
    diameter: params.diameter,
    lengthMin: params.lengthMin,
    lengthMax: params.lengthMax,
    materialTokens: fTokens.materialTokens,
    finishTokens: fTokens.finishTokens,
    sortBy: "price_asc",
    limit: 5,
  });
  if (soft.length > 0) return soft[0];

  // Фолбэк только по стандарту и размеру
  const bare = searchPublicProductsAdvanced({
    standardQuery: params.standardQuery,
    diameter: params.diameter,
    lengthMin: params.lengthMin,
    lengthMax: params.lengthMax,
    sortBy: "price_asc",
    limit: 3,
  });
  return bare[0] ?? null;
}

export async function GET(request: NextRequest) {
  const guard = guardCatalogApi(request, "calculator", 60);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.message }, { status: guard.status });
  }

  const sp = request.nextUrl.searchParams;
  const mode = sp.get("mode") || "search";

  if (mode === "search") {
    const q = (sp.get("q") || "").trim();
    if (!q) {
      // Возвращаем популярные позиции с точным весом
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

  // Расчёт необходимой длины болта: толщина пакета + шайбы + гайка + выход резьбы (3 шага, мин. 4 мм)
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

  const bolt = findBestMatch({
    standardQuery: boltStd,
    diameter: diaRaw,
    lengthMin: recommendedLengthMm,
    lengthMax: recommendedLengthMm + 10,
    finish,
    strengthClass,
  });

  const nut = includeNut
    ? findBestMatch({
        standardQuery: nutStd,
        diameter: diaRaw,
        finish,
        strengthClass,
      })
    : null;

  const flatWasher =
    flatWashersPerNode > 0
      ? findBestMatch({
          standardQuery: "DIN 125",
          diameter: diaRaw,
          finish,
        })
      : null;

  const springWasher = includeSpringWasher
    ? findBestMatch({
        standardQuery: "DIN 127",
        diameter: diaRaw,
        finish,
      })
    : null;

  const torqueNm =
    finish === "a2" || finish === "a4"
      ? spec.torqueA2Nm
      : strengthClass === "10.9" || strengthClass === "12.9"
        ? spec.torque109Nm
        : spec.torque88Nm;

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
    components: [
      bolt ? { role: "Болт", qtyPerNode: 1, product: bolt } : null,
      nut ? { role: "Гайка", qtyPerNode: 1, product: nut } : null,
      flatWasher
        ? {
            role: "Шайба плоская",
            qtyPerNode: flatWashersPerNode,
            product: flatWasher,
          }
        : null,
      springWasher
        ? {
            role: "Шайба пружинная (гровер)",
            qtyPerNode: 1,
            product: springWasher,
          }
        : null,
    ].filter(Boolean),
  });
}
