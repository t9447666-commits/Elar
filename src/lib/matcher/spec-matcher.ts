import { getDb } from "@/lib/db";
import { getBlueprintPath } from "@/lib/media/blueprint-map";
import type { PublicProductDTO } from "@/lib/db/public-queries";
import { getAnalogCodes } from "@/lib/parser/fastener-normalizer";

export type RequestedUnit = "шт" | "тыс.шт" | "кг" | "уп";
export type MatchConfidence = "EXACT" | "ANALOG" | "NOT_FOUND";

export interface ParsedSpecLine {
  lineNumber: number;
  rawLine: string;
  cleanedQuery: string;
  itemKind: string | null;
  standardCode: string | null;
  diameter: string | null;
  threadPitch: number | null;
  lengthMm: number | null;
  strengthClass: string | null;
  wantsStainless: boolean;
  wantsBrass: boolean;
  wantsHotZinc: boolean;
  wantsZinc: boolean;
  wantsBlack: boolean;
  requestedQty: number;
  requestedUnit: RequestedUnit;
  hasExplicitQty: boolean;
}

export interface MatchedSpecItem {
  lineNumber: number;
  rawLine: string;
  parsed: {
    itemKind: string | null;
    standardCode: string | null;
    diameter: string | null;
    threadPitch?: number | null;
    lengthMm: number | null;
    strengthClass: string | null;
    requestedQty: number;
    requestedUnit: RequestedUnit;
    hasExplicitQty: boolean;
  };
  confidence: MatchConfidence;
  score: number;
  note: string | null;
  matchedProduct: PublicProductDTO | null;
  recommendedPacks: number;
  resultingPieces: number;
  resultingWeightKg: number;
  lineTotalRub: number;
  alternatives: PublicProductDTO[];
}

export interface SpecMatchSummary {
  items: MatchedSpecItem[];
  totalLines: number;
  matchedCount: number;
  exactCount: number;
  analogCount: number;
  notFoundCount: number;
  totalPacks: number;
  totalPieces: number;
  totalWeightKg: number;
  totalRub: number;
}

interface CandidateRow {
  id: number;
  sku: string;
  slug: string;
  name: string;
  categorySlug: string | null;
  categoryName: string | null;
  standardCode: string | null;
  analogCodesJson: string | null;
  diameter: string | null;
  lengthMm: number | null;
  strengthClass: string | null;
  hardness: string | null;
  isHighStrength: number;
  coating: string | null;
  material: string | null;
  unit: string;
  packPieces: number;
  packWeightKg: number;
  weightPer1000Kg: number;
  pricePerPackRub: number;
  pricePerPieceRub: number;
  pricePerKgRub: number;
  managerDiscountPercent: number;
  benchmarkInStock: number;
}

const ITEM_KINDS: Array<{
  kind: string;
  categoryHint: string[];
  rx: RegExp;
  excludeNameRx?: RegExp;
}> = [
  { kind: "рым-болт", categoryHint: ["rym-bolt", "takelazh"], rx: /рым[-\s]*болт/i },
  { kind: "рым-гайка", categoryHint: ["rym-gajka", "takelazh"], rx: /рым[-\s]*гайк/i },
  {
    kind: "болт",
    categoryHint: ["bolty"],
    rx: /(?:^|\s)болт(?:ы|а|ов)?(?:\s|$)/i,
    excludeNameRx: /^рым[-\s]*болт|анкер[-\s]*болт/i,
  },
  {
    kind: "гайка",
    categoryHint: ["gajki"],
    rx: /(?:^|\s)гайк(?:а|и|ек)?(?:\s|$)/i,
    excludeNameRx: /^рым[-\s]*гайк/i,
  },
  {
    kind: "шайба",
    categoryHint: ["shajbyi", "kolca-shajby-stopornye"],
    rx: /(?:^|\s)(?:шайб(?:а|ы)?|гровер)(?:\s|$)/i,
  },
  { kind: "винт", categoryHint: ["vinty"], rx: /(?:^|\s)винт(?:ы|а|ов)?(?:\s|$)/i },
  {
    kind: "шпилька",
    categoryHint: ["shpilki-shtangi", "santekhshpilka"],
    rx: /(?:^|\s)(?:шпильк(?:а|и)?|штанг(?:а|и)?)(?:\s|$)/i,
  },
  {
    kind: "саморез",
    categoryHint: ["shurupy-samorezy"],
    rx: /(?:^|\s)(?:саморез(?:ы)?|шуруп(?:ы)?)(?:\s|$)/i,
  },
  { kind: "анкер", categoryHint: ["ankery"], rx: /(?:^|\s)анкер(?:ы|ный|а)?(?:\s|$)/i },
  {
    kind: "заклепка",
    categoryHint: ["zaklyopki"],
    rx: /(?:^|\s)закл[её]пк(?:а|и)?(?:\s|$)/i,
  },
  { kind: "дюбель", categoryHint: ["dyubelnaya-tekhnika"], rx: /(?:^|\s)дюбел[ьяи](?:\s|$)/i },
  { kind: "шплинт", categoryHint: ["shplinty"], rx: /(?:^|\s)шплинт(?:ы)?(?:\s|$)/i },
  { kind: "штифт", categoryHint: ["shtift"], rx: /(?:^|\s)штифт(?:ы)?(?:\s|$)/i },
  { kind: "хомут", categoryHint: ["homuty"], rx: /(?:^|\s)хомут(?:ы)?(?:\s|$)/i },
  { kind: "гвоздь", categoryHint: ["gvozdi"], rx: /(?:^|\s)гвозд[ьияей](?:\s|$)/i },
];

