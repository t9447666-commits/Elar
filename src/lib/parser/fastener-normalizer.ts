/**
 * Инженерный нормализатор крепежа ELAR 2.0:
 * - Маппинг стандартов и применимых аналогов DIN <-> ГОСТ <-> ISO
 * - Выделение диаметра, длины, покрытия, твердости и высокопрочного крепежа
 * - Двусторонний пересчет фасовок: Упаковка <-> Штуки <-> 1000 шт <-> КГ
 * - Расчет фиксируемой цены витрины (-1% .. -3% от эталона) и карантин аномалий (> 40%)
 */

export interface StandardAnalogGroup {
  primaryCode: string;
  standardType: "DIN" | "GOST" | "ISO";
  analogs: string[];
  title: string;
}

export const STANDARD_ANALOG_GROUPS: StandardAnalogGroup[] = [
  // Болты
  {
    primaryCode: "DIN 933",
    standardType: "DIN",
    analogs: ["ISO 4017", "ГОСТ 7798-70", "ГОСТ 7805-70"],
    title: "Болт с шестигранной головкой с полной резьбой",
  },
  {
    primaryCode: "ISO 4017",
    standardType: "ISO",
    analogs: ["DIN 933", "ГОСТ 7798-70", "ГОСТ 7805-70"],
    title: "Болт с шестигранной головкой с полной резьбой",
  },
  {
    primaryCode: "DIN 931",
    standardType: "DIN",
    analogs: ["ISO 4014", "ГОСТ 7798-70", "ГОСТ 7805-70"],
    title: "Болт с шестигранной головкой с неполной резьбой",
  },
  {
    primaryCode: "ISO 4014",
    standardType: "ISO",
    analogs: ["DIN 931", "ГОСТ 7798-70", "ГОСТ 7805-70"],
    title: "Болт с шестигранной головкой с неполной резьбой",
  },
  {
    primaryCode: "ГОСТ 7798-70",
    standardType: "GOST",
    analogs: ["DIN 933", "DIN 931", "ГОСТ 7805-70", "ISO 4017", "ISO 4014"],
    title: "Болт с шестигранной головкой (класс точности B)",
  },
  {
    primaryCode: "ГОСТ 7805-70",
    standardType: "GOST",
    analogs: ["DIN 933", "DIN 931", "ГОСТ 7798-70", "ISO 4017", "ISO 4014"],
    title: "Болт с шестигранной головкой (класс точности A)",
  },
  {
    primaryCode: "ГОСТ Р 52644-2006",
    standardType: "GOST",
    analogs: ["DIN 6914", "ГОСТ 22353-77"],
    title: "Болт высокопрочный с увеличенной шестигранной головкой",
  },
  {
    primaryCode: "DIN 6914",
    standardType: "DIN",
    analogs: ["ГОСТ Р 52644-2006", "ГОСТ 22353-77"],
    title: "Болт высокопрочный для металлоконструкций",
  },
  {
    primaryCode: "DIN 603",
    standardType: "DIN",
    analogs: ["ГОСТ 7802-81", "ISO 8677"],
    title: "Болт мебельный с полукруглой головкой и квадратным подголовком",
  },
  {
    primaryCode: "ГОСТ 7802-81",
    standardType: "GOST",
    analogs: ["DIN 603", "ISO 8677"],
    title: "Болт с увеличенной полукруглой головкой и квадратным подголовком",
  },
  {
    primaryCode: "DIN 6921",
    standardType: "DIN",
    analogs: ["ISO 4162"],
    title: "Болт с шестигранной головкой и фланцем",
  },
  {
    primaryCode: "DIN 444",
    standardType: "DIN",
    analogs: ["ГОСТ 3033-79"],
    title: "Болт откидной с ушком",
  },
  {
    primaryCode: "DIN 580",
    standardType: "DIN",
    analogs: ["ГОСТ 4751-73", "ISO 3266"],
    title: "Рым-болт кованый",
  },
  // Гайки
  {
    primaryCode: "DIN 934",
    standardType: "DIN",
    analogs: ["ISO 4032", "ГОСТ 5915-70", "ГОСТ 5927-70"],
    title: "Гайка шестигранная",
  },
  {
    primaryCode: "ISO 4032",
    standardType: "ISO",
    analogs: ["DIN 934", "ГОСТ 5915-70", "ГОСТ 5927-70"],
    title: "Гайка шестигранная нормальная",
  },
  {
    primaryCode: "ГОСТ 5915-70",
    standardType: "GOST",
    analogs: ["DIN 934", "ГОСТ 5927-70", "ISO 4032"],
    title: "Гайка шестигранная (класс точности B)",
  },
  {
    primaryCode: "ГОСТ 5927-70",
    standardType: "GOST",
    analogs: ["DIN 934", "ГОСТ 5915-70", "ISO 4032"],
    title: "Гайка шестигранная (класс точности A)",
  },
  {
    primaryCode: "DIN 985",
    standardType: "DIN",
    analogs: ["ISO 10511", "DIN 982"],
    title: "Гайка самоконтрящаяся низкая с нейлоновым кольцом",
  },
  {
    primaryCode: "DIN 982",
    standardType: "DIN",
    analogs: ["ISO 7040", "DIN 985"],
    title: "Гайка самоконтрящаяся высокая с нейлоновым кольцом",
  },
  {
    primaryCode: "DIN 439",
    standardType: "DIN",
    analogs: ["ГОСТ 5916-70", "ISO 4035"],
    title: "Гайка шестигранная низкая",
  },
  {
    primaryCode: "ГОСТ 5916-70",
    standardType: "GOST",
    analogs: ["DIN 439", "ISO 4035"],
    title: "Гайка шестигранная низкая",
  },
  {
    primaryCode: "DIN 1587",
    standardType: "DIN",
    analogs: ["ГОСТ 11860-85"],
    title: "Гайка колпачковая",
  },
  {
    primaryCode: "DIN 6923",
    standardType: "DIN",
    analogs: ["ISO 4161", "ГОСТ Р 50592-93"],
    title: "Гайка шестигранная с фланцем",
  },
  {
    primaryCode: "DIN 315",
    standardType: "DIN",
    analogs: ["ГОСТ 3032-76"],
    title: "Гайка-барашек",
  },
  {
    primaryCode: "DIN 935",
    standardType: "DIN",
    analogs: ["ГОСТ 5918-73"],
    title: "Гайка корончатая прорезная",
  },
  {
    primaryCode: "ГОСТ Р 52645-2006",
    standardType: "GOST",
    analogs: ["DIN 6915", "ГОСТ 22354-77"],
    title: "Гайка высокопрочная для металлоконструкций",
  },
  // Шайбы и кольца
  {
    primaryCode: "DIN 125",
    standardType: "DIN",
    analogs: ["ГОСТ 11371-78", "ISO 7089"],
    title: "Шайба плоская нормальная",
  },
  {
    primaryCode: "ГОСТ 11371-78",
    standardType: "GOST",
    analogs: ["DIN 125", "ISO 7089"],
    title: "Шайба плоская нормальная",
  },
  {
    primaryCode: "DIN 9021",
    standardType: "DIN",
    analogs: ["ГОСТ 6958-78", "ISO 7093"],
    title: "Шайба плоская увеличенная (кузовная)",
  },
  {
    primaryCode: "ГОСТ 6958-78",
    standardType: "GOST",
    analogs: ["DIN 9021", "ISO 7093"],
    title: "Шайба увеличенная",
  },
  {
    primaryCode: "DIN 127",
    standardType: "DIN",
    analogs: ["ГОСТ 6402-70", "DIN 7980"],
    title: "Шайба пружинная (гровер)",
  },
  {
    primaryCode: "ГОСТ 6402-70",
    standardType: "GOST",
    analogs: ["DIN 127", "DIN 7980"],
    title: "Шайба пружинная (гровер)",
  },
  {
    primaryCode: "DIN 7980",
    standardType: "DIN",
    analogs: ["ГОСТ 6402-70", "DIN 127"],
    title: "Шайба пружинная для винтов с цилиндрической головкой",
  },
  {
    primaryCode: "DIN 471",
    standardType: "DIN",
    analogs: ["ГОСТ 13942-86"],
    title: "Кольцо стопорное наружное для вала",
  },
  {
    primaryCode: "DIN 472",
    standardType: "DIN",
    analogs: ["ГОСТ 13943-86"],
    title: "Кольцо стопорное внутреннее для отверстий",
  },
  {
    primaryCode: "DIN 6916",
    standardType: "DIN",
    analogs: ["ГОСТ Р 52646-2006", "ГОСТ 22355-77"],
    title: "Шайба высокопрочная закаленная",
  },
  {
    primaryCode: "ГОСТ Р 52646-2006",
    standardType: "GOST",
    analogs: ["DIN 6916", "ГОСТ 22355-77"],
    title: "Шайба высокопрочная к болтам ГОСТ Р 52644",
  },
  // Винты
  {
    primaryCode: "DIN 912",
    standardType: "DIN",
    analogs: ["ГОСТ 11738-84", "ISO 4762"],
    title: "Винт с цилиндрической головкой и внутренним шестигранником",
  },
  {
    primaryCode: "ГОСТ 11738-84",
    standardType: "GOST",
    analogs: ["DIN 912", "ISO 4762"],
    title: "Винт с цилиндрической головкой и шестигранным углублением под ключ",
  },
  {
    primaryCode: "DIN 7991",
    standardType: "DIN",
    analogs: ["ISO 10642"],
    title: "Винт с потайной головкой и внутренним шестигранником",
  },
  {
    primaryCode: "DIN 7380",
    standardType: "DIN",
    analogs: ["ISO 7380"],
    title: "Винт с полукруглой головкой и внутренним шестигранником",
  },
  {
    primaryCode: "DIN 965",
    standardType: "DIN",
    analogs: ["ГОСТ 17475-80", "ISO 7046"],
    title: "Винт с потайной головкой и крестообразным шлицем",
  },
  {
    primaryCode: "ГОСТ 17475-80",
    standardType: "GOST",
    analogs: ["DIN 965", "ISO 7046"],
    title: "Винт с потайной головкой",
  },
  {
    primaryCode: "DIN 7985",
    standardType: "DIN",
    analogs: ["ГОСТ 17473-80", "ISO 7045"],
    title: "Винт с полуцилиндрической головкой и крестообразным шлицем",
  },
  {
    primaryCode: "ГОСТ 17473-80",
    standardType: "GOST",
    analogs: ["DIN 7985", "ISO 7045"],
    title: "Винт с полукруглой головкой",
  },
  {
    primaryCode: "DIN 84",
    standardType: "DIN",
    analogs: ["ГОСТ 1491-80", "ISO 1207"],
    title: "Винт с цилиндрической головкой и прямым шлицем",
  },
  {
    primaryCode: "DIN 913",
    standardType: "DIN",
    analogs: ["ГОСТ 11074-93", "ISO 4026"],
    title: "Винт установочный с плоским концом",
  },
  {
    primaryCode: "DIN 914",
    standardType: "DIN",
    analogs: ["ГОСТ 8878-93", "ISO 4027"],
    title: "Винт установочный с коническим концом",
  },
  {
    primaryCode: "DIN 916",
    standardType: "DIN",
    analogs: ["ГОСТ 28964-91", "ISO 4029"],
    title: "Винт установочный с засверленным концом",
  },
  // Шпильки, саморезы, шплинты, штифты, заклепки
  {
    primaryCode: "DIN 975",
    standardType: "DIN",
    analogs: ["DIN 976", "ГОСТ 22042-76"],
    title: "Шпилька резьбовая метровая",
  },
  {
    primaryCode: "DIN 976",
    standardType: "DIN",
    analogs: ["DIN 975", "ГОСТ 22042-76"],
    title: "Шпилька резьбовая",
  },
  {
    primaryCode: "DIN 571",
    standardType: "DIN",
    analogs: ["ГОСТ 11473-75"],
    title: "Шуруп по дереву с шестигранной головкой (глухарь)",
  },
  {
    primaryCode: "DIN 7981",
    standardType: "DIN",
    analogs: ["ISO 7049"],
    title: "Саморез с полукруглой головкой",
  },
  {
    primaryCode: "DIN 7982",
    standardType: "DIN",
    analogs: ["ISO 7050"],
    title: "Саморез с потайной головкой",
  },
  {
    primaryCode: "DIN 94",
    standardType: "DIN",
    analogs: ["ГОСТ 397-79", "ISO 1234"],
    title: "Шплинт разводной",
  },
  {
    primaryCode: "ГОСТ 397-79",
    standardType: "GOST",
    analogs: ["DIN 94", "ISO 1234"],
    title: "Шплинт разводной",
  },
  {
    primaryCode: "DIN 7",
    standardType: "DIN",
    analogs: ["ГОСТ 3128-70", "ISO 2338"],
    title: "Штифт цилиндрический незакаленный",
  },
  {
    primaryCode: "DIN 7337",
    standardType: "DIN",
    analogs: ["ISO 15977"],
    title: "Заклепка вытяжная комбинированная",
  },
];

