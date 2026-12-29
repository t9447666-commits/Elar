import { NextRequest, NextResponse } from "next/server";
import { getCurrentAdminRole } from "@/lib/auth/admin-auth";
import { notifyPriceRadarSafetyToTelegram } from "@/lib/integrations/telegram-notify";
import { parseExcelBufferToPriceRows } from "@/lib/parser/open-suppliers-sync";
import {
  importCompetitorPriceRows,
  parseCompetitorCsvText,
  runSafetyKillswitchAudit,
} from "@/lib/pricing/price-engine";

export async function POST(request: NextRequest) {
  const role = await getCurrentAdminRole();
  if (!role) {
    return NextResponse.json({ error: "Требуется авторизация" }, { status: 401 });
  }
  if (role !== "OWNER") {
    return NextResponse.json(
      { error: "Импорт прайсов конкурентов доступен только владельцу" },
      { status: 403 }
    );
  }

  try {
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const competitorCode = String(formData.get("competitorCode") || "").trim();
      const file = formData.get("file");

      if (!competitorCode || !(file instanceof File)) {
        return NextResponse.json(
          { error: "Выберите поставщика и прикрепите файл .xlsx / .xls / .csv" },
          { status: 400 }
        );
      }

      const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 МБ
      if (file.size > MAX_UPLOAD_BYTES) {
        return NextResponse.json(
          { error: "Размер файла не должен превышать 10 МБ" },
          { status: 413 }
        );
      }

      const fileName = file.name.toLowerCase();
      let rows;
      if (fileName.endsWith(".csv") || fileName.endsWith(".tsv") || fileName.endsWith(".txt")) {
        const text = await file.text();
        rows = parseCompetitorCsvText(text);
      } else {
        const buffer = await file.arrayBuffer();
        rows = parseExcelBufferToPriceRows(buffer, `upload://${file.name}`);
      }

      if (rows.length === 0) {
        return NextResponse.json(
          {
            error:
              "В файле не найдено строк с наименованием и ценой (проверьте колонки Наименование / Цена)",
          },
          { status: 400 }
        );
      }

      const report = importCompetitorPriceRows(competitorCode, rows);
      const safety = runSafetyKillswitchAudit();
      if (safety.newlyFrozenCount > 0 || safety.alarms10Count > 0) {
        void notifyPriceRadarSafetyToTelegram(safety).catch((e) =>
          console.error("[RADAR_IMPORT] Ошибка TG-пуша 10%/20%:", e)
        );
      }
      return NextResponse.json({ ok: true, report, safety });
    }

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
    const safety = runSafetyKillswitchAudit();
    if (safety.newlyFrozenCount > 0 || safety.alarms10Count > 0) {
      void notifyPriceRadarSafetyToTelegram(safety).catch((e) =>
        console.error("[RADAR_IMPORT] Ошибка TG-пуша 10%/20%:", e)
      );
    }
    return NextResponse.json({ ok: true, report, safety });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Ошибка загрузки прайс-листа";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
