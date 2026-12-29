#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_DIR="$ROOT_DIR/backups/db-daily"
mkdir -p "$BACKUP_DIR"

STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
FILE_NAME="elar_${STAMP}.db.gz"
TARGET="$BACKUP_DIR/elar_${STAMP}.db"

if command -v sqlite3 >/dev/null 2>&1 && [ -f "$ROOT_DIR/data/elar.db" ]; then
  sqlite3 "$ROOT_DIR/data/elar.db" ".backup '$TARGET'"
  gzip -f "$TARGET"
  echo "✅ Горячий бэкап SQLite создан: ${TARGET}.gz"
else
  echo "⚠️ sqlite3 или data/elar.db не найдены"
  exit 1
fi

# Храним 14 последних суточных снимков
find "$BACKUP_DIR" -name "elar_*.db.gz" -type f -mtime +14 -delete || true

# Загружаем переменную из .env, если она не передана в окружении
if [ -z "${YANDEX_DISK_TOKEN:-}" ] && [ -f "$ROOT_DIR/.env" ]; then
  YANDEX_DISK_TOKEN="$(grep -m1 '^YANDEX_DISK_TOKEN=' "$ROOT_DIR/.env" | cut -d= -f2- | sed -e "s/^['\"]//" -e "s/['\"]$//" -e 's/\r$//' || true)"
fi

if [ -z "${YANDEX_DISK_TOKEN:-}" ]; then
  echo "ℹ️ YANDEX_DISK_TOKEN не задан — выгрузка на Яндекс.Диск пропущена."
  exit 0
fi

YADISK_DIR="${YANDEX_DISK_BACKUP_DIR:-disk:/elar-backups}"
YADISK_KEEP_DAYS="${YANDEX_DISK_KEEP_DAYS:-30}"

# Выгрузка в Яндекс.Диск + ротация через официальный REST API (без rclone и jq)
YADISK_TOKEN="$YANDEX_DISK_TOKEN" \
YADISK_DIR="$YADISK_DIR" \
YADISK_KEEP_DAYS="$YADISK_KEEP_DAYS" \
BACKUP_FILE="${TARGET}.gz" \
BACKUP_NAME="$FILE_NAME" \
node - <<'EOF'
const fs = require("node:fs");

const token = process.env.YADISK_TOKEN;
const dir = process.env.YADISK_DIR || "disk:/elar-backups";
const keepDays = Math.max(1, Number.parseInt(process.env.YADISK_KEEP_DAYS || "30", 10) || 30);
const filePath = process.env.BACKUP_FILE;
const fileName = process.env.BACKUP_NAME;
const headers = { Authorization: `OAuth ${token}` };

async function run() {
  // 1. Создать папку (201 = создана, 409 = уже существует)
  const mkRes = await fetch(
    `https://cloud-api.yandex.net/v1/disk/resources?path=${encodeURIComponent(dir)}`,
    { method: "PUT", headers, signal: AbortSignal.timeout(15000) }
  );
  if (mkRes.status !== 201 && mkRes.status !== 409) {
    throw new Error(`Не удалось создать папку ${dir}: HTTP ${mkRes.status} ${await mkRes.text()}`);
  }

  // 2. Получить ссылку для загрузки
  const remotePath = `${dir.replace(/\/$/, "")}/${fileName}`;
  const upUrlRes = await fetch(
    `https://cloud-api.yandex.net/v1/disk/resources/upload?path=${encodeURIComponent(remotePath)}&overwrite=true`,
    { headers, signal: AbortSignal.timeout(15000) }
  );
  if (!upUrlRes.ok) {
    throw new Error(`Не удалось получить upload URL: HTTP ${upUrlRes.status} ${await upUrlRes.text()}`);
  }
  const { href } = await upUrlRes.json();
  if (!href) throw new Error("API Яндекс.Диска не вернул href для загрузки");

  // 3. Загрузить архив (10 минут с запасом на канал VPS -> Яндекс.Диск)
  const buf = fs.readFileSync(filePath);
  const putRes = await fetch(href, {
    method: "PUT",
    body: buf,
    signal: AbortSignal.timeout(600000),
  });
  if (!putRes.ok) {
    throw new Error(`Ошибка загрузки файла на Яндекс.Диск: HTTP ${putRes.status}`);
  }
  const sizeMb = (buf.length / (1024 * 1024)).toFixed(1);
  console.log(`☁️ Загружено на Яндекс.Диск: ${remotePath} (${sizeMb} МБ)`);

  // 4. Ротация старых бэкапов (> keepDays)
  const listRes = await fetch(
    `https://cloud-api.yandex.net/v1/disk/resources?path=${encodeURIComponent(dir)}&limit=100&fields=_embedded.items.name,_embedded.items.path,_embedded.items.created`,
    { headers, signal: AbortSignal.timeout(15000) }
  );
  if (listRes.ok) {
    const data = await listRes.json();
    const items = data?._embedded?.items ?? [];
    const cutoffMs = Date.now() - keepDays * 24 * 60 * 60 * 1000;
    for (const item of items) {
      if (!/^elar_.*\.db\.gz$/.test(item.name || "")) continue;
      const createdMs = Date.parse(item.created || "");
      if (Number.isFinite(createdMs) && createdMs < cutoffMs) {
        await fetch(
          `https://cloud-api.yandex.net/v1/disk/resources?path=${encodeURIComponent(item.path)}&permanently=true`,
          { method: "DELETE", headers, signal: AbortSignal.timeout(15000) }
        );
        console.log(`🧹 Удалён старый облачный бэкап: ${item.name}`);
      }
    }
  }
}

run().catch((err) => {
  console.error("❌ Ошибка облачного бэкапа:", err.message || err);
  process.exit(1);
});
EOF