const ANALOG_LOOKUP = new Map<string, string[]>();
for (const g of STANDARD_ANALOG_GROUPS) {
  ANALOG_LOOKUP.set(g.primaryCode.toUpperCase(), g.analogs);
}

export function getAnalogCodes(standardCode: string | null): string[] {
  if (!standardCode) return [];
  const norm = standardCode.trim().toUpperCase().replace(/\s+/g, " ");
  if (ANALOG_LOOKUP.has(norm)) {
    return ANALOG_LOOKUP.get(norm) ?? [];
  }
  // Строгое сопоставление по границе номера стандарта (чтобы DIN 1 или DIN 93 НЕ матчились на DIN 125 / DIN 933)
  const baseMatch = /^(?:DIN|ISO|ГОСТ(?:\s*Р)?)\s*\d{2,6}(?:-\d{2,4})?/i.exec(norm);
  if (!baseMatch) return [];
  const cleanCode = baseMatch[0].toUpperCase().replace(/\s+/g, " ");
  if (ANALOG_LOOKUP.has(cleanCode)) {
    return ANALOG_LOOKUP.get(cleanCode) ?? [];
  }
  const withoutYear = cleanCode.replace(/-\d{2,4}$/, "");
  for (const [key, list] of ANALOG_LOOKUP.entries()) {
    const keyNoYear = key.replace(/-\d{2,4}$/, "");
    if (keyNoYear === withoutYear) {
      return list;
    }
  }
  return [];
}

