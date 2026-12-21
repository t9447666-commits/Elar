#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
LABEL="${1:-manual}"
STAMP="$(date +%Y-%m-%d_%H-%M-%S)"
TARGET_DIR="$ROOT_DIR/backups/${STAMP}_${LABEL}"

mkdir -p "$TARGET_DIR"

rsync -a \
  --exclude 'backups/' \
  --exclude '.git/' \
  --exclude 'node_modules/' \
  --exclude 'site/bitrix/cache/' \
  --exclude 'site/bitrix/managed_cache/' \
  --exclude 'site/bitrix/stack_cache/' \
  --exclude 'site/bitrix/html_pages/' \
  "$ROOT_DIR/" "$TARGET_DIR/"

echo "✅ Бэкап ELAR создан: $TARGET_DIR"
