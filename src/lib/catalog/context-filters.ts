export interface FilterChip {
  id: string;
  label: string;
  tokens: string[]; // AND-или-OR токены для SQL-поиска по search_text/name
}

export interface LengthPreset {
  id: string;
  label: string;
  min?: number;
  max?: number;
}

export interface ContextFilterProfile {
  profileId: string;
  title: string;
  diameterUnitLabel: string;
  diameters: string[];
  showLength: boolean;
  showStrengthClasses: boolean;
  lengthPresets: LengthPreset[];
  subtypeChips: FilterChip[];
  finishChips: FilterChip[];
}

export const STRENGTH_CLASS_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "4.8", label: "4,8" },
  { value: "5.8", label: "5,8" },
  { value: "6.8", label: "6,8" },
  { value: "8.8", label: "8,8" },
  { value: "10.9", label: "10,9" },
  { value: "12.9", label: "12,9" },
];

const DEFAULT_LENGTH_PRESETS: LengthPreset[] = [
  { id: "all", label: "Любая" },
  { id: "short", label: "≤ 30 мм", min: 1, max: 30 },
  { id: "mid", label: "30–60 мм", min: 30, max: 60 },
  { id: "long", label: "65–120 мм", min: 65, max: 120 },
  { id: "xlong", label: "130+ мм", min: 130 },
];

const COMMON_FINISH_CHIPS: FilterChip[] = [
  { id: "zn", label: "Цинк (Zn)", tokens: ["zn", "цинк"] },
  { id: "hdg", label: "Гор. цинк (HDG)", tokens: ["hdg", "горяч"] },
  { id: "yzn", label: "Желт. цинк (YZN)", tokens: ["yzn", "желт"] },
  { id: "a2", label: "Нерж. А2", tokens: ["a2"] },
  { id: "a4", label: "Нерж. А4", tokens: ["a4"] },
  { id: "st", label: "Черная (St/Окс)", tokens: ["st", "окс", "фосф"] },
  { id: "brass", label: "Латунь", tokens: ["латунь"] },
];

