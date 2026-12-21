import { NextRequest, NextResponse } from "next/server";
import { matchSpecificationText } from "@/lib/matcher/spec-matcher";
import { guardCatalogApi } from "@/lib/security/shield";

export async function POST(request: NextRequest) {
  const guard = guardCatalogApi(request, "catalog_match_spec", 15);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.message }, { status: guard.status });
  }

  try {
    const body = (await request.json()) as { text?: unknown };
    const rawText = typeof body?.text === "string" ? body.text : "";

    if (!rawText.trim()) {
      return NextResponse.json(
        { error: "Передайте текст спецификации или строки из Excel/CSV" },
        { status: 400 }
      );
    }

    if (rawText.length > 50000) {
      return NextResponse.json(
        { error: "Слишком большой объем текста (максимум 150 позиций за раз)" },
        { status: 413 }
      );
    }

    const summary = matchSpecificationText(rawText, 150);
    return NextResponse.json(summary);
  } catch (err) {
    console.error("Ошибка разбора спецификации:", err);
    return NextResponse.json(
      { error: "Не удалось распознать спецификацию" },
      { status: 500 }
    );
  }
}
