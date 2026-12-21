import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import { getDb } from "@/lib/db";

export async function GET() {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }

  const db = getDb();
  const stopRow = db
    .prepare("SELECT value FROM system_settings WHERE key = 'EMERGENCY_STOP_ENABLED'")
    .get() as { value: string } | undefined;
  const logs = db
    .prepare(
      `SELECT id, event_type AS eventType, message, created_at AS createdAt
       FROM price_engine_logs
       ORDER BY id DESC
       LIMIT 20`
    )
    .all() as Array<{
    id: number;
    eventType: string;
    message: string;
    createdAt: string;
  }>;

  return NextResponse.json({
    emergencyStopEnabled: stopRow?.value === "true",
    logs,
  });
}

export async function POST(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role || role !== "OWNER") {
    return NextResponse.json(
      { error: "Красным рубильником может управлять только Владелец (OWNER)" },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as { emergencyStopEnabled?: boolean };
    const enabled = Boolean(body.emergencyStopEnabled);
    const db = getDb();

    db.prepare(
      `INSERT INTO system_settings (key, value, updated_at)
       VALUES ('EMERGENCY_STOP_ENABLED', ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
    ).run(enabled ? "true" : "false");

    db.prepare(
      "INSERT INTO price_engine_logs (event_type, message) VALUES ('EMERGENCY_STOP', ?)"
    ).run(
      enabled
        ? "Включен глобальный EMERGENCY_STOP из Админки владельца"
        : "Снят глобальный EMERGENCY_STOP из Админки владельца"
    );

    return NextResponse.json({ ok: true, emergencyStopEnabled: enabled });
  } catch {
    return NextResponse.json(
      { error: "Не удалось переключить EMERGENCY_STOP" },
      { status: 500 }
    );
  }
}
