#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REMOTE="${ELAR_SSH_HOST:-odmin@192.167.23.26}"
PORT="${ELAR_SSH_PORT:-22}"

echo "=== Деплой ELAR 2.0 на $REMOTE ==="

# 1. Локальная проверка целостности
bash "$ROOT_DIR/scripts/check.sh"

# 2. Проверка SSH-доступа без пароля
if ! ssh -o BatchMode=yes -o ConnectTimeout=5 -p "$PORT" "$REMOTE" "echo 'SSH OK'" >/dev/null 2>&1; then
  echo "❌ Нет доступа по SSH-ключу к $REMOTE."
  echo "Выполните один раз в терминале:"
  echo "  ssh-copy-id -i ~/.ssh/id_ed25519.pub -p $PORT $REMOTE"
  exit 1
fi

# 3. Удалённый деплой
ssh -p "$PORT" "$REMOTE" bash -s <<'EOF'
set -euo pipefail

# Поиск директории проекта
APP_DIR=""
for candidate in "$HOME/ELAR" "$HOME/elar" "/var/www/elar" "/opt/elar"; do
  if [ -f "$candidate/package.json" ]; then
    APP_DIR="$candidate"
    break
  fi
done

if [ -z "$APP_DIR" ]; then
  echo "❌ Директория проекта ELAR не найдена на сервере"
  exit 1
fi

echo "📂 Директория: $APP_DIR"
cd "$APP_DIR"

echo "⬇️ git pull..."
git pull origin main

echo "📦 npm install..."
npm install --no-audit --no-fund

echo "🏗️ npm run build..."
npm run build

if command -v pm2 >/dev/null 2>&1; then
  echo "🔄 pm2 restart..."
  pm2 restart elar-web elar-telegram-bot || pm2 restart all
  pm2 status
else
  echo "⚠️ pm2 не найден, перезапустите процесс вручную"
fi

echo "✅ Деплой завершён успешно!"
EOF
