import { NextRequest, NextResponse } from "next/server";
import { getSizeMatrixData } from "@/lib/db/public-queries";
import { guardCatalogApi } from "@/lib/security/shield";

export async function GET(request: NextRequest) {
  const guard = guardCatalogApi(request, "catalog_matrix", 45);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.message }, { status: guard.status });
  }

  const searchParams = request.nextUrl.searchParams;
  const categorySlug = searchParams.get("category") ?? undefined;
  const standardCode = searchParams.get("standard") ?? undefined;
  const highStrengthOnly = searchParams.get("hs") === "1";

  try {
    const matrix = getSizeMatrixData({
      categorySlug,
      standardCode,
      highStrengthOnly,
    });
    return NextResponse.json(matrix);
  } catch (err) {
    console.error("Ошибка построения шахматки размеров:", err);
    return NextResponse.json(
      { error: "Не удалось загрузить шахматку размеров" },
      { status: 500 }
    );
  }
}