function mapCandidateToDTO(r: CandidateRow): PublicProductDTO {
  const factor = Math.max(0, 1 - (r.managerDiscountPercent || 0) / 100);
  let analogCodes: string[] = [];
  if (r.analogCodesJson) {
    try {
      const parsed = JSON.parse(r.analogCodesJson);
      if (Array.isArray(parsed)) analogCodes = parsed.map(String);
    } catch {
      analogCodes = [];
    }
  }
  const safePackPieces = Math.max(1, r.packPieces || 1);
  const rawPiecePrice =
    r.pricePerPieceRub > 0
      ? r.pricePerPieceRub
      : r.pricePerPackRub / safePackPieces;
  const pieceWeightKg =
    r.weightPer1000Kg > 0
      ? r.weightPer1000Kg / 1000
      : r.packWeightKg > 0
        ? r.packWeightKg / safePackPieces
        : 0;

  return {
    id: r.id,
    sku: r.sku,
    slug: r.slug,
    name: r.name,
    categorySlug: r.categorySlug,
    categoryName: r.categoryName,
    standardCode: r.standardCode,
    analogCodes,
    diameter: r.diameter,
    lengthMm: r.lengthMm,
    strengthClass: r.strengthClass,
    hardness: r.hardness,
    isHighStrength: r.isHighStrength === 1,
    coating: r.coating,
    material: r.material,
    unit: r.unit,
    packPieces: safePackPieces,
    packWeightKg: r.packWeightKg || 0,
    pieceWeightKg: Math.round(pieceWeightKg * 100000) / 100000,
    weightPer1000Kg: r.weightPer1000Kg || 0,
    pricePerPackRub: Math.round(r.pricePerPackRub * factor * 100) / 100,
    pricePerPieceRub: Math.round(rawPiecePrice * factor * 10000) / 10000,
    pricePerKgRub: Math.round(r.pricePerKgRub * factor * 100) / 100,
    inStock: r.benchmarkInStock === 1,
    lomonosovQty: 0,
    remoteInStock: r.benchmarkInStock === 1,
    remoteStockLabel: r.benchmarkInStock === 1 ? "в наличии" : null,
    blueprintPath: getBlueprintPath(r.categoryName || r.name),
    packVariants: [],
  };
}

function normalizeUnitToken(rawUnit: string): RequestedUnit {
  const u = rawUnit.toLowerCase().replace(/\./g, "").trim();
  if (u.includes("тыс")) return "тыс.шт";
  if (u === "кг" || u.startsWith("килогр")) return "кг";
  if (u.startsWith("уп") || u.startsWith("кор") || u.startsWith("пач") || u.startsWith("ящ")) {
    return "уп";
  }
  return "шт";
}

const UNIT_ONLY_RX =
  /^(шт\.?|штук|тыс\.?\s*шт\.?|кг\.?|килогр(?:амм)?\.?|уп\.?|упак\.?|кор\.?|пач\.?|ящ\.?)$/i;

const COMBINED_CELL_QTY_RX =
  /^(\d{1,3}(?:\s+\d{3})+|\d+)(?:[.,]\d+)?\s*(шт\.?|штук|тыс\.?\s*шт\.?|кг\.?|килогр(?:амм)?\.?|уп\.?|упак\.?|кор\.?|пач\.?|ящ\.?)?$/i;

function parseNumericToken(raw: string): number | null {
  const cleaned = raw.trim();
  if (!/^(\d{1,3}(?:\s+\d{3})+|\d+)(?:[.,]\d+)?$/.test(cleaned)) {
    return null;
  }
  const normalized = cleaned.replace(/\s+/g, "").replace(",", ".");
  const val = Number.parseFloat(normalized);
  return Number.isFinite(val) && val > 0 ? val : null;
}

/**
 * Разбирает одну строку заявки (текст, TSV из Excel или CSV с точкой с запятой).
 * Аккуратно отделяет номер строки, стандарт, размер, шаг резьбы и класс прочности от количества.
 */
