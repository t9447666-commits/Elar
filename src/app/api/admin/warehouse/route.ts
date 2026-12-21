import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import {
  searchAdminWarehouseStock,
  updateWarehouseStockRow,
} from "@/lib/db/admin-queries";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") || "";
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const items = searchAdminWarehouseStock(q, 80);
  return NextResponse.json({ items });
}

export async function PATCH(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }
  if (role !== "OWNER") {
    return NextResponse.json(
      { error: "Редактировать себестоимость и остатки склада может только Владелец (OWNER)" },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as {
      id?: number;
      qtyAvailable?: number;
      costPriceRub?: number;
    };
    if (!body.id) {
      return NextResponse.json({ error: "Укажите id позиции" }, { status: 400 });
    }
    updateWarehouseStockRow(
      Number(body.id),
      Number(body.qtyAvailable ?? 0),
      Number(body.costPriceRub ?? 0)
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ошибка обновления склада" }, { status: 500 });
  }
}
