import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import {
  getAdminCustomersList,
  updateAdminCustomerSettings,
} from "@/lib/db/admin-queries";

export async function GET() {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }
  return NextResponse.json({ items: getAdminCustomersList(100) });
}

export async function PATCH(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      customerId?: number;
      isVerifiedInn?: boolean;
      personalDiscountPercent?: number;
    };
    if (!body.customerId) {
      return NextResponse.json(
        { error: "Укажите customerId" },
        { status: 400 }
      );
    }

    updateAdminCustomerSettings({
      customerId: Number(body.customerId),
      isVerifiedInn:
        typeof body.isVerifiedInn === "boolean"
          ? body.isVerifiedInn
          : undefined,
      personalDiscountPercent:
        typeof body.personalDiscountPercent === "number"
          ? body.personalDiscountPercent
          : undefined,
      updatedBy: role,
    });

    return NextResponse.json({
      ok: true,
      items: getAdminCustomersList(100),
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Ошибка обновления клиента",
      },
      { status: 400 }
    );
  }
}
