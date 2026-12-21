#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
ERRORS=0

echo "=== Проверка целостности проекта ELAR (elar.group) ==="

for req in ".project-identity" ".gitignore" ".env.example" "AGENTS.md" "GEMINI.md" "docs/spec.md" "docs/plan.md" "docs/test-plan.md" "library/history/CHANGELOG.md"; do
  if [ ! -f "$ROOT_DIR/$req" ]; then
    echo "❌ Отсутствует обязательный файл: $req"
    ERRORS=$((ERRORS + 1))
  fi
done

if ! grep -q '^PROJECT_CODE=ELAR$' "$ROOT_DIR/.project-identity" 2>/dev/null; then
  echo "❌ Нарушен Паспорт проекта (.project-identity)"
  ERRORS=$((ERRORS + 1))
fi

ROLE_COUNT=$(find "$ROOT_DIR/docs/roles" -maxdepth 1 -name '*.md' | wc -l | tr -d ' ')
if [ "$ROLE_COUNT" -lt 25 ]; then
  echo "❌ Неполный каталог ролей: найдено $ROLE_COUNT (ожидается 25)"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ Каталог ролей в порядке: $ROLE_COUNT файлов"
fi

# Проверка отсутствия смешения с SR.company / SCREPA в docs/ (кроме .project-identity и регламентов, где запреты упоминаются явно)
if grep -rn -i -E "nomura|нестинг|лазерная резка 6 квт|next\.js 16\.4" "$ROOT_DIR/docs/" "$ROOT_DIR/AGENTS.md" >/dev/null 2>&1; then
  echo "❌ Обнаружены остатки чужого проекта (SR.company / Next.js) в документации!"
  ERRORS=$((ERRORS + 1))
else
  echo "✅ Чистота документации от чужих проектов подтверждена"
fi

if [ "$ERRORS" -gt 0 ]; then
  echo "🔴 Проверка завершена с ошибками: $ERRORS"
  exit 1
fi

echo "🟢 Проверка check.sh пройдена успешно."
