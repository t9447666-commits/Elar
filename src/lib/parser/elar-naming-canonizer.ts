/**
 * Канонизатор и шлюз-фильтр фирменной номенклатуры ЭЛАР (ELAR.GROUP).
 *
 * Приводит названия крепежа к принятому историческому формату ЭЛАР:
 *   [Тип / Подтип] + [Стандарт DIN / ГОСТ / ISO] + [Размер слитно: М12х50] + [Прочность: 8,8] + [Покрытие: Zn / St / A2-70 / A4-80]
 *
 * Любая строка со стоп-словами чужих проектов или без распознаваемого формата крепежа
 * отклоняется шлюзом и не попадает на публичную витрину.
 */

export interface CanonizeInput {
  rawName: string;
  standardCode?: string | null;
  diameter?: string | null;
  lengthMm?: number | null;
  strengthClass?: string | null;
  hardness?: string | null;
  coating?: string | null;
  material?: string | null;
  categorySlug?: string | null;
}

export interface CanonizeResult {
  ok: boolean;
  canonicalName: string;
  rejectReason?: string;
}

const FORBIDDEN_BRANDS_RX =
  /screpa|скрепа|sr\.company|система\s+ресурсов|nomura|лазерная\s+резка|нестинг|1с-битрикс|aspro_max|smetiz|стройметиз|пена\s+монтажная/i;

function formatNumRu(n: number | string): string {
  return String(n).replace(".", ",");
}

