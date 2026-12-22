/**
 * Сопоставление категорий и наименований крепежа с авторскими чертежами ELAR.GROUP.
 * - getBlueprintPath(): векторный темный SVG для интерфейса терминала на сайте.
 * - getYandexImagePath(): растровый светлый JPG 1000×1000 для Яндекс.Товаров, Директа и Schema.org.
 */
function resolveCategorySlug(categoryOrName: string | null | undefined): string {
  const s = (categoryOrName ?? "").toLowerCase();
  if (s.includes("гайк")) return "gajki";
  if (s.includes("шайб") || s.includes("гровер") || s.includes("кольц")) {
    return "shajby";
  }
  if (s.includes("винт")) return "vinty";
  if (s.includes("шпильк") || s.includes("штанг")) return "shpilki";
  if (s.includes("анкер")) return "ankery";
  if (s.includes("саморез") || s.includes("шуруп")) return "samorezy";
  if (
    s.includes("такелаж") ||
    s.includes("рым") ||
    s.includes("трос") ||
    s.includes("карабин") ||
    s.includes("талреп") ||
    s.includes("цеп")
  ) {
    return "takelazh";
  }
  if (s.includes("заклеп") || s.includes("заклёп")) return "zaklyopki";
  if (s.includes("хомут")) return "homuty";
  if (s.includes("дюбел")) return "dyubeli";
  if (s.includes("угол") || s.includes("перфор") || s.includes("пластин")) {
    return "perforirovannyj";
  }
  return "bolty";
}

export function getBlueprintPath(categoryOrName: string | null | undefined): string {
  return `/images/blueprints/${resolveCategorySlug(categoryOrName)}.svg`;
}

export function getYandexImagePath(categoryOrName: string | null | undefined): string {
  return `/images/yandex/${resolveCategorySlug(categoryOrName)}.jpg`;
}