const PROFILES: Record<string, ContextFilterProfile> = {
  shurupy: {
    profileId: "shurupy",
    title: "Шурупы и саморезы",
    diameterUnitLabel: "ДИАМЕТР СТЕРЖНЯ (мм)",
    diameters: ["all", "2.5", "3", "3.5", "3.8", "4", "4.2", "4.8", "5", "5.5", "6.3"],
    showLength: true,
    showStrengthClasses: false,
    lengthPresets: [
      { id: "all", label: "Любая" },
      { id: "short", label: "≤ 25 мм", min: 1, max: 25 },
      { id: "mid", label: "25–55 мм", min: 25, max: 55 },
      { id: "long", label: "60–110 мм", min: 60, max: 110 },
      { id: "xlong", label: "120+ мм", min: 120 },
    ],
    subtypeChips: [
      { id: "drill", label: "Со сверлом (бур)", tokens: ["сверло", "7504"] },
      { id: "sharp", label: "Острый", tokens: ["острый"] },
      { id: "press", label: "Прессшайба", tokens: ["прессшайба"] },
      { id: "potay", label: "Потай", tokens: ["потай", "965", "7982"] },
      { id: "metal", label: "По металлу", tokens: ["металл"] },
      { id: "wood", label: "По дереву / ГКЛ", tokens: ["дерев", "гкл", "гд", "универсаль"] },
    ],
    finishChips: [
      { id: "zn", label: "Цинк (Zn)", tokens: ["zn", "цинк"] },
      { id: "fosf", label: "Фосфат (черн.)", tokens: ["фосф", "окс"] },
      { id: "yzn", label: "Желт. цинк (YZN)", tokens: ["yzn", "желт"] },
      { id: "ral", label: "Кровельный RAL", tokens: ["ral"] },
      { id: "a2", label: "Нерж. А2", tokens: ["a2"] },
      { id: "a4", label: "Нерж. А4", tokens: ["a4"] },
    ],
  },
  shajby: {
    profileId: "shajby",
    title: "Шайбы и стопорные кольца",
    diameterUnitLabel: "ПОД РЕЗЬБУ / ВАЛ (мм)",
    diameters: ["all", "M3", "M4", "M5", "M6", "M8", "M10", "M12", "M14", "M16", "M20", "M24", "M30"],
    showLength: false,
    showStrengthClasses: false,
    lengthPresets: [],
    subtypeChips: [
      { id: "flat", label: "Плоская (DIN 125)", tokens: ["плоская", "125", "11371"] },
      { id: "wide", label: "Увеличенная (DIN 9021)", tokens: ["увеличенная", "9021", "6958"] },
      { id: "grover", label: "Гровер (DIN 127)", tokens: ["пружинная", "127", "6402"] },
      { id: "ring", label: "Стопорное кольцо", tokens: ["кольцо стопорное", "471", "472", "6799"] },
      { id: "heavy", label: "Усиленная / Контактная", tokens: ["усиленная", "контактная", "7349", "6795"] },
    ],
    finishChips: COMMON_FINISH_CHIPS,
  },
  gajki: {
    profileId: "gajki",
    title: "Гайки",
    diameterUnitLabel: "РЕЗЬБА ГАЙКИ (мм)",
    diameters: ["all", "M3", "M4", "M5", "M6", "M8", "M10", "M12", "M14", "M16", "M20", "M24", "M30", "M36"],
    showLength: false,
    showStrengthClasses: true,
    lengthPresets: [],
    subtypeChips: [
      { id: "hex", label: "Шестигранная (DIN 934)", tokens: ["934", "5915", "5927", "4032"] },
      { id: "nyloc", label: "Самоконтрящаяся (DIN 985)", tokens: ["самоконтрящаяся", "985", "982"] },
      { id: "flange", label: "С фланцем (DIN 6923)", tokens: ["фланц", "6923"] },
      { id: "low", label: "Низкая (DIN 439)", tokens: ["низкая", "439"] },
      { id: "coupler", label: "Соединительная (DIN 6334)", tokens: ["соединительная", "6334"] },
      { id: "cap", label: "Колпачковая / Барашек", tokens: ["колпачковая", "барашек", "1587", "315"] },
    ],
    finishChips: COMMON_FINISH_CHIPS,
  },
  bolty: {
    profileId: "bolty",
    title: "Болты",
    diameterUnitLabel: "ДИАМЕТР РЕЗЬБЫ (мм)",
    diameters: ["all", "M5", "M6", "M8", "M10", "M12", "M14", "M16", "M20", "M24", "M30", "M36", "M42", "M48"],
    showLength: true,
    showStrengthClasses: true,
    lengthPresets: DEFAULT_LENGTH_PRESETS,
    subtypeChips: [
      { id: "din933", label: "Полная резьба (DIN 933)", tokens: ["933", "4017"] },
      { id: "din931", label: "Неполная (DIN 931)", tokens: ["931", "4014"] },
      { id: "gost7798", label: "ГОСТ 7798 / 7805", tokens: ["7798", "7805"] },
      { id: "hs52644", label: "Высокопроч. 52644 / 6914", tokens: ["52644", "6914", "высокопрочный"] },
      { id: "din603", label: "Мебельный (DIN 603)", tokens: ["мебельный", "603", "7802"] },
      { id: "flange", label: "Фланцевый / Откидной", tokens: ["фланц", "откидной", "444", "6921"] },
    ],
    finishChips: COMMON_FINISH_CHIPS,
  },
  vinty: {
    profileId: "vinty",
    title: "Винты",
    diameterUnitLabel: "ДИАМЕТР РЕЗЬБЫ (мм)",
    diameters: ["all", "M2", "M3", "M4", "M5", "M6", "M8", "M10", "M12", "M16", "M20"],
    showLength: true,
    showStrengthClasses: true,
    lengthPresets: DEFAULT_LENGTH_PRESETS,
    subtypeChips: [
      { id: "din912", label: "Внутр. шестигранник (DIN 912)", tokens: ["912", "11738", "4762"] },
      { id: "potay", label: "Потайной (DIN 965 / 7991)", tokens: ["965", "7991", "17475"] },
      { id: "setscrew", label: "Установочный (913–916)", tokens: ["установочный", "913", "914", "916", "553"] },
      { id: "round", label: "Полукруглый / Цилиндр.", tokens: ["7985", "7380", "84", "17473"] },
    ],
    finishChips: COMMON_FINISH_CHIPS,
  },
  shpilki: {
    profileId: "shpilki",
    title: "Шпильки резьбовые",
    diameterUnitLabel: "ДИАМЕТР ШПИЛЬКИ (мм)",
    diameters: ["all", "M6", "M8", "M10", "M12", "M14", "M16", "M20", "M24", "M30", "M36"],
    showLength: true,
    showStrengthClasses: true,
    lengthPresets: [
      { id: "all", label: "Любая" },
      { id: "l1000", label: "1000 мм (1 м)", min: 1000, max: 1000 },
      { id: "l2000", label: "2000 мм (2 м)", min: 2000, max: 2000 },
      { id: "l3000", label: "3000 мм (3 м)", min: 3000, max: 3000 },
      { id: "short", label: "ГОСТ ≤ 500 мм", min: 1, max: 500 },
    ],
    subtypeChips: [
      { id: "din975", label: "Штанга DIN 975 / 976", tokens: ["975", "976"] },
      { id: "gost", label: "Шпилька ГОСТ", tokens: ["гост"] },
      { id: "santeh", label: "Сантехшпилька", tokens: ["сантехшпилька"] },
    ],
    finishChips: COMMON_FINISH_CHIPS,
  },
  ankery_dyubeli: {
    profileId: "ankery_dyubeli",
    title: "Анкеры и Дюбели",
    diameterUnitLabel: "ДИАМЕТР БУРА / РЕЗЬБЫ (мм)",
    diameters: ["all", "6", "8", "10", "12", "14", "16", "20", "24"],
    showLength: true,
    showStrengthClasses: false,
    lengthPresets: DEFAULT_LENGTH_PRESETS,
    subtypeChips: [
      { id: "wedge", label: "Анкер клиновой", tokens: ["клиновой"] },
      { id: "dropin", label: "Анкер забивной", tokens: ["забивной"] },
      { id: "bolt_anchor", label: "Анкерный болт", tokens: ["анкер"] },
      { id: "frame", label: "Дюбель рамный", tokens: ["рамный"] },
      { id: "nail", label: "Дюбель-гвоздь / Нейлон", tokens: ["дюбель"] },
    ],
    finishChips: [
      { id: "zn", label: "Цинк (Zn)", tokens: ["zn", "цинк"] },
      { id: "a2", label: "Нерж. А2", tokens: ["a2"] },
      { id: "a4", label: "Нерж. А4", tokens: ["a4"] },
      { id: "brass", label: "Латунь", tokens: ["латунь"] },
    ],
  },
  zaklyopki: {
    profileId: "zaklyopki",
    title: "Заклепки",
    diameterUnitLabel: "ДИАМЕТР ЗАКЛЕПКИ (мм)",
    diameters: ["all", "2.4", "3", "3.2", "4", "4.8", "5", "6", "6.4", "8", "10"],
    showLength: true,
    showStrengthClasses: false,
    lengthPresets: [
      { id: "all", label: "Любая" },
      { id: "short", label: "≤ 12 мм", min: 1, max: 12 },
      { id: "mid", label: "12–25 мм", min: 12, max: 25 },
      { id: "long", label: "26+ мм", min: 26 },
    ],
    subtypeChips: [
      { id: "blind", label: "Вытяжная", tokens: ["вытяжная", "7337"] },
      { id: "nut", label: "Гайка-заклепка", tokens: ["гайка-заклепка"] },
      { id: "solid", label: "Под молоток (ГОСТ)", tokens: ["10299", "10300"] },
    ],
    finishChips: [
      { id: "al", label: "Алюминий (Al/St)", tokens: ["al/st", "алюмин"] },
      { id: "a2", label: "Нерж. А2", tokens: ["a2"] },
      { id: "a4", label: "Нерж. А4", tokens: ["a4"] },
      { id: "zn", label: "Сталь / Цинк", tokens: ["zn", "st"] },
    ],
  },
  default: {
    profileId: "default",
    title: "Весь крепеж и метизы",
    diameterUnitLabel: "ШКАЛА ШТАНГЕНЦИРКУЛЯ · ДИАМЕТР (мм)",
    diameters: [
      "all", "M3", "M4", "M5", "M6", "M8", "M10", "M12", "M14", "M16", "M20", "M24", "M30", "M36", "M42", "M48",
    ],
    showLength: true,
    showStrengthClasses: true,
    lengthPresets: DEFAULT_LENGTH_PRESETS,
    subtypeChips: [],
    finishChips: COMMON_FINISH_CHIPS,
  },
};