export interface ParsedFastenerAttributes {
  diameter: string | null;
  lengthMm: number | null;
  strengthClass: string | null;
  hardness: string | null;
  isHighStrength: boolean;
  coating: string | null;
  material: string | null;
  searchText: string;
}

/**
 * Извлекает инженерные параметры из названия и атрибутов крепежа.
 */
export function parseFastenerAttributes(
  name: string,
  standardName: string | null,
  rawAttributes: Array<{ code?: string; label?: string; optionLabel?: string }> = []
): ParsedFastenerAttributes {
  const attrMap = new Map<string, string>();
  for (const a of rawAttributes) {
    if (a.code && a.optionLabel) {
      attrMap.set(a.code, String(a.optionLabel).trim());
    }
  }

  // Диаметр и длина
  let diameter: string | null = attrMap.get("diametr") ?? null;
  if (diameter && /^\d+(?:[.,]\d+)?$/.test(diameter)) {
    diameter = `M${diameter.replace(",", ".")}`;
  }

  let lengthMm: number | null = null;
  const rawLen = attrMap.get("dlina");
  if (rawLen) {
    const num = Number.parseFloat(rawLen.replace(",", "."));
    if (Number.isFinite(num) && num > 0) lengthMm = num;
  }

  // Резервное извлечение размеров из названия (М12х50, M 16x65x65, 4,8x32)
  const dimMatch =
    /(?:[МM]\s*)?(\d+(?:[.,]\d+)?)\s*[xх*]\s*(\d+(?:[.,]\d+)?)/i.exec(name);
  if (dimMatch) {
    if (!diameter) {
      const hasM = /[МM]\s*\d/i.test(name);
      diameter = `${hasM ? "M" : ""}${dimMatch[1].replace(",", ".")}`;
    }
    if (!lengthMm) {
      const parsedLen = Number.parseFloat(dimMatch[2].replace(",", "."));
      if (Number.isFinite(parsedLen) && parsedLen > 0) lengthMm = parsedLen;
    }
  }

  // Класс прочности и твердость (высокопрочный крепеж)
  let strengthClass: string | null = attrMap.get("klass_procnosti") ?? null;
  if (!strengthClass) {
    const scMatch =
      /(?:кл\.?\s*пр\.?|прочн\.?)\s*(\d{1,2}(?:\.\d)?)|(\b(?:4\.6|4\.8|5\.6|5\.8|6\.8|8\.8|10\.9|12\.9)\b)|(\b(?:A2|A4|А2|А4)-(?:50|70|80)\b)/i.exec(
        name
      );
    if (scMatch) {
      strengthClass = (scMatch[1] ?? scMatch[2] ?? scMatch[3] ?? "")
        .replace(/А/g, "A")
        .toUpperCase();
    }
  }

  let hardness: string | null = attrMap.get("tverdost") ?? null;
  if (!hardness) {
    const hvMatch = /(\d{2,3}\s*HV|HRC\s*\d{2}(?:[-–]\d{2})?)/i.exec(name);
    if (hvMatch) {
      hardness = hvMatch[1].toUpperCase();
    }
  }

  const lowerName = name.toLowerCase();
  const isHighStrength =
    Boolean(
      strengthClass &&
        ["8.8", "10.9", "12.9", "10", "12"].includes(strengthClass.trim())
    ) ||
    Boolean(
      hardness &&
        /(?:200\s*HV|300\s*HV|HRC\s*(?:3[2-9]|4\d))/i.test(hardness)
    ) ||
    /высокопроч|40х|09г2с|30хгса|52644|din\s*6914/i.test(lowerName);

  // Покрытие и материал
  const coating =
    attrMap.get("pokrytie") ??
    attrMap.get("gruppa_pokrytii") ??
    (/горяч.*цинк|гор\.?\s*ц/i.test(lowerName)
      ? "Горячий цинк"
      : /желт.*цинк/i.test(lowerName)
        ? "Желтый цинк"
        : /цинк|цб/i.test(lowerName)
          ? "Цинк белый"
          : /оксид|черн|фосфат/i.test(lowerName)
            ? "Оксидированный / фосфат"
            : null);

  const material =
    attrMap.get("material") ??
    (/нерж|a2|a4|а2|а4|aisi/i.test(lowerName)
      ? "Нержавеющая сталь"
      : /латун/i.test(lowerName)
        ? "Латунь"
        : "Сталь");

  // Не вшиваем коды стандартов-аналогов в searchText карточки, чтобы DIN и ГОСТ не смешивались в прямой выдаче (#13)
  const searchTokens = [
    name,
    standardName ?? "",
    diameter ?? "",
    diameter && lengthMm ? `${diameter}x${lengthMm}` : "",
    diameter && lengthMm
      ? `${diameter.replace(/^M/i, "")}x${lengthMm}`
      : "",
    strengthClass ?? "",
    hardness ?? "",
    isHighStrength ? "высокопрочный" : "",
    coating ?? "",
    material ?? "",
  ]
    .join(" ")
    .toLowerCase()
    .replace(/х/g, "x")
    .replace(/м(?=\d)/g, "m")
    .replace(/\s+/g, " ")
    .trim();

  return {
    diameter,
    lengthMm,
    strengthClass,
    hardness,
    isHighStrength,
    coating,
    material,
    searchText: searchTokens,
  };
}

