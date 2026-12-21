/**
 * Сопоставление категорий и наименований крепежа с авторскими SVG-чертежами ELAR.GROUP.
 */
export function getBlueprintPath(categoryOrName: string | null | undefined): string {
  const s = (categoryOrName ?? "").toLowerCase();
  if (s.includes("гайк")) return "/images/blueprints/gajki.svg";
  if (s.includes("шайб") || s.includes("гровер") || s.includes("кольц")) {
    return "/images/blueprints/shajby.svg";
  }
  if (s.includes("винт")) return "/images/blueprints/vinty.svg";
  if (s.includes("шпильк") || s.includes("штанг")) return "/images/blueprints/shpilki.svg";
  if (s.includes("анкер")) return "/images/blueprints/ankery.svg";
  if (s.includes("саморез") || s.includes("шуруп")) return "/images/blueprints/samorezy.svg";
  if (
    s.includes("такелаж") ||
    s.includes("рым") ||
    s.includes("трос") ||
    s.includes("карабин") ||
    s.includes("талреп") ||
    s.includes("цеп")
  ) {
    return "/images/blueprints/takelazh.svg";
  }
  if (s.includes("заклеп") || s.includes("заклёп")) return "/images/blueprints/zaklyopki.svg";
  if (s.includes("хомут")) return "/images/blueprints/homuty.svg";
  if (s.includes("дюбел")) return "/images/blueprints/dyubeli.svg";
  if (s.includes("угол") || s.includes("перфор") || s.includes("пластин")) {
    return "/images/blueprints/perforirovannyj.svg";
  }
  return "/images/blueprints/bolty.svg";
}
