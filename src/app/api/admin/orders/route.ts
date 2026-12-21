import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import {
  getAdminOrders,
  updateOrderStatusAndNote,
} from "@/lib/db/admin-queries";

export async function GET() {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const orders = getAdminOrders(100);
  return NextResponse.json({ orders, role });
}

export async function PATCH(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      orderId?: number;
      status?: string;
      managerNote?: string;
    };
    if (!body.orderId || !body.status) {
      return NextResponse.json(
        { error: "Укажите orderId и status" },
        { status: 400 }
      );
    }
    updateOrderStatusAndNote(
      Number(body.orderId),
      String(body.status),
      body.managerNote ?? null
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Ошибка обновления заказа" }, { status: 500 });
  }
}