export function parseSpecLine(rawLine: string, lineNumber: number): ParsedSpecLine | null {
  let working = rawLine.replace(/[\u00A0\u202F\u2009]/g, " ").trim();
  if (!working) return null;

  // Отсекаем строки-шапки таблиц Excel ("Наименование | Кол-во | Ед.изм")
  if (
    /^(?:№|#|п\/п|наименование|номенклатура|товар|позиция|артикул)(?:[\s\t;|.,]|$)/i.test(
      working
    ) &&
    !/\d+\s*[xх*×]\s*\d+|din\s*\d|гост\s*\d|[мm]\s*\d/i.test(working)
  ) {
    return null;
  }

  let requestedQty = 1;
  let requestedUnit: RequestedUnit = "уп";
  let hasExplicitQty = false;

  // 1. Если строка разделена табуляцией или ';' (копипаст из Excel / CSV)
  let cells = working
    .split(/\t|;/)
    .map((c) => c.trim())
    .filter(Boolean);

  if (cells.length >= 2) {
    // Убираем первую колонку п/п ("1", "12."), если следом идёт наименование
    if (cells.length >= 3 && /^\d{1,4}[.)]?$/.test(cells[0])) {
      cells = cells.slice(1);
    }

    // Ищем с конца колонки количества и единицы измерения ("Кол-во | Ед.изм" и "Ед.изм | Кол-во")
    const last = cells[cells.length - 1];
    const prev = cells[cells.length - 2];

    const lastIsUnit = UNIT_ONLY_RX.exec(last);
    const prevNum = parseNumericToken(prev);
    const prevIsUnit = UNIT_ONLY_RX.exec(prev);
    const lastNum = parseNumericToken(last);
    const combinedLast = COMBINED_CELL_QTY_RX.exec(last);

    if (lastIsUnit && prevNum !== null) {
      requestedQty = prevNum;
      requestedUnit = normalizeUnitToken(lastIsUnit[1]);
      hasExplicitQty = true;
      working = cells.slice(0, -2).join(" ");
    } else if (prevIsUnit && lastNum !== null) {
      requestedQty = lastNum;
      requestedUnit = normalizeUnitToken(prevIsUnit[1]);
      hasExplicitQty = true;
      working = cells.slice(0, -2).join(" ");
    } else if (combinedLast) {
      const parsedLastNum = parseNumericToken(
        last.replace(
          /\s*(шт\.?|штук|тыс\.?\s*шт\.?|кг\.?|килогр(?:амм)?\.?|уп\.?|упак\.?|кор\.?|пач\.?|ящ\.?)\s*$/i,
          ""
        )
      );
      if (parsedLastNum !== null) {
        requestedQty = parsedLastNum;
        requestedUnit = combinedLast[2] ? normalizeUnitToken(combinedLast[2]) : "шт";
        hasExplicitQty = true;
        working = cells.slice(0, -1).join(" ");
      } else {
        working = cells.join(" ");
      }
    } else {
      working = cells.join(" ");
    }
  }

  // Убираем порядковый номер в начале строки ("1.", "12)", "1 - ")
  working = working.replace(/^\d{1,3}\s*(?:[.)]|-\s+)\s*/, "").trim();

  // 2. Извлекаем стандарт (DIN 933, ГОСТ 7798-70, ГОСТ Р 52644-2006, ISO 4017) ДО поиска количества в свободном тексте
  let standardCode: string | null = null;
  const stdMatch =
    /(?:^|[\s,;()/-])(DIN\s*\d{1,5}|ISO\s*\d{1,5}|ГОСТ\s*(?:Р\s*)?(?:ИСО\s*|ISO\s*)?\d{2,6}(?:-\d{2,4})?)(?=$|[\s,;():/-])/i.exec(
      working
    );
  const stdEnd = stdMatch ? stdMatch.index + stdMatch[0].length : 0;
  if (stdMatch) {
    standardCode = stdMatch[1]
      .toUpperCase()
      .replace(/\s+/g, " ")
      .replace(/^(DIN|ISO)(\d)/, "$1 $2");
  }

  // 3. Если количество ещё не извлечено из колонок Excel — ищем в хвосте строки ("- 500 шт", "1 500 шт", "15 кг", "— 1000")
  let bodyWithoutQty = working;
  if (!hasExplicitQty) {
    const tailWithUnitSpaced =
      /(?:([-—=:,])|\s)\s*(\d{1,3}(?:\s+\d{3})+(?:[.,]\d+)?|\d+(?:[.,]\d+)?)\s*(тыс\.?\s*шт\.?|шт\.?|штук|кг\.?|килогр(?:амм)?\.?|уп\.?|упак\.?|кор\.?|пач\.?|ящ\.?)\s*$/i.exec(
        working
      );

    let chosenTail: { index: number; numStr: string; unitStr: string } | null = null;

    if (tailWithUnitSpaced) {
      const hasExplicitDelim = Boolean(tailWithUnitSpaced[1]);
      const rawNum = tailWithUnitSpaced[2];
      const hasSpacesInNum = /\s/.test(rawNum);
      const beforeMatch = working.slice(0, tailWithUnitSpaced.index).trim();

      // Защита: разрядное число не должно залезать внутрь номера стандарта ("DIN 933 500 шт")
      // или съедать единственный диаметр перед количеством ("Шайба 12 500 шт")
      const overlapsStandard = stdMatch !== null && tailWithUnitSpaced.index < stdEnd - 1;
      const leavesNoDigits = !hasExplicitDelim && !/\d/.test(beforeMatch);

      if (hasSpacesInNum && (overlapsStandard || leavesNoDigits)) {
        const simpleTail =
          /(?:[-—=:,]|\s)\s*(\d+(?:[.,]\d+)?)\s*(тыс\.?\s*шт\.?|шт\.?|штук|кг\.?|килогр(?:амм)?\.?|уп\.?|упак\.?|кор\.?|пач\.?|ящ\.?)\s*$/i.exec(
            working
          );
        if (simpleTail) {
          chosenTail = {
            index: simpleTail.index,
            numStr: simpleTail[1],
            unitStr: simpleTail[2],
          };
        }
      } else {
        chosenTail = {
          index: tailWithUnitSpaced.index,
          numStr: rawNum,
          unitStr: tailWithUnitSpaced[3],
        };
      }
    }

    if (chosenTail) {
      const val = parseNumericToken(chosenTail.numStr);
      if (val !== null) {
        requestedQty = val;
        requestedUnit = normalizeUnitToken(chosenTail.unitStr);
        hasExplicitQty = true;
        bodyWithoutQty = working.slice(0, chosenTail.index).trim();
      }
    } else {
      // Голое число через разделитель в конце ("Болт М12х50 DIN 933 - 500", "Болт М12х50 — 1 500").
      // Обычный дефис требует пробела слева (\s+-), чтобы НЕ превращать годы ГОСТ (-70, -2006) и A2-70 в штуки.
      const tailBareQty =
        /(?:\s+-\s*|[—=:]\s*)(\d{1,3}(?:\s+\d{3})+|\d{1,6})\s*$/.exec(working);
      if (tailBareQty && (!stdMatch || tailBareQty.index >= stdEnd - 1)) {
        const before = working.slice(0, tailBareQty.index).trim();
        if (!/(?:гост|din|iso|кл\.?\s*пр\.?|(?:^|[\s,;()/-])[aа][24])$/i.test(before)) {
          const val = parseNumericToken(tailBareQty[1]);
          if (val !== null) {
            requestedQty = val;
            requestedUnit = "шт";
            hasExplicitQty = true;
            bodyWithoutQty = before;
          }
        }
      }
    }
  }

  // 4. Определяем тип изделия
  let itemKind: string | null = null;
  for (const k of ITEM_KINDS) {
    if (k.rx.test(bodyWithoutQty)) {
      itemKind = k.kind;
      break;
    }
  }

  // 5. Извлекаем размер (М12х1,25х50, М12х50, M12*50, 4.2x70, или просто М12 для гайки/шайбы)
  // Чтобы не принять номер ГОСТ/DIN за размер, временно убираем найденный стандарт и класс прочности
  let dimProbe = bodyWithoutQty;
  if (stdMatch) {
    dimProbe = dimProbe.replace(stdMatch[0], " ");
  }

  // Класс прочности / нержавейка (поддержка латиницы и кириллицы: A2-70, А2-70, 8.8, 8,8)
  let strengthClass: string | null = null;
  const scMatch =
    /(?:кл\.?\s*пр\.?\s*(\d{1,2}(?:[.,]\d)?))|(?:^|[\s,;()/-])(4[.,]6|4[.,]8|5[.,]6|5[.,]8|6[.,]8|8[.,]8|10[.,]9|12[.,]9|[AА][24]-(?:50|70|80))(?=$|[\s,;()/-])/i.exec(
      dimProbe
    );
  if (scMatch) {
    strengthClass = (scMatch[1] ?? scMatch[2] ?? "")
      .replace(",", ".")
      .replace(/А/gi, "A")
      .toUpperCase();
    dimProbe = dimProbe.replace(scMatch[0], " ");
  }

  let diameter: string | null = null;
  let threadPitch: number | null = null;
  let lengthMm: number | null = null;

  // Сначала проверяем запись с мелким шагом резьбы: М12х1,25х50 / M16x1.5x80 / М10х1х40
  const tripleMatch =
    /(?:([МM])\s*)?(\d{1,2}(?:[.,]\d)?)\s*[xх*×]\s*(\d(?:[.,]\d{1,2})?)\s*[xх*×]\s*(\d{1,4}(?:[.,]\d+)?)/i.exec(
      dimProbe
    );

  if (tripleMatch) {
    const rawD = tripleMatch[2].replace(",", ".");
    const parsedPitch = Number.parseFloat(tripleMatch[3].replace(",", "."));
    const parsedLen = Number.parseFloat(tripleMatch[4].replace(",", "."));
    const dNum = Number.parseFloat(rawD);
    if (
      Number.isFinite(parsedPitch) &&
      parsedPitch > 0 &&
      parsedPitch <= 4 &&
      (!Number.isFinite(dNum) || parsedPitch < dNum) &&
      Number.isFinite(parsedLen) &&
      parsedLen > 0
    ) {
      const hasM =
        Boolean(tripleMatch[1]) ||
        ["болт", "гайка", "винт", "шпилька", "рым-болт", "рым-гайка"].includes(
          itemKind ?? ""
        );
      diameter = `${hasM ? "M" : ""}${rawD}`;
      threadPitch = parsedPitch;
      lengthMm = parsedLen;
    }
  }

  if (!diameter) {
    const pairMatch =
      /(?:([МM])\s*)?(\d{1,2}(?:[.,]\d)?)\s*[xх*×]\s*(\d{1,4}(?:[.,]\d+)?)/i.exec(dimProbe);
    if (pairMatch) {
      const rawD = pairMatch[2].replace(",", ".");
      const rawL = Number.parseFloat(pairMatch[3].replace(",", "."));
      const hasM =
        Boolean(pairMatch[1]) ||
        ["болт", "гайка", "винт", "шпилька", "рым-болт", "рым-гайка"].includes(
          itemKind ?? ""
        );
      diameter = `${hasM ? "M" : ""}${rawD}`;

      // Для гаек "М12х1.25" второе число < 4 — это шаг резьбы, а не длина!
      if (itemKind === "гайка" && rawL < 4) {
        threadPitch = rawL;
        lengthMm = null;
      } else if (Number.isFinite(rawL) && rawL > 0) {
        lengthMm = rawL;
      }
    } else {
      const singleDiaMatch =
        /(?:^|[\s,;()/-])([МM])\s*(\d{1,2}(?:\.\d)?)(?=$|[\s,;()/-])/i.exec(dimProbe) ||
        (itemKind === "шайба" || itemKind === "гайка"
          ? /\b(\d{1,2})\b/.exec(dimProbe)
          : null);
      if (singleDiaMatch) {
        const numStr = singleDiaMatch[2] ?? singleDiaMatch[1];
        diameter = `M${numStr}`;
      }
      // Для метровой/двухметровой шпильки длина может быть написана через пробел (М16 1000 / 2000)
      if (itemKind === "шпилька") {
        const studLen = /\b(1000|2000|3000)\b/.exec(dimProbe);
        if (studLen) lengthMm = Number.parseInt(studLen[1], 10);
      }
    }
  }

  const paddedLower = ` ${bodyWithoutQty.toLowerCase()} `;
  const wantsStainless =
    Boolean(strengthClass && /^A[24]-/i.test(strengthClass)) ||
    /нерж|(?<=[\s,;()/-])(?:a2|a4|а2|а4)(?=[\s,;-])|aisi|12х18/i.test(paddedLower);
  const wantsBrass = /латун/i.test(paddedLower);
  const wantsHotZinc =
    /горяч.*цинк|(?<=[\s,;()/-])гц(?=[\s,;()/-])|гор\.?\s*ц/i.test(paddedLower);
  const wantsZinc =
    wantsHotZinc ||
    /цинк|оцинк|(?<=[\s,;()/-])(?:цб|оц|бц|zn)(?=[\s,;()/-])/i.test(paddedLower);
  const wantsBlack = /черн|б\/п|без\s*покр|оксид|фосфат/i.test(paddedLower);

  return {
    lineNumber,
    rawLine,
    cleanedQuery: bodyWithoutQty,
    itemKind,
    standardCode,
    diameter,
    threadPitch,
    lengthMm,
    strengthClass,
    wantsStainless,
    wantsBrass,
    wantsHotZinc,
    wantsZinc,
    wantsBlack,
    requestedQty: requestedQty > 0 ? requestedQty : 1,
    requestedUnit,
    hasExplicitQty,
  };
}

