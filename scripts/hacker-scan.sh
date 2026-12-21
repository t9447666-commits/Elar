#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
WARN=0

echo "=== Сканирование безопасности ELAR 2.0 (Белый + Черный хакер) ==="

for secret_rule in '^\.env$' '^secrets/$' '^backups/$' '^data/$' '^materials/$' '^\*\.db$'; do
  if ! grep -qE "$secret_rule" "$ROOT_DIR/.gitignore"; then
    echo "🔴 В .gitignore отсутствует обязательное исключение: $secret_rule"
    WARN=$((WARN + 1))
  fi
done

if grep -rn -E "(bot[0-9]{8,}:[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16})" \
  "$ROOT_DIR/AGENTS.md" "$ROOT_DIR/docs" "$ROOT_DIR/scripts" "$ROOT_DIR/library" "$ROOT_DIR/content" 2>/dev/null; then
  echo "🔴 Обнаружены подозрительные токены/ключи в открытых файлах!"
  WARN=$((WARN + 1))
else
  echo "🟢 Открытых токенов/ключей в отслеживаемых файлах не обнаружено."
fi

if [ "$WARN" -gt 0 ]; then
  echo "🔴 Аудит безопасности выявил проблем: $WARN"
  exit 1
fi

echo "🟢 Статус безопасности (Белый + Черный хакер): Чисто."
