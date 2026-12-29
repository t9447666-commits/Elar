import { COMPANY_REQUISITES } from "@/lib/company/requisites";
import { getDb } from "@/lib/db";
import { getYandexImagePath } from "@/lib/media/blueprint-map";

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Генерирует YML / XML фид для Яндекс.Товаров и Товарной галереи Директа
 * по актуальным ценам витрины (-1%..-3% ниже эталона, с учетом ручных скидок).
 */
export function buildYandexYmlFeed(limitOffers = 60000): string {
  const db = getDb();
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://elar.group"
  ).replace(/\/$/, "");

  const categories = db
    .prepare(
      "SELECT id, parent_id AS parentId, name FROM categories WHERE is_active = 1 ORDER BY id ASC"
    )
    .all() as Array<{ id: number; parentId: number | null; name: string }>;

  const products = db
    .prepare(
      `SELECT
        p.id,
        p.sku,
        p.slug,
        p.category_id AS categoryId,
        c.name AS categoryName,
        s.code AS standardCode,
        p.name,
        p.diameter,
        p.length_mm AS lengthMm,
        p.strength_class AS strengthClass,
        p.hardness,
        p.coating,
        p.pack_pieces AS packPieces,
        p.pack_weight_kg AS packWeightKg,
        p.price_per_pack_rub AS pricePerPackRub,
        p.price_per_piece_rub AS pricePerPieceRub,
        p.manager_discount_percent AS managerDiscountPercent,
        p.benchmark_in_stock AS benchmarkInStock,
        COALESCE((SELECT SUM(w.qty_available) FROM warehouse_stock w WHERE w.product_id = p.id), 0) AS warehouseQty
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      LEFT JOIN standards s ON s.id = p.standard_id
      WHERE p.is_active = 1
        AND p.is_frozen = 0
        AND p.price_per_pack_rub > 0
      ORDER BY p.benchmark_in_stock DESC, p.id ASC
      LIMIT ?`
    )
    .all(limitOffers) as Array<{
    id: number;
    sku: string;
    slug: string;
    categoryId: number | null;
    categoryName: string | null;
    standardCode: string | null;
    name: string;
    diameter: string | null;
    lengthMm: number | null;
    strengthClass: string | null;
    hardness: string | null;
    coating: string | null;
    packPieces: number;
    packWeightKg: number;
    pricePerPackRub: number;
    pricePerPieceRub: number;
    managerDiscountPercent: number;
    benchmarkInStock: number;
    warehouseQty: number;
  }>;

  const nowIso = new Date().toISOString().slice(0, 16).replace("T", " ");
  const chunks: string[] = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<yml_catalog date="${nowIso}">`,
    "<shop>",
    "<name>ЭЛАР (ELAR.GROUP)</name>", // tq:off
    `<company>${escapeXml(COMPANY_REQUISITES.shortName)}</company>`,
    `<url>${escapeXml(siteUrl)}</url>`,
    "<currencies>",
    '  <currency id="RUR" rate="1"/>',
    "</currencies>",
    "<categories>",
  ];

  for (const cat of categories) {
    const parentAttr = cat.parentId ? ` parentId="${cat.parentId}"` : "";
    chunks.push(
      `  <category id="${cat.id}"${parentAttr}>${escapeXml(cat.name)}</category>`
    );
  }
  if (categories.length === 0) {
    chunks.push('  <category id="1">Крепеж и метизы</category>');
  }

  chunks.push("</categories>");
  chunks.push("<offers>");

  for (const p of products) {
    const factor = Math.max(0, 1 - (p.managerDiscountPercent || 0) / 100);
    const pieceBase =
      p.pricePerPieceRub > 0
        ? p.pricePerPieceRub
        : p.pricePerPackRub / Math.max(1, p.packPieces || 1);
    const finalPrice = Math.round(pieceBase * factor * 100) / 100;
    if (finalPrice <= 0) continue;

    const catId = p.categoryId || categories[0]?.id || 1;
    const yandexImg = getYandexImagePath(p.categoryName || p.name);
    const offerUrl = `${siteUrl}/product/${encodeURIComponent(p.slug)}`;
    const picUrl = `${siteUrl}${yandexImg}`;

    const inStock = (p.warehouseQty || 0) > 0 || p.benchmarkInStock === 1;
    const descParts = [
      p.name,
      p.standardCode ? `Стандарт ${p.standardCode}.` : null,
      p.diameter
        ? `Размер ${p.diameter}${p.lengthMm ? `×${p.lengthMm} мм` : ""}.`
        : null,
      p.strengthClass ? `Класс прочности ${p.strengthClass}.` : null,
      p.coating ? `Покрытие: ${p.coating}.` : null,
      `Заводская фасовка: ${p.packPieces || 1} шт.`,
      "Оптовая поставка для ЮЛ и ИП от 30 000 ₽ с НДС 22%. Отгрузка СПб/ЛО, доставка Москва/МО и РФ.",
    ].filter(Boolean);

    chunks.push(
      `  <offer id="${escapeXml(p.sku)}" available="${inStock ? "true" : "false"}">`
    );
    chunks.push(`    <url>${escapeXml(offerUrl)}</url>`);
    chunks.push(`    <price>${finalPrice.toFixed(2)}</price>`);
    chunks.push("    <currencyId>RUR</currencyId>");
    chunks.push(`    <categoryId>${catId}</categoryId>`);
    chunks.push(`    <picture>${escapeXml(picUrl)}</picture>`);
    chunks.push(`    <name>${escapeXml(p.name)}</name>`);
    chunks.push("    <vendor>ELAR.GROUP</vendor>");
    chunks.push(`    <vendorCode>${escapeXml(p.sku)}</vendorCode>`);
    chunks.push(
      `    <description>${escapeXml(descParts.join(" "))}</description>`
    );
    chunks.push(
      "    <sales_notes>Опт ЮЛ/ИП от 30 000 р., цена за 1 шт., с НДС 22%</sales_notes>" // tq:off
    );

    if (p.standardCode) {
      chunks.push(
        `    <param name="Стандарт">${escapeXml(p.standardCode)}</param>`
      );
    }
    if (p.diameter) {
      chunks.push(
        `    <param name="Диаметр">${escapeXml(p.diameter)}</param>`
      );
    }
    if (p.lengthMm) {
      chunks.push(
        `    <param name="Длина" unit="мм">${p.lengthMm}</param>`
      );
    }
    if (p.strengthClass) {
      chunks.push(
        `    <param name="Класс прочности">${escapeXml(p.strengthClass)}</param>`
      );
    }
    if (p.hardness) {
      chunks.push(
        `    <param name="Твердость">${escapeXml(p.hardness)}</param>`
      );
    }
    if (p.coating) {
      chunks.push(
        `    <param name="Покрытие">${escapeXml(p.coating)}</param>`
      );
    }
    chunks.push(
      `    <param name="Фасовка" unit="шт">${p.packPieces || 1}</param>`
    );
    if (p.packWeightKg > 0) {
      chunks.push(
        `    <param name="Вес упаковки" unit="кг">${p.packWeightKg}</param>`
      );
    }
    chunks.push("  </offer>");
  }

  chunks.push("</offers>");
  chunks.push("</shop>");
  chunks.push("</yml_catalog>");

  return chunks.join("\n");
}
