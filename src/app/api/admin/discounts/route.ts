import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import {
  applyManualDiscount,
  getManagerDiscounts,
} from "@/lib/db/admin-queries";

export async function GET() {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  return NextResponse.json({ discounts: getManagerDiscounts() });
}

export async function POST(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      scope?: "SKU" | "CATEGORY";
      targetKey?: string;
      discountPercent?: number;
      comment?: string;
    };

    const scope = body.scope === "CATEGORY" ? "CATEGORY" : "SKU";
    const targetKey = (body.targetKey || "").trim();
    const discountPercent = Number(body.discountPercent ?? 0);

    if (!targetKey || !Number.isFinite(discountPercent)) {
      return NextResponse.json(
        { error: "Укажите артикул SKU (или slug категории) и процент скидки" },
        { status: 400 }
      );
    }

    if (role === "MANAGER" && (discountPercent < 0 || discountPercent > 15)) {
      return NextResponse.json(
        { error: "Лимит скидки для Менеджера: от 0% до 15% (выше — только Владелец)" },
        { status: 403 }
      );
    }

    const affected = applyManualDiscount({
      scope,
      targetKey,
      discountPercent,
      comment: (body.comment || "").trim(),
      updatedBy: role.toLowerCase(),
    });

    return NextResponse.json({
      ok: true,
      affected,
      discounts: getManagerDiscounts(),
    });
  } catch {
    return NextResponse.json(
      { error: "Не удалось сохранить скидку" },
      { status: 500 }
    );
  }
}