function detectElarBaseType(rawName: string, categorySlug?: string | null): {
  typeLabel: string;
  isThreadMetric: boolean;
} | null {
  const l = rawName.toLowerCase();

  // Специфичные подтипы (приоритет выше общих)
  if (/рым[-\s]*болт/i.test(l)) return { typeLabel: "Рым-болт", isThreadMetric: true };
  if (/рым[-\s]*гайк/i.test(l)) return { typeLabel: "Рым-гайка", isThreadMetric: true };
  if (/болт\s+мебельн/i.test(l) || /din\s*603|гост\s*7802/i.test(l)) {
    return { typeLabel: "Болт мебельный", isThreadMetric: true };
  }
  if (/болт\s+откидн/i.test(l) || /din\s*444/i.test(l)) {
    return { typeLabel: "Болт откидной", isThreadMetric: true };
  }
  if (/болт\s+фланц/i.test(l) || /din\s*6921/i.test(l)) {
    return { typeLabel: "Болт с фланцем", isThreadMetric: true };
  }
  if (/болт.*высокопроч|52644|din\s*6914/i.test(l)) {
    return { typeLabel: "Болт высокопрочный", isThreadMetric: true };
  }
  if (/(?:^|\s)болт/i.test(l) || categorySlug === "bolty") {
    return { typeLabel: "Болт", isThreadMetric: true };
  }

  if (/гайка[-\s]*заклеп/i.test(l)) return { typeLabel: "Гайка-заклепка", isThreadMetric: true };
  if (/гайк.*корончат/i.test(l) || /din\s*935/i.test(l)) {
    return { typeLabel: "Гайка корончатая", isThreadMetric: true };
  }
  if (/гайк.*самостоп|гайк.*самоконтр/i.test(l) || /din\s*985|din\s*982/i.test(l)) {
    return { typeLabel: "Гайка самоконтрящаяся", isThreadMetric: true };
  }
  if (/гайк.*низк/i.test(l) || /din\s*439/i.test(l)) {
    return { typeLabel: "Гайка низкая", isThreadMetric: true };
  }
  if (/гайк.*соедин|муфта\s+соедин/i.test(l) || /din\s*6334/i.test(l)) {
    return { typeLabel: "Гайка соединительная", isThreadMetric: true };
  }
  if (/гайк.*колпач/i.test(l) || /din\s*1587/i.test(l)) {
    return { typeLabel: "Гайка колпачковая", isThreadMetric: true };
  }
  if (/гайк.*фланц|фланец\s+с\s+насеч/i.test(l) || /din\s*6923/i.test(l)) {
    return { typeLabel: "Гайка с фланцем", isThreadMetric: true };
  }
  if (/гайк.*бараш/i.test(l) || /din\s*315/i.test(l)) {
    return { typeLabel: "Гайка-барашек", isThreadMetric: true };
  }
  if (/(?:^|\s)гайк/i.test(l) || categorySlug === "gajki") {
    return { typeLabel: "Гайка", isThreadMetric: true };
  }

  if (/шайб.*пружин|гровер/i.test(l) || /din\s*127|гост\s*6402/i.test(l)) {
    return { typeLabel: "Шайба пружинная", isThreadMetric: true };
  }
  if (/шайб.*увелич|кузовн/i.test(l) || /din\s*9021|гост\s*6958/i.test(l)) {
    return { typeLabel: "Шайба увеличенная", isThreadMetric: true };
  }
  if (/шайб.*усилен/i.test(l) || /din\s*7349/i.test(l)) {
    return { typeLabel: "Шайба усиленная", isThreadMetric: true };
  }
  if (/шайб.*стопор/i.test(l)) return { typeLabel: "Шайба стопорная", isThreadMetric: true };
  if (/шайб.*контакт/i.test(l) || /din\s*6795/i.test(l)) {
    return { typeLabel: "Шайба контактная", isThreadMetric: true };
  }
  if (/кольц.*стопор/i.test(l) || /din\s*471|din\s*472|гост\s*13942|гост\s*13943/i.test(l)) {
    return { typeLabel: "Кольцо стопорное", isThreadMetric: false };
  }
  if (/(?:^|\s)шайб/i.test(l) || categorySlug === "shajbyi") {
    return { typeLabel: "Шайба плоская", isThreadMetric: true };
  }

  if (/винт\s+установ/i.test(l) || /din\s*913|din\s*914|din\s*916|din\s*553/i.test(l)) {
    return { typeLabel: "Винт установочный", isThreadMetric: true };
  }
  if (/(?:^|\s)винт/i.test(l) || categorySlug === "vinty") {
    return { typeLabel: "Винт", isThreadMetric: true };
  }

  if (/сантехшпильк|винт-шуруп/i.test(l) || categorySlug === "santekhshpilka") {
    return { typeLabel: "Сантехшпилька", isThreadMetric: true };
  }
  if (/(?:^|\s)(?:шпильк|штанг)/i.test(l) || categorySlug === "shpilki-shtangi") {
    return { typeLabel: "Шпилька", isThreadMetric: true };
  }

  if (/саморез/i.test(l)) return { typeLabel: "Саморез", isThreadMetric: false };
  if (/шуруп/i.test(l) || categorySlug === "shurupy-samorezy") {
    return { typeLabel: "Шуруп", isThreadMetric: false };
  }

  if (/уголок\s+крепеж|крепежн.*уголок/i.test(l)) {
    return { typeLabel: "Уголок крепежный", isThreadMetric: false };
  }
  if (/пластин/i.test(l) && (categorySlug === "perforirovannyj-krepyozh" || /крепеж|соединит|перфор/i.test(l))) {
    return { typeLabel: "Пластина крепежная", isThreadMetric: false };
  }
  if (/опора\s+брус|держатель\s+балк/i.test(l)) {
    return { typeLabel: "Опора бруса", isThreadMetric: false };
  }
  if (/анкер\s+регулируем|компенсатор\s+усад/i.test(l)) {
    return { typeLabel: "Анкер регулируемый", isThreadMetric: true };
  }
  if (/анкер\s+забивн/i.test(l)) return { typeLabel: "Анкер забивной", isThreadMetric: true };
  if (/анкер\s+клинов/i.test(l)) return { typeLabel: "Анкер клиновой", isThreadMetric: true };
  if (/анкер.*с\s+гайк/i.test(l)) return { typeLabel: "Анкер с гайкой", isThreadMetric: false };
  if (/анкер.*с\s+кольц/i.test(l)) return { typeLabel: "Анкер с кольцом", isThreadMetric: false };
  if (/анкер.*с\s+крюк|анкер.*крюк/i.test(l)) return { typeLabel: "Анкер с крюком", isThreadMetric: false };
  if (/анкер.*потолоч/i.test(l)) return { typeLabel: "Анкер потолочный", isThreadMetric: false };
  if (/анкер.*рамн/i.test(l)) return { typeLabel: "Анкер рамный", isThreadMetric: false };
  if (/анкер.*двухраспор/i.test(l)) return { typeLabel: "Анкер двухраспорный", isThreadMetric: false };
  if (/анкер.*химич|хим.*анкер/i.test(l)) return { typeLabel: "Анкер химический", isThreadMetric: false };
  if (/анкер/i.test(l) || categorySlug === "ankery") {
    return { typeLabel: "Анкер", isThreadMetric: true };
  }

  if (/дюбел.*гвозд/i.test(l)) return { typeLabel: "Дюбель-гвоздь", isThreadMetric: false };
  if (/дюбел.*рамн/i.test(l)) return { typeLabel: "Дюбель рамный", isThreadMetric: false };
  if (/дюбел/i.test(l) || categorySlug === "dyubelnaya-tekhnika") {
    return { typeLabel: "Дюбель", isThreadMetric: false };
  }

  if (/закл[её]пк.*вытяж/i.test(l)) return { typeLabel: "Заклепка вытяжная", isThreadMetric: false };
  if (/закл[её]пк/i.test(l) || categorySlug === "zaklyopki") {
    return { typeLabel: "Заклепка", isThreadMetric: false };
  }

  if (/шплинт/i.test(l) || categorySlug === "shplinty") {
    return { typeLabel: "Шплинт", isThreadMetric: false };
  }
  if (/штифт/i.test(l) || categorySlug === "shtift") {
    return { typeLabel: "Штифт", isThreadMetric: false };
  }
  if (/шпонк/i.test(l) || categorySlug === "shponki") {
    return { typeLabel: "Шпонка", isThreadMetric: false };
  }
  if (/хомут/i.test(l) || categorySlug === "homuty") {
    return { typeLabel: "Хомут", isThreadMetric: false };
  }
  if (/гвозд/i.test(l) || categorySlug === "gvozdi") {
    return { typeLabel: "Гвоздь", isThreadMetric: false };
  }
  if (/трос/i.test(l) || categorySlug === "takelazh-tros") {
    return { typeLabel: "Трос", isThreadMetric: false };
  }
  if (/цеп[ьи]/i.test(l) || categorySlug === "takelazh-cep") {
    return { typeLabel: "Цепь", isThreadMetric: false };
  }
  if (/талреп/i.test(l) || categorySlug === "takelazh-talrep") {
    return { typeLabel: "Талреп", isThreadMetric: false };
  }
  if (/карабин/i.test(l) || categorySlug === "takelazh-karabin") {
    return { typeLabel: "Карабин", isThreadMetric: false };
  }
  if (/коуш/i.test(l) || categorySlug === "takelazh-koush") {
    return { typeLabel: "Коуш", isThreadMetric: false };
  }
  if (/скоба\s+такелаж/i.test(l) || categorySlug === "takelazh-skoba-takelazhnaya") {
    return { typeLabel: "Скоба такелажная", isThreadMetric: false };
  }
  if (/зажим/i.test(l) || categorySlug === "takelazh-zazhim") {
    return { typeLabel: "Зажим", isThreadMetric: false };
  }
  if (/блок\s+такелаж/i.test(l) || categorySlug === "takelazh-blok") {
    return { typeLabel: "Блок такелажный", isThreadMetric: false };
  }

  return null;
}

