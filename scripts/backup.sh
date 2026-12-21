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
  --exclude '.next/' \
  --exclude '.next_safe_backup/' \
  "$ROOT_DIR/" "$TARGET_DIR/"

echo "✅ Бэкап ELAR 2.0 создан: $TARGET_DIR"
