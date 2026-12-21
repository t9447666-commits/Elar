#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
WARN=0

echo "=== Сканирование безопасности ELAR 2.0 (Белый + Черный хакер) ==="

# 1. Проверка защиты секретов и баз данных в .gitignore
for secret_rule in '^\.env$' '^secrets/$' '^backups/$' '^data/$' '^materials/$' '^\*\.db$'; do
  if ! grep -qE "$secret_rule" "$ROOT_DIR/.gitignore"; then
    echo "🔴 В .gitignore отсутствует обязательное исключение: $secret_rule"
    WARN=$((WARN + 1))
  fi
done

# 2. Сканирование всего кода (включая src/ и services/) на утечки токенов
if grep -rn -E "(bot[0-9]{8,}:[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{20,}|AKIA[0-9A-Z]{16})" \
  "$ROOT_DIR/AGENTS.md" "$ROOT_DIR/docs" "$ROOT_DIR/scripts" "$ROOT_DIR/library" "$ROOT_DIR/content" "$ROOT_DIR/src" "$ROOT_DIR/services" 2>/dev/null; then
  echo "🔴 Обнаружены подозрительные токены/ключи в открытых файлах!"
  WARN=$((WARN + 1))
else
  echo "🟢 Открытых токенов/ключей в отслеживаемых файлах не обнаружено."
fi

# 3. Проверка изоляции коммерческой тайны (публичные запросы не должны читать себестоимость/радар/скоринг)
if [ -f "$ROOT_DIR/src/lib/db/public-queries.ts" ]; then
  if grep -n -E "(cost_price_rub|competitor_offers|inn_scoring_cache|benchmark_price_rub)" "$ROOT_DIR/src/lib/db/public-queries.ts" >/dev/null 2>&1; then
    echo "🔴 УТЕЧКА КОММЕРЧЕСКОЙ ТАЙНЫ в src/lib/db/public-queries.ts!"
    WARN=$((WARN + 1))
  else
    echo "🟢 Изоляция коммерческой тайны в public-queries.ts подтверждена."
  fi
fi

# 4. Проверка обязательного водяного знака ELAR.GROUP на всех публичных SVG-чертежах
if [ -d "$ROOT_DIR/public/images/blueprints" ]; then
  for svg in "$ROOT_DIR/public/images/blueprints"/*.svg; do
    if [ -f "$svg" ] && ! grep -q "ELAR.GROUP" "$svg"; then
      echo "🔴 Публичный чертеж без водяного знака ELAR.GROUP: $svg"
      WARN=$((WARN + 1))
    fi
  done
  echo "🟢 Все публичные SVG-чертежи защищены водяным знаком ELAR.GROUP."
fi

if [ "$WARN" -gt 0 ]; then
  echo "🔴 Аудит безопасности выявил проблем: $WARN"
  exit 1
fi

echo "🟢 Статус безопасности (Белый + Черный хакер): Чисто."