const CANDIDATE_SELECT = `
  SELECT
    p.id,
    p.sku,
    p.slug,
    p.name,
    c.slug AS categorySlug,
    c.name AS categoryName,
    s.code AS standardCode,
    s.analog_codes AS analogCodesJson,
    p.diameter,
    p.length_mm AS lengthMm,
    p.strength_class AS strengthClass,
    p.hardness,
    p.is_high_strength AS isHighStrength,
    p.coating,
    p.material,
    p.unit,
    p.pack_pieces AS packPieces,
    p.pack_weight_kg AS packWeightKg,
    p.weight_per_1000_kg AS weightPer1000Kg,
    p.price_per_pack_rub AS pricePerPackRub,
    p.price_per_piece_rub AS pricePerPieceRub,
    p.price_per_kg_rub AS pricePerKgRub,
    p.manager_discount_percent AS managerDiscountPercent,
    p.benchmark_in_stock AS benchmarkInStock
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN standards s ON s.id = p.standard_id
`;

function calculateRecommendedPacks(
  product: PublicProductDTO,
  parsed: ParsedSpecLine
): {
  packs: number;
  pieces: number;
  weightKg: number;
  totalRub: number;
} {
  const perPack = Math.max(1, product.packPieces || 1);
  const piecePrice =
    product.pricePerPieceRub > 0
      ? product.pricePerPieceRub
      : product.pricePerPackRub / perPack;
  const pieceKg =
    product.pieceWeightKg > 0
      ? product.pieceWeightKg
      : product.weightPer1000Kg > 0
        ? product.weightPer1000Kg / 1000
        : product.packWeightKg > 0
          ? product.packWeightKg / perPack
          : 0;

  let pieces = 100;
  if (!parsed.hasExplicitQty) {
    pieces = piecePrice >= 100 ? 10 : piecePrice >= 15 ? 50 : 100;
  } else if (parsed.requestedUnit === "уп") {
    pieces = Math.max(1, Math.round(parsed.requestedQty * perPack));
  } else if (parsed.requestedUnit === "кг") {
    pieces =
      pieceKg > 0
        ? Math.max(1, Math.round(parsed.requestedQty / pieceKg))
        : Math.max(1, Math.round(parsed.requestedQty * 100));
  } else if (parsed.requestedUnit === "тыс.шт") {
    pieces = Math.max(1, Math.round(parsed.requestedQty * 1000));
  } else {
    pieces = Math.max(1, Math.round(parsed.requestedQty));
  }

  const packs = Math.max(1, Math.ceil(pieces / perPack));
  return {
    packs,
    pieces,
    weightKg: Math.round(pieceKg * pieces * 100) / 100,
    totalRub: Math.round(piecePrice * pieces * 100) / 100,
  };
}

