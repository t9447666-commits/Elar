import { NextRequest, NextResponse } from "next/server";
import {
  type CatalogSortBy,
  findProductAnalogs,
  getAvailableDiameters,
  getCatalogStats,
  getFilterSuggestions,
  searchPublicProductsAdvanced,
} from "@/lib/db/public-queries";
import { guardCatalogApi } from "@/lib/security/shield";

export async function GET(request: NextRequest) {
  const guard = guardCatalogApi(request, "catalog_search", 60);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.message }, { status: guard.status });
  }

  const searchParams = request.nextUrl.searchParams;
  const analogForSku = searchParams.get("analogsFor");

  try {
    if (analogForSku) {
      const analogs = findProductAnalogs(analogForSku.trim(), 8);
      return NextResponse.json({ analogs });
    }

    const q = searchParams.get("q") ?? undefined;
    const categorySlug = searchParams.get("category") ?? undefined;
    const diameter = searchParams.get("diameter") ?? undefined;
    const lenMinRaw = searchParams.get("lenMin");
    const lenMaxRaw = searchParams.get("lenMax");
    const lenExactRaw = searchParams.get("lenExact");
    const highStrengthOnly = searchParams.get("hs") === "1";
    const onlyLocalStock = searchParams.get("local") === "1";
    const sortRaw = searchParams.get("sort");
    const sortBy: CatalogSortBy =
      sortRaw === "stock_first" || sortRaw === "price_asc"
        ? sortRaw
        : "size_asc";
    const strengthClass = searchParams.get("strength") ?? undefined;
    const standardQuery = searchParams.get("std") ?? undefined;
    const subtypeRaw = searchParams.get("subtype") ?? "";
    const finishRaw = searchParams.get("finish") ?? "";
    const materialRaw = searchParams.get("material") ?? "";

    const subtypeTokens = subtypeRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    const finishTokens = finishRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    const materialTokens = materialRaw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);

    const lengthMin = lenMinRaw ? Number.parseFloat(lenMinRaw) : undefined;
    const lengthMax = lenMaxRaw ? Number.parseFloat(lenMaxRaw) : undefined;
    const exactLengthMm = lenExactRaw
      ? Number.parseFloat(lenExactRaw.replace(",", "."))
      : undefined;

    const queryParams = {
      q,
      categorySlug,
      diameter,
      lengthMin: Number.isFinite(lengthMin) ? lengthMin : undefined,
      lengthMax: Number.isFinite(lengthMax) ? lengthMax : undefined,
      exactLengthMm:
        exactLengthMm !== undefined &&
        Number.isFinite(exactLengthMm) &&
        exactLengthMm > 0
          ? exactLengthMm
          : undefined,
      highStrengthOnly,
      onlyLocalStock,
      sortBy,
      strengthClass,
      standardQuery,
      subtypeTokens,
      finishTokens,
      materialTokens,
      limit: 60,
    };

    const products = searchPublicProductsAdvanced(queryParams);
    const availableDiameters = getAvailableDiameters(queryParams);
    const suggestions = getFilterSuggestions(queryParams);
    const stats = getCatalogStats();
    return NextResponse.json({ products, availableDiameters, suggestions, stats });
  } catch (err) {
    console.error("Ошибка поиска каталога:", err);
    return NextResponse.json(
      { error: "Не удалось выполнить поиск" },
      { status: 500 }
    );
  }
}