function formatFinishCode(input: CanonizeInput): string {
  const l = input.rawName.toLowerCase();
  const mat = (input.material ?? "").toLowerCase();
  const coat = (input.coating ?? "").toLowerCase();

  if (/a4-80|а4-80/i.test(l)) return "A4-80";
  if (/a4-70|а4-70/i.test(l)) return "A4-70";
  if (/\ba4\b|\bа4\b|нерж.*а4/i.test(l)) return "A4";
  if (/a2-80|а2-80/i.test(l)) return "A2-80";
  if (/a2-70|а2-70/i.test(l)) return "A2-70";
  if (/\ba2\b|\bа2\b|нерж/i.test(l) || mat.includes("нерж")) return "A2";
  if (/латун/i.test(l) || mat.includes("латун")) return "Латунь";
  if (/алюмин/i.test(l) || mat.includes("алюмин")) return "Al/St";
  if (/медн/i.test(l) || mat.includes("медь")) return "Cu";

  if (/flzn|цинк-ламел/i.test(l)) return "flZnnc";
  if (/кадм|\bкд\b/i.test(l)) return "Кд";
  if (/горяч.*цинк|гор\.?\s*ц|\bhdg\b/i.test(l) || coat.includes("горяч")) return "HDG";
  if (/желт.*цинк|\byzn\b|znж/i.test(l) || coat.includes("желт")) return "YZN";
  if (/ral\s*\d{4}/i.test(l)) {
    const ral = /ral\s*(\d{4})/i.exec(l);
    return ral ? `Zn RAL ${ral[1]}` : "Zn";
  }
  if (/фосфат/i.test(l) || coat.includes("фосфат")) return "Фосф";
  if (/оксид|черн/i.test(l) || coat.includes("оксид")) return "Окс";
  if (/цинк|\bzn\b|цб|бел\.?\s*цинк/i.test(l) || coat.includes("цинк")) return "Zn";
  if (/\bw[1-5]\b/i.test(l)) {
    const w = /\b(w[1-5])\b/i.exec(l);
    return w ? w[1].toUpperCase() : "St";
  }
  return "St";
}

