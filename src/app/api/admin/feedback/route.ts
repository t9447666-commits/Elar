import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import {
  addManagerFeedback,
  getManagerFeedbackList,
  updateManagerFeedbackStatus,
} from "@/lib/db/admin-queries";

export async function GET() {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }
  return NextResponse.json({ items: getManagerFeedbackList(50) });
}

export async function POST(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      area?: string;
      comment?: string;
    };
    const area = (body.area || "Общее").trim().slice(0, 80);
    const comment = (body.comment || "").trim().slice(0, 2000);
    if (comment.length < 3) {
      return NextResponse.json(
        { error: "Опишите пожелание или замечание (минимум 3 символа)" },
        { status: 400 }
      );
    }

    addManagerFeedback(role, area, comment);
    return NextResponse.json({
      ok: true,
      items: getManagerFeedbackList(50),
    });
  } catch {
    return NextResponse.json(
      { error: "Не удалось сохранить предложение" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role || role !== "OWNER") {
    return NextResponse.json(
      { error: "Менять статус замечаний может только Владелец" },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as { id?: number; status?: string };
    if (!body.id || !body.status) {
      return NextResponse.json({ error: "Укажите id и status" }, { status: 400 });
    }
    updateManagerFeedbackStatus(Number(body.id), String(body.status));
    return NextResponse.json({
      ok: true,
      items: getManagerFeedbackList(50),
    });
  } catch {
    return NextResponse.json({ error: "Ошибка обновления статуса" }, { status: 500 });
  }
}