export interface PackagingPricesResult {
  packPieces: number;
  packWeightKg: number;
  weightPer1000Kg: number;
  pricePerPackRub: number;
  pricePerPieceRub: number;
  pricePerKgRub: number;
}

/**
 * Оценивает физически правдоподобную массу 1000 шт. стального крепежа (кг)
 * и исправляет распространённые ошибки поставщиков (граммы вместо кг, вес коробки вместо 1000 шт).
 */
export function sanitizeAndEstimateWeightPer1000Kg(params: {
  name?: string | null;
  diameter?: string | null;
  lengthMm?: number | null;
  rawWeightPer1000Kg?: number | null;
  packPieces?: number | null;
}): number {
  const raw =
    params.rawWeightPer1000Kg && Number.isFinite(params.rawWeightPer1000Kg) && params.rawWeightPer1000Kg > 0
      ? params.rawWeightPer1000Kg
      : 0;
  const packPieces =
    params.packPieces && Number.isFinite(params.packPieces) && params.packPieces > 0
      ? Math.round(params.packPieces)
      : 1;

  const diaNum = params.diameter
    ? Number.parseFloat(params.diameter.replace(/^[MМ]/i, "").replace(",", "."))
    : NaN;
  const lenNum =
    params.lengthMm && Number.isFinite(params.lengthMm) && params.lengthMm > 0
      ? params.lengthMm
      : NaN;
  const lower = (params.name || "").toLowerCase();

  let est = 0;
  if (Number.isFinite(diaNum) && diaNum >= 1.5 && diaNum <= 64) {
    if (/(?:^|\s)гайк/.test(lower)) {
      est = 0.011 * Math.pow(diaNum, 2.65);
    } else if (/(?:^|\s)шайб/.test(lower)) {
      est = /пружин|гровер|127|6402/.test(lower)
        ? 0.0034 * Math.pow(diaNum, 2.4)
        : 0.0042 * Math.pow(diaNum, 2.45);
    } else if (Number.isFinite(lenNum)) {
      const areaMm2 = (Math.PI * diaNum * diaNum) / 4;
      if (/шпильк|штанг|975|976/.test(lower)) {
        est = areaMm2 * lenNum * 0.00785 * 0.85;
      } else if (/саморез|шуруп/.test(lower)) {
        est = areaMm2 * lenNum * 0.00785 * 0.62;
      } else if (/анкер/.test(lower)) {
        est = areaMm2 * (lenNum + 1.5 * diaNum) * 0.00785 * 1.15;
      } else {
        est = areaMm2 * (lenNum + 1.15 * diaNum) * 0.00785 * 0.9;
      }
    }
  }

  if (est > 0) {
    const minOk = est * 0.25;
    const maxOk = est * 3.8;
    if (raw >= minOk && raw <= maxOk) {
      return Math.round(raw * 1000) / 1000;
    }
    if (raw > 0) {
      const div1000 = raw / 1000;
      if (div1000 >= minOk && div1000 <= maxOk) {
        return Math.round(div1000 * 1000) / 1000;
      }
      if (packPieces > 1) {
        const divPack = raw / packPieces;
        if (divPack >= minOk && divPack <= maxOk) {
          return Math.round(divPack * 1000) / 1000;
        }
      }
    }
    return Math.round(est * 1000) / 1000;
  }

  // Если диаметр/длина не распознаны, защищаем от очевидных граммов (> 1500 кг на 1000 шт)
  if (raw > 1500) {
    const divPack = packPieces > 1 ? raw / packPieces : 0;
    if (divPack >= 0.05 && divPack <= 1500) {
      return Math.round(divPack * 1000) / 1000;
    }
    return Math.round((raw / 1000) * 1000) / 1000;
  }

  return Math.round(raw * 1000) / 1000;
}