/**
 * Определяет контекстный набор фильтров по выбранной категории ИЛИ тексту поиска.
 */
export function resolveContextFilterProfile(
  categorySlug: string,
  searchQuery: string
): ContextFilterProfile {
  const q = searchQuery.toLowerCase();

  if (
    categorySlug === "shurupy-samorezy" ||
    /саморез|шуруп/i.test(q)
  ) {
    return PROFILES.shurupy;
  }
  if (
    categorySlug === "shajbyi" ||
    categorySlug === "kolca-shajby-stopornye" ||
    /шайб|гровер|стопорн.*кольц/i.test(q)
  ) {
    return PROFILES.shajby;
  }
  if (categorySlug === "gajki" || /(?:^|\s)гайк/i.test(q)) {
    return PROFILES.gajki;
  }
  if (categorySlug === "bolty" || /(?:^|\s)болт/i.test(q)) {
    return PROFILES.bolty;
  }
  if (categorySlug === "vinty" || /(?:^|\s)винт/i.test(q)) {
    return PROFILES.vinty;
  }
  if (
    categorySlug === "shpilki-shtangi" ||
    categorySlug === "santekhshpilka" ||
    /шпильк|штанг/i.test(q)
  ) {
    return PROFILES.shpilki;
  }
  if (
    categorySlug === "ankery" ||
    categorySlug === "dyubelnaya-tekhnika" ||
    /анкер|дюбел/i.test(q)
  ) {
    return PROFILES.ankery_dyubeli;
  }
  if (categorySlug === "zaklyopki" || /закл[её]пк/i.test(q)) {
    return PROFILES.zaklyopki;
  }

  return PROFILES.default;
}