function cleanStandardLabel(std?: string | null): string | null {
  if (!std) return null;
  const trimmed = std.trim();
  const stdMatch =
    /(?:DIN|ГОСТ(?:\s*Р)?|ISO|EN|ART|АРТ)\s*[A-Za-zА-Яа-я0-9.-]+/i.exec(
      trimmed
    );
  if (!stdMatch) return null;
  return stdMatch[0]
    .replace(/\s+/g, " ")
    .replace(/^(DIN|ISO|EN)(\d)/i, "$1 $2");
}

/**
 * Приводит любую номенклатурную строку к фирменному стандарту ЭЛАР.
 * Если строка содержит запрещенные бренды или не является крепежом/метизами — отклоняет.
 */
export function canonizeToElarStandard(input: CanonizeInput): CanonizeResult {
  const raw = input.rawName.replace(/\u00A0/g, " ").trim();
  if (raw.length < 4) {
    return { ok: false, canonicalName: "", rejectReason: "Слишком короткое название" };
  }

  if (FORBIDDEN_BRANDS_RX.test(raw)) {
    return {
      ok: false,
      canonicalName: "",
      rejectReason: "Обнаружено запрещенное слово из .project-identity",
    };
  }

  const detected = detectElarBaseType(raw, input.categorySlug);
  if (!detected) {
    return {
      ok: false,
      canonicalName: "",
      rejectReason: "Не распознан профиль крепежа/метиза стандарта ЭЛАР",
    };
  }

  const std = cleanStandardLabel(input.standardCode);

  // Формируем размер слитно в русском формате ЭЛАР: М12х50 или 4,2х50
  let sizePart: string | null = null;
  if (detected.typeLabel === "Хомут") {
    const clampMatch = /\b(\d{1,3}\s*-\s*\d{1,3}(?:\/\d{1,2})?)\b/.exec(raw);
    if (clampMatch) {
      sizePart = clampMatch[1].replace(/\s+/g, "");
    }
  } else if (
    detected.typeLabel === "Уголок крепежный" ||
    detected.typeLabel === "Пластина крепежная" ||
    detected.typeLabel === "Опора бруса" ||
    detected.typeLabel === "Шпонка"
  ) {
    const dim3dMatch = /\b(\d{1,3}(?:[.,]\d)?\s*[хx×]\s*\d{1,3}(?:[.,]\d)?(?:\s*[хx×]\s*\d{1,3}(?:[.,]\d)?){1,2})\b/i.exec(raw);
    if (dim3dMatch) {
      sizePart = dim3dMatch[1].replace(/\s+/g, "").replace(/\./g, ",").replace(/[x×]/gi, "х");
    }
  }

  if (!sizePart && detected.isThreadMetric) {
    // 1. Длинномер с мелким/явным шагом резьбы: М 12х1,25х130
    const fineBoltMatch =
      /[МM]\s*(\d{1,3})\s*[хx×*]\s*(\d(?:[.,]\d{1,2}))\s*[хx×*]\s*(\d{1,4})\b/i.exec(raw);
    if (fineBoltMatch) {
      sizePart = `М${fineBoltMatch[1]}х${formatNumRu(fineBoltMatch[2])}х${fineBoltMatch[3]}`;
    } else if (!input.lengthMm || input.lengthMm <= 0) {
      // 2. Гайка с мелким шагом без длины: Гайка М 12х1,25 DIN 934
      const fineNutMatch =
        /[МM]\s*(\d{1,3})\s*[хx×*]\s*(0[.,]\d{1,2}|[1-4][.,]\d{1,2})\b/i.exec(raw);
      if (fineNutMatch) {
        sizePart = `М${fineNutMatch[1]}х${formatNumRu(fineNutMatch[2])}`;
      }
    }
  }

  if (!sizePart && /тарельчат|din\s*2093|гост\s*3057/i.test(raw)) {
    const discMatch = /\b(\d{1,3}(?:[.,]\d)?\s*[хx×]\s*\d{1,3}(?:[.,]\d)?\s*[хx×]\s*\d{1,2}(?:[.,]\d{1,2})?)\b/i.exec(raw);
    if (discMatch) {
      sizePart = discMatch[1].replace(/\s+/g, "").replace(/\./g, ",").replace(/[x×]/gi, "х");
    }
  }

  if (!sizePart && input.diameter) {
    const cleanDiaNum = input.diameter.replace(/^[МM]/i, "").trim();
    const diaRu = formatNumRu(cleanDiaNum);
    const prefix = detected.isThreadMetric ? "М" : "";
    if (input.lengthMm && input.lengthMm > 0) {
      sizePart = `${prefix}${diaRu}х${formatNumRu(input.lengthMm)}`;
    } else {
      sizePart = `${prefix}${diaRu}`;
    }
  }

  // Fallback: если в БД diameter был NULL (часто у шайб, гаек, колец), извлекаем размер из rawName
  if (!sizePart) {
    const stripped = raw
      .replace(/(?:DIN|ГОСТ(?:\s*Р)?|ISO|EN)\s*[A-Za-zА-Яа-я0-9.-]+/gi, " ")
      .replace(/кл\.?\s*пр\.?\s*\d{1,2}[.,]\d/gi, " ")
      .replace(/\b(?:A2|A4|А2|А4|HV|HRC)(?:-\d+)?\b/gi, " ");
    const mDiaLen = /[МM]?\s*(\d{1,3}(?:[.,]\d{1,2})?)\s*[хx×*]\s*(\d{1,4}(?:[.,]\d{1,2})?)/i.exec(stripped);
    if (mDiaLen) {
      const prefix = detected.isThreadMetric ? "М" : "";
      sizePart = `${prefix}${formatNumRu(mDiaLen[1])}х${formatNumRu(mDiaLen[2])}`;
    } else {
      const mDiaOnly = /(?:^|\s)[МM]?\s*(\d{1,3}(?:[.,]\d{1,2})?)(?:\s|$)/i.exec(stripped);
      if (mDiaOnly) {
        const prefix = detected.isThreadMetric ? "М" : "";
        sizePart = `${prefix}${formatNumRu(mDiaOnly[1])}`;
      }
    }
  }

  // Дополнительный признак для саморезов, хомутов и перфорации
  const extraModifiers: string[] = [];
  if (detected.typeLabel === "Саморез" || detected.typeLabel === "Шуруп") {
    const isRoofRal = /ral\s*\d{4}/i.test(raw) && /\b(?:4[.,]8|5[.,]5|6[.,]3)\s*[хx×]/i.test(raw);
    if (/кровельн/i.test(raw) || isRoofRal) extraModifiers.push("кровельный");
    else if (/гкл|гипсокартон/i.test(raw)) extraModifiers.push("ГКЛ");
    else if (/сэндвич/i.test(raw)) extraModifiers.push("сэндвич");
    if (/прессшайб/i.test(raw)) extraModifiers.push("прессшайба");
    else if (/потай/i.test(raw)) extraModifiers.push("потай");
    if (/сверл|бур/i.test(raw)) extraModifiers.push("сверло");
    else if (/остр/i.test(raw)) extraModifiers.push("острый");
  } else if (detected.typeLabel === "Хомут") {
    if (/силов|шарнир/i.test(raw)) extraModifiers.push("силовой");
    else if (/бабочк/i.test(raw)) extraModifiers.push("бабочка");
    else if (/червяч/i.test(raw)) extraModifiers.push("червячный");
    else if (/сантех/i.test(raw)) extraModifiers.push("сантехнический");
  } else if (
    detected.typeLabel === "Уголок крепежный" ||
    detected.typeLabel === "Пластина крепежная"
  ) {
    const seriesMatch = /\b(KUR|KUU|KUS|KPL|KP|KU)\b/i.exec(raw);
    if (seriesMatch) extraModifiers.push(seriesMatch[1].toUpperCase());
  }

  // Прочность и твердость (в ЭЛАР пишется через запятую: 8,8 / 10,9 / 200HV)
  let rawStrength = input.strengthClass?.trim() || null;
  if (!rawStrength) {
    const stMatch = /кл\.?\s*пр\.?\s*(\d{1,2}[.,]\d)/i.exec(raw);
    if (stMatch) rawStrength = stMatch[1];
  }
  let strengthPart: string | null = null;
  if (rawStrength && /^\d{1,2}(?:[.,]\d)?$/.test(rawStrength)) {
    strengthPart = formatNumRu(rawStrength);
  }

  const hardnessPart = input.hardness ? input.hardness.replace(/\s+/g, "") : null;
  const finishPart = formatFinishCode(input);

  // Собираем фирменное название: [Тип] [Стандарт] [Размер] [Модификаторы] [Прочность] [Твердость] [Покрытие/Сталь]
  const parts: string[] = [detected.typeLabel];
  if (std) parts.push(std);
  if (sizePart) parts.push(sizePart);
  if (extraModifiers.length > 0) parts.push(extraModifiers.join(" "));
  if (strengthPart && !finishPart.startsWith("A2") && !finishPart.startsWith("A4")) {
    parts.push(strengthPart);
  }
  if (hardnessPart) parts.push(hardnessPart);
  parts.push(finishPart);

  const canonicalName = parts.join(" ").replace(/\s+/g, " ").trim();

  if (FORBIDDEN_BRANDS_RX.test(canonicalName)) {
    return {
      ok: false,
      canonicalName: "",
      rejectReason: "Итоговое название нарушает .project-identity",
    };
  }

  return {
    ok: true,
    canonicalName,
  };
}