/**
 * Двусторонний пересчет цен "Упаковка <-> Штуки <-> 1000 шт <-> КГ".
 * Входная benchmarkPackPriceRub — цена эталона за 1 тарное место (упаковку).
 */
export function calculatePackAndUnitPrices(params: {
  benchmarkPriceRub: number;
  discountPercent: number;
  unit: string;
  quantityInPackaging: number | null;
  countInPackage: number | null;
  weightPer1000Kg: number | null;
  name?: string | null;
  diameter?: string | null;
  lengthMm?: number | null;
}): PackagingPricesResult {
  const discountedPackPrice =
    Math.round(
      params.benchmarkPriceRub * (1 - params.discountPercent / 100) * 100
    ) / 100;

  const unitNorm = params.unit.toLowerCase().trim();
  let packPieces =
    params.countInPackage && params.countInPackage > 0
      ? Math.round(params.countInPackage)
      : 1;
  let packWeightKg =
    unitNorm.startsWith("кг") && params.quantityInPackaging && params.quantityInPackaging > 0
      ? params.quantityInPackaging
      : 0;

  // Если цена за штуки/упак, а packPieces == 1, берем quantityInPackaging как кол-во штук
  if (
    (unitNorm.startsWith("шт") || unitNorm.startsWith("уп")) &&
    packPieces <= 1 &&
    params.quantityInPackaging &&
    params.quantityInPackaging > 1
  ) {
    packPieces = Math.round(params.quantityInPackaging);
  }

  const weightPer1000Kg = sanitizeAndEstimateWeightPer1000Kg({
    name: params.name,
    diameter: params.diameter,
    lengthMm: params.lengthMm,
    rawWeightPer1000Kg: params.weightPer1000Kg,
    packPieces,
  });

  // Если вес упаковки не задан, но известен вес 1000 шт и число штук в упаковке
  if (packWeightKg <= 0 && weightPer1000Kg > 0 && packPieces > 0) {
    packWeightKg = Math.round(((weightPer1000Kg * packPieces) / 1000) * 1000) / 1000;
  }

  // Если число штук не задано, но известен вес упаковки (в кг) и вес 1000 шт
  if (unitNorm.startsWith("кг") && packPieces <= 1 && packWeightKg > 0 && weightPer1000Kg > 0) {
    packPieces = Math.max(1, Math.round((packWeightKg * 1000) / weightPer1000Kg));
  }

  const pricePerPackRub = discountedPackPrice;
  const pricePerPieceRub =
    packPieces > 0
      ? Math.round((pricePerPackRub / packPieces) * 10000) / 10000
      : pricePerPackRub;

  let pricePerKgRub = 0;
  if (unitNorm.startsWith("кг") && packWeightKg > 0) {
    pricePerKgRub = Math.round((pricePerPackRub / packWeightKg) * 100) / 100;
  } else if (packWeightKg > 0) {
    pricePerKgRub = Math.round((pricePerPackRub / packWeightKg) * 100) / 100;
  } else if (weightPer1000Kg > 0 && pricePerPieceRub > 0) {
    pricePerKgRub =
      Math.round(((pricePerPieceRub * 1000) / weightPer1000Kg) * 100) / 100;
  }

  return {
    packPieces,
    packWeightKg,
    weightPer1000Kg,
    pricePerPackRub,
    pricePerPieceRub,
    pricePerKgRub,
  };
}