function scoreCandidate(
  row: CandidateRow,
  parsed: ParsedSpecLine,
  requestedAnalogs: string[]
): { score: number; isAnalogStandard: boolean } {
  let score = 0;
  let isAnalogStandard = false;
  const nameLower = row.name.toLowerCase();
  const stdUpper = (row.standardCode ?? "").toUpperCase();

  // 1. Тип изделия / категория (+30 / штраф -45 за чужой тип)
  if (parsed.itemKind) {
    const kindDef = ITEM_KINDS.find((k) => k.kind === parsed.itemKind);
    if (kindDef) {
      if (kindDef.excludeNameRx?.test(row.name)) {
        score -= 60;
      } else if (
        (row.categorySlug && kindDef.categoryHint.includes(row.categorySlug)) ||
        kindDef.rx.test(row.name)
      ) {
        score += 28;
      } else {
        score -= 40;
      }
    }
  }

  // 2. Точное попадание по диаметру (+30)
  if (parsed.diameter) {
    const pDiaClean = parsed.diameter.replace(/^M/i, "").toUpperCase();
    const rDiaClean = (row.diameter ?? "").replace(/^M/i, "").toUpperCase();
    if (rDiaClean && rDiaClean === pDiaClean) {
      score += 30;
    } else if (
      new RegExp(`(?:[мm]\\s*|\\b)${pDiaClean.replace(".", "[.,]")}(?:[xх*\\s]|$)`, "i").test(
        row.name
      )
    ) {
      score += 22;
    } else {
      score -= 45;
    }
  }

  // 3. Попадание по длине (+26) и шагу резьбы (+24 / -20)
  if (parsed.lengthMm !== null) {
    if (row.lengthMm !== null && Math.abs(row.lengthMm - parsed.lengthMm) < 0.05) {
      score += 26;
    } else {
      score -= 35;
    }
  }

  const rowHasFinePitch = /[мm]\s*\d+\s*[xх*×]\s*(\d[.,]\d{1,2})(?=[xх*×\s]|$)/i.exec(
    row.name
  );
  if (parsed.threadPitch !== null) {
    const pitchStr = String(parsed.threadPitch).replace(".", "[.,]");
    const exactPitchRx = new RegExp(
      `[xх*×]\\s*${pitchStr}(?=[xх*×\\s]|$)`,
      "i"
    );
    if (exactPitchRx.test(row.name)) {
      score += 24;
    } else {
      score -= 20;
    }
  } else if (rowHasFinePitch) {
    // Если мелкий шаг резьбы не запрашивали, штрафуем нестандартный мелкий шаг ("М12х1,25")
    score -= 15;
  }

  // 4. Стандарт или применимый аналог DIN <-> ГОСТ <-> ISO
  if (parsed.standardCode) {
    const reqStdNum = parsed.standardCode.replace(/\s+/g, " ");
    const reqDigits = /\d{1,6}/.exec(reqStdNum)?.[0] ?? "";
    const reqDigitBoundaryRx = reqDigits
      ? new RegExp(`(?:^|\\D)${reqDigits}(?:\\D|$)`)
      : null;
    if (
      stdUpper === reqStdNum ||
      (reqDigitBoundaryRx &&
        reqDigitBoundaryRx.test(stdUpper) &&
        stdUpper.slice(0, 3) === reqStdNum.slice(0, 3))
    ) {
      score += 28;
    } else if (
      requestedAnalogs.some((an) => {
        const anUpper = an.toUpperCase();
        return stdUpper.includes(anUpper) || anUpper.includes(stdUpper);
      })
    ) {
      score += 16;
      isAnalogStandard = true;
    } else {
      score -= 14;
    }
  }

  // 5. Класс прочности / высокопрочка
  if (parsed.strengthClass) {
    const rSc = (row.strengthClass ?? "").toUpperCase();
    if (rSc === parsed.strengthClass || nameLower.includes(parsed.strengthClass.toLowerCase())) {
      score += 20;
    } else {
      score -= 22;
    }
  } else {
    // Если высокопрочку 10.9/12.9 явно не просили — предпочитаем базовый ходовой 5.8 / 8.8
    if (row.strengthClass === "12.9" || row.strengthClass === "10.9") {
      score -= 5;
    }
  }

  // 6. Материал (защита от случайной подстановки дорогой нержавейки / латуни вместо стали)
  const isRowStainless =
    /нерж|a2|a4|а2|а4/i.test(nameLower) || /нерж/i.test(row.material ?? "");
  const isRowBrass = /латун/i.test(nameLower) || /латун/i.test(row.material ?? "");

  if (parsed.wantsStainless) {
    score += isRowStainless ? 22 : -35;
  } else if (isRowStainless) {
    score -= 28;
  }

  if (parsed.wantsBrass) {
    score += isRowBrass ? 22 : -35;
  } else if (isRowBrass) {
    score -= 28;
  }

  // 7. Покрытие (цинк vs черный/б.п.)
  const isRowHotZinc = /горяч.*цинк/i.test(nameLower) || /горяч/i.test(row.coating ?? "");
  const isRowZinc =
    isRowHotZinc || /цинк/i.test(nameLower) || /цинк/i.test(row.coating ?? "");

  if (parsed.wantsHotZinc) {
    score += isRowHotZinc ? 16 : -14;
  } else if (parsed.wantsZinc) {
    score += isRowZinc && !isRowHotZinc ? 14 : isRowHotZinc ? 4 : -12;
  } else if (parsed.wantsBlack) {
    score += !isRowZinc ? 14 : -12;
  }

  // 8. Оптовая адекватность тары: штрафуем мелкий розничный блистер ("европодвес", "перф.подвес", уп. 2 шт) при оптовом запросе
  if (/подвес|блистер/i.test(nameLower) || (row.unit === "упак" && row.packPieces <= 10)) {
    if (
      !parsed.hasExplicitQty ||
      (parsed.requestedUnit === "шт" && parsed.requestedQty >= 50) ||
      parsed.requestedUnit === "кг" ||
      parsed.requestedUnit === "тыс.шт"
    ) {
      score -= 18;
    }
  }

  // 9. Наличие у эталона и более выгодная цена за штуку как tie-breaker
  if (row.benchmarkInStock === 1) {
    score += 4;
  }

  return { score, isAnalogStandard };
}

