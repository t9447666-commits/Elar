/**
 * Сопоставление категорий и наименований крепежа с авторскими чертежами ELAR.GROUP.
 * - getBlueprintPath(): векторный темный SVG для интерфейса терминала на сайте.
 * - getYandexImagePath(): растровый светлый JPG 1000×1000 для Яндекс.Товаров, Директа и Schema.org.
 */
function resolveCategorySlug(
  primaryName: string | null | undefined,
  fallbackCategory?: string | null | undefined
): string {
  const check = (raw: string | null | undefined): string | null => {
    const s = (raw ?? "").toLowerCase();
    if (!s) return null;
    if (s.includes("рым")) return "takelazh";
    if (s.includes("гайк")) return "gajki";
    if (s.includes("шайб") || s.includes("гровер") || s.includes("кольц")) {
      return "shajby";
    }
    if (s.includes("винт")) return "vinty";
    if (s.includes("шпильк") || s.includes("штанг")) return "shpilki";
    if (s.includes("анкер")) return "ankery";
    if (s.includes("дюбел")) return "dyubeli";
    if (s.includes("саморез") || s.includes("шуруп")) return "samorezy";
    if (
      s.includes("такелаж") ||
      s.includes("трос") ||
      s.includes("карабин") ||
      s.includes("талреп") ||
      s.includes("коуш") ||
      s.includes("скоба") ||
      s.includes("зажим") ||
      s.includes("цеп")
    ) {
      return "takelazh";
    }
    if (s.includes("заклеп") || s.includes("заклёп")) return "zaklyopki";
    if (s.includes("хомут")) return "homuty";
    if (
      s.includes("угол") ||
      s.includes("перфор") ||
      s.includes("пластин") ||
      s.includes("кронштейн") ||
      s.includes("опора")
    ) {
      return "perforirovannyj";
    }
    if (s.includes("штифт")) return "shtifty";
    if (s.includes("шплинт")) return "shplinty";
    if (s.includes("гвозд")) return "gvozdi";
    if (s.includes("шпонк")) return "shponki";
    if (s.includes("болт")) return "bolty";
    return null;
  };

  return check(primaryName) ?? check(fallbackCategory) ?? "bolty";
}

export function getBlueprintPath(
  primaryName: string | null | undefined,
  fallbackCategory?: string | null | undefined
): string {
  return `/images/blueprints/${resolveCategorySlug(primaryName, fallbackCategory)}.svg`;
}

const YANDEX_JPG_FALLBACK: Record<string, string> = {
  shtifty: "shpilki",
  shplinty: "zaklyopki",
  gvozdi: "samorezy",
  shponki: "perforirovannyj",
};

export function getYandexImagePath(
  primaryName: string | null | undefined,
  fallbackCategory?: string | null | undefined
): string {
  const slug = resolveCategorySlug(primaryName, fallbackCategory);
  return `/images/yandex/${YANDEX_JPG_FALLBACK[slug] ?? slug}.jpg`;
}