/**
 * Возвращает случайный дисконт в диапазоне [minPct, maxPct] (по умолчанию 1.0..3.0%),
 * фиксируемый в БД до следующего цикла обновления.
 */
export function generateFixedBenchmarkDiscount(
  minPct = 1.0,
  maxPct = 3.0
): number {
  const raw = minPct + Math.random() * (maxPct - minPct);
  return Math.round(raw * 100) / 100;
}

/**
 * Проверяет цену на технический сбой или падение > 40% (карантин).
 */
export function isPriceAnomalous(
  prevBenchmarkPrice: number | null,
  newBenchmarkPrice: number,
  maxDropPercent = 40
): { anomalous: boolean; reason: string | null } {
  if (!Number.isFinite(newBenchmarkPrice) || newBenchmarkPrice <= 0.05) {
    return { anomalous: true, reason: "Нулевая или копеечная цена эталона" };
  }
  if (prevBenchmarkPrice && prevBenchmarkPrice > 0) {
    const dropPct =
      ((prevBenchmarkPrice - newBenchmarkPrice) / prevBenchmarkPrice) * 100;
    if (dropPct > maxDropPercent) {
      return {
        anomalous: true,
        reason: `Резкий обвал цены на ${dropPct.toFixed(1)}% (> ${maxDropPercent}%)`,
      };
    }
  }
  return { anomalous: false, reason: null };
}
