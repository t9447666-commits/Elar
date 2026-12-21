import { NextRequest, NextResponse } from "next/server";
import { lookupCompanyByInn } from "@/lib/integrations/dadata";
import { guardCatalogApi } from "@/lib/security/shield";

export async function GET(request: NextRequest) {
  const guard = guardCatalogApi(request, "company_by_inn", 30);
  if (!guard.ok) {
    return NextResponse.json({ error: guard.message }, { status: guard.status });
  }

  const inn = request.nextUrl.searchParams.get("inn") || "";
  const result = await lookupCompanyByInn(inn);

  if (!result) {
    return NextResponse.json(
      { error: "Некорректный ИНН (проверьте 10 цифр для ЮЛ или 12 для ИП)" },
      { status: 400 }
    );
  }

  return NextResponse.json(result);
}
