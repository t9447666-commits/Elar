#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKUP_DIR="$ROOT_DIR/backups/db-daily"
mkdir -p "$BACKUP_DIR"

STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
TARGET="$BACKUP_DIR/elar_$STAMP.db"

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
