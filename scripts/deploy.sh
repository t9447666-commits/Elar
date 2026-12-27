#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
REMOTE="${ELAR_SSH_HOST:-odmin@192.167.23.26}"
PORT="${ELAR_SSH_PORT:-22}"

echo "=== Бесшовный деплой ELAR 2.0 на $REMOTE ==="

# 1. Локальная проверка целостности
bash "$ROOT_DIR/scripts/check.sh"

# 2. Проверка SSH-доступа без пароля
if ! ssh -o BatchMode=yes -o ConnectTimeout=5 -p "$PORT" "$REMOTE" "echo 'SSH OK'" >/dev/null 2>&1; then
  echo "❌ Нет доступа по SSH-ключу к $REMOTE."
  exit 1
fi

# 3. Удалённый атомарный деплой (Zero-Downtime + Shadow Staging + Auto-Rollback)
ssh -o BatchMode=yes -p "$PORT" "$REMOTE" bash -s <<'EOF'
set -euo pipefail

APP_DIR=""
for candidate in "/var/www/elar" "$HOME/ELAR" "$HOME/elar" "/opt/elar"; do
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

PREV_COMMIT="$(git rev-parse HEAD)"

# Теневой слепок рабочего билда до любых изменений
if [ -d ".next" ]; then
  echo "🛡️ Создание теневой копии рабочего билда (.next_safe_backup)..."
  rm -rf .next_safe_backup
  cp -a .next .next_safe_backup
fi

rollback() {
  echo "🚨 [АВТО-ОТКАТ] Сбой деплоя! Восстанавливаю $PREV_COMMIT и прежний билд..."
  git reset --hard "$PREV_COMMIT" || true
  if [ -d ".next_safe_backup" ]; then
    rm -rf .next
    mv .next_safe_backup .next
  fi
  if command -v pm2 >/dev/null 2>&1; then
    pm2 reload elar-web --update-env 2>/dev/null || pm2 restart elar-web 2>/dev/null || true
  fi
  exit 1
}

trap rollback ERR

echo "⬇️ Синхронизация кода с origin/main..."
GIT_TERMINAL_PROMPT=0 git fetch origin main
git reset --hard origin/main

echo "📦 Установка зависимостей..."
npm ci --no-audit --no-fund 2>/dev/null || npm install --no-audit --no-fund

echo "🏗️ Сборка новой версии (текущий сайт продолжает работу)..."
npm run build

if command -v pm2 >/dev/null 2>&1; then
  echo "🔄 Бесшовная перезагрузка PM2 (cluster reload)..."
  IS_CLUSTER="$(pm2 jlist 2>/dev/null | node -e "const d=JSON.parse(require('fs').readFileSync(0,'utf8')); const p=d.find(x=>x.name==='elar-web'); console.log(p&&p.pm2_env&&p.pm2_env.exec_mode==='cluster_mode'?'1':'0')" 2>/dev/null || echo '0')"
  if [ "$IS_CLUSTER" = "1" ]; then
    pm2 reload elar-web --update-env
  else
    pm2 delete elar-web >/dev/null 2>&1 || true
    pm2 start deploy/ecosystem.config.cjs --only elar-web
  fi
  pm2 restart elar-telegram-bot --update-env 2>/dev/null || true
  pm2 save >/dev/null 2>&1 || true
else
  echo "❌ pm2 не найден на сервере"
  rollback
fi

echo "🩺 Health Check (http://127.0.0.1:3000/, до 15 сек)..."
READY=0
for i in $(seq 1 15); do
  CODE="$(curl -s -o /dev/null -w '%{http_code}' --max-time 3 http://127.0.0.1:3000/ || echo '000')"
  if [ "$CODE" = "200" ] || [ "$CODE" = "307" ] || [ "$CODE" = "308" ]; then
    READY=1
    echo "✓ Health Check пройден (HTTP $CODE на попытке $i)."
    break
  fi
  sleep 1
done

if [ "$READY" -ne 1 ]; then
  echo "❌ Health Check не пройден за 15 секунд."
  rollback
fi

trap - ERR
rm -rf .next_safe_backup
pm2 status
echo "✅ Бесшовный деплой ELAR завершён успешно (коммит $(git rev-parse --short HEAD))."
EOF