/**
 * Пакетное сопоставление списка строк спецификации снабженца с базой ELAR.GROUP.
 */
export function matchSpecificationText(rawText: string, maxLines = 150): SpecMatchSummary {
  const db = getDb();
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .slice(0, maxLines);

  // Прямой поиск по артикулу (#143529 или 6-значный код)
  const bySkuStmt = db.prepare(
    `${CANDIDATE_SELECT} WHERE p.is_active = 1 AND p.is_frozen = 0 AND p.price_per_pack_rub > 0 AND p.sku = ? LIMIT 1`
  );

  const items: MatchedSpecItem[] = [];
  let lineIdx = 0;

  for (const line of rawLines) {
    lineIdx += 1;
    const parsed = parseSpecLine(line, lineIdx);
    if (!parsed) continue;

    // Быстрый путь: если в строке явно указан 6-значный артикул SKU из нашей базы
    const skuTokenMatch = /\b(\d{6})\b/.exec(parsed.cleanedQuery);
    if (skuTokenMatch) {
      const exactSkuRow = bySkuStmt.get(skuTokenMatch[1]) as CandidateRow | undefined;
      if (exactSkuRow) {
        const dto = mapCandidateToDTO(exactSkuRow);
        const calc = calculateRecommendedPacks(dto, parsed);
        items.push({
          lineNumber: parsed.lineNumber,
          rawLine: parsed.rawLine,
          parsed: {
            itemKind: parsed.itemKind,
            standardCode: parsed.standardCode,
            diameter: parsed.diameter,
            threadPitch: parsed.threadPitch,
            lengthMm: parsed.lengthMm,
            strengthClass: parsed.strengthClass,
            requestedQty: parsed.requestedQty,
            requestedUnit: parsed.requestedUnit,
            hasExplicitQty: parsed.hasExplicitQty,
          },
          confidence: "EXACT",
          score: 100,
          note: "Точное совпадение по артикулу SKU",
          matchedProduct: dto,
          recommendedPacks: calc.packs,
          resultingPieces: calc.pieces,
          resultingWeightKg: calc.weightKg,
          lineTotalRub: calc.totalRub,
          alternatives: [],
        });
        continue;
      }
    }

    // Собираем пул кандидатов из SQLite по размеру/типу/ключевым токенам
    const where: string[] = [
      "p.is_active = 1",
      "p.is_frozen = 0",
      "p.price_per_pack_rub > 0",
    ];
    const args: unknown[] = [];

    if (parsed.diameter) {
      const cleanD = parsed.diameter.replace(/^M/i, "");
      where.push("(UPPER(p.diameter) = UPPER(?) OR UPPER(p.diameter) = UPPER(?))");
      args.push(`M${cleanD}`, cleanD);
    }

    if (parsed.lengthMm !== null) {
      where.push("p.length_mm = ?");
      args.push(parsed.lengthMm);
    }

    if (parsed.itemKind) {
      const kindDef = ITEM_KINDS.find((k) => k.kind === parsed.itemKind);
      if (kindDef && kindDef.categoryHint.length > 0) {
        const ph = kindDef.categoryHint.map(() => "c.slug = ?").join(" OR ");
        where.push(`(${ph} OR LOWER(p.name) LIKE ?)`);
        args.push(...kindDef.categoryHint, `%${parsed.itemKind.slice(0, 4)}%`);
      }
    }

    // Если ни диаметр, ни тип не распознаны — ищем по текстовым токенам
    if (!parsed.diameter && !parsed.itemKind) {
      const words = parsed.cleanedQuery
        .toLowerCase()
        .replace(/х/g, "x")
        .split(/\s+/)
        .filter((w) => w.length >= 2)
        .slice(0, 4);
      for (const w of words) {
        where.push("(p.search_text LIKE ? OR LOWER(p.name) LIKE ?)");
        args.push(`%${w}%`, `%${w}%`);
      }
    }

    let candidates = db
      .prepare(`${CANDIDATE_SELECT} WHERE ${where.join(" AND ")} LIMIT 250`)
      .all(...args) as CandidateRow[];

    // Мягкий фолбэк: если точной длины нет в наличии, ослабляем фильтр длины (показать ближайший аналог!)
    let relaxedLength = false;
    if (candidates.length === 0 && parsed.diameter && parsed.lengthMm !== null) {
      const fallbackWhere = [
        "p.is_active = 1",
        "p.is_frozen = 0",
        "p.price_per_pack_rub > 0",
        "(UPPER(p.diameter) = UPPER(?) OR UPPER(p.diameter) = UPPER(?))",
        "ABS(COALESCE(p.length_mm, 0) - ?) <= 10",
      ];
      const cleanD = parsed.diameter.replace(/^M/i, "");
      candidates = db
        .prepare(`${CANDIDATE_SELECT} WHERE ${fallbackWhere.join(" AND ")} LIMIT 120`)
        .all(`M${cleanD}`, cleanD, parsed.lengthMm) as CandidateRow[];
      relaxedLength = true;
    }

    const requestedAnalogs = getAnalogCodes(parsed.standardCode);

    const scored = candidates
      .map((row) => {
        const { score, isAnalogStandard } = scoreCandidate(
          row,
          parsed,
          requestedAnalogs
        );
        return { row, score, isAnalogStandard };
      })
      .filter((x) => x.score >= 20)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return a.row.pricePerPieceRub - b.row.pricePerPieceRub;
      });

    if (scored.length === 0) {
      items.push({
        lineNumber: parsed.lineNumber,
        rawLine: parsed.rawLine,
        parsed: {
          itemKind: parsed.itemKind,
          standardCode: parsed.standardCode,
          diameter: parsed.diameter,
          lengthMm: parsed.lengthMm,
          strengthClass: parsed.strengthClass,
          requestedQty: parsed.requestedQty,
          requestedUnit: parsed.requestedUnit,
          hasExplicitQty: parsed.hasExplicitQty,
        },
        confidence: "NOT_FOUND",
        score: 0,
        note: "Точный типоразмер не найден в активном прайсе (проверьте через поиск)",
        matchedProduct: null,
        recommendedPacks: 0,
        resultingPieces: 0,
        resultingWeightKg: 0,
        lineTotalRub: 0,
        alternatives: [],
      });
      continue;
    }

    const best = scored[0];
    const bestDto = mapCandidateToDTO(best.row);
    const alternatives = scored
      .slice(1, 5)
      .map((s) => mapCandidateToDTO(s.row));

    const isExact =
      !relaxedLength &&
      !best.isAnalogStandard &&
      best.score >= 68;

    const confidence: MatchConfidence = isExact ? "EXACT" : "ANALOG";
    let note: string | null = null;
    if (best.isAnalogStandard && parsed.standardCode && bestDto.standardCode) {
      note = `Подобран применимый аналог ${bestDto.standardCode} вместо ${parsed.standardCode}`;
    } else if (relaxedLength) {
      note = `Точной длины ${parsed.lengthMm} мм нет — предложен ближайший размер`;
    } else if (!isExact) {
      note = "Подобран ближайший вариант по параметрам";
    }

    const calc = calculateRecommendedPacks(bestDto, parsed);

    items.push({
      lineNumber: parsed.lineNumber,
      rawLine: parsed.rawLine,
      parsed: {
        itemKind: parsed.itemKind,
        standardCode: parsed.standardCode,
        diameter: parsed.diameter,
        lengthMm: parsed.lengthMm,
        strengthClass: parsed.strengthClass,
        requestedQty: parsed.requestedQty,
        requestedUnit: parsed.requestedUnit,
        hasExplicitQty: parsed.hasExplicitQty,
      },
      confidence,
      score: best.score,
      note,
      matchedProduct: bestDto,
      recommendedPacks: calc.packs,
      resultingPieces: calc.pieces,
      resultingWeightKg: calc.weightKg,
      lineTotalRub: calc.totalRub,
      alternatives,
    });
  }

  let exactCount = 0;
  let analogCount = 0;
  let notFoundCount = 0;
  let totalPacks = 0;
  let totalPieces = 0;
  let totalWeightKg = 0;
  let totalRub = 0;

  for (const it of items) {
    if (it.confidence === "EXACT") exactCount += 1;
    else if (it.confidence === "ANALOG") analogCount += 1;
    else notFoundCount += 1;

    if (it.matchedProduct) {
      totalPacks += it.recommendedPacks;
      totalPieces += it.resultingPieces;
      totalWeightKg += it.resultingWeightKg;
      totalRub += it.lineTotalRub;
    }
  }

  return {
    items,
    totalLines: items.length,
    matchedCount: exactCount + analogCount,
    exactCount,
    analogCount,
    notFoundCount,
    totalPacks,
    totalPieces,
    totalWeightKg: Math.round(totalWeightKg * 100) / 100,
    totalRub: Math.round(totalRub * 100) / 100,
  };
}
