#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
WARN=0

echo "=== Сканирование безопасности ELAR (Белый + Черный хакер) ==="

for secret_rule in '^\.env$' '^secrets/$' '^backups/$' '^\*\.sql$' 'site/bitrix/\.settings\.php' 'site/bitrix/php_interface/dbconn\.php'; do
  if ! grep -qE "$secret_rule" "$ROOT_DIR/.gitignore"; then
    echo "🔴 В .gitignore отсутствует обязательное исключение: $secret_rule"
    WARN=$((WARN + 1))
  fi
done

# Поиск потенциальных зашитых секретов/токенов в отслеживаемых текстовых зонах (кроме backups и .env)
if grep -rn -E "(bot[0-9]{8,}:[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16})" \
  "$ROOT_DIR/AGENTS.md" "$ROOT_DIR/docs" "$ROOT_DIR/scripts" "$ROOT_DIR/library" 2>/dev/null; then
  echo "🔴 Обнаружены подозрительные токены/ключи в открытых файлах!"
  WARN=$((WARN + 1))
else
  echo "🟢 Открытых токенов/ключей в AGENTS.md, docs/, scripts/, library/ не обнаружено."
fi

# Проверка конфликтных маркеров Git
if grep -rn -E "^(<<<<<<<|=======|>>>>>>>)" "$ROOT_DIR/AGENTS.md" "$ROOT_DIR/docs" "$ROOT_DIR/scripts" 2>/dev/null | grep -v "====="; then
  echo "🟡 Проверьте маркеры конфликта слияния Git"
fi

if [ "$WARN" -gt 0 ]; then
  echo "🔴 Аудит безопасности выявил проблем: $WARN"
  exit 1
fi

echo "🟢 Статус безопасности (Белый + Черный хакер): Чисто."
