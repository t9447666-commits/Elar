import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import {
  importCompetitorPriceRows,
  parseCompetitorCsvText,
} from "@/lib/pricing/price-engine";

export async function POST(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      competitorCode?: string;
      csvText?: string;
    };
    const competitorCode = (body.competitorCode || "").trim();
    const csvText = String(body.csvText || "");

    if (!competitorCode || !csvText.trim()) {
      return NextResponse.json(
        { error: "Выберите конкурента и вставьте строки прайс-листа" },
        { status: 400 }
      );
    }

    const rows = parseCompetitorCsvText(csvText);
    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Не удалось распознать строки (формат: Наименование ; Цена ; Ед.изм)" },
        { status: 400 }
      );
    }

    const report = importCompetitorPriceRows(competitorCode, rows);
    return NextResponse.json({ ok: true, report });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Ошибка загрузки прайс-листа";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
