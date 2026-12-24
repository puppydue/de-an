#!/usr/bin/env bash
# Kiểm thử bản thật bằng trình duyệt, trong thư mục tạm. Cần đã "npm run build" và có Playwright.
set -euo pipefail
cd "$(dirname "$0")/../.."
W=; export THU_MUC_DU_LIEU="$(mktemp -d)/cho-luong-thu" PORT="${PORT:-3200}"; mkdir -p "$THU_MUC_DU_LIEU"
export WEB="http://localhost:$PORT" DIA_CHI_WEB="http://localhost:$PORT" NHAT_KY_WEB="$THU_MUC_DU_LIEU/web.log" DATA_MODE=that DATABASE_URL= ANTHROPIC_API_KEY= NEXT_MANUAL_SIG_HANDLE=true
mo() { node node_modules/next/dist/bin/next start -p "$PORT" >>"$NHAT_KY_WEB" 2>&1 & W=$!; for _ in $(seq 60); do curl -sf "$WEB/api/suc-khoe" >/dev/null && return; kill -0 "$W" 2>/dev/null || break; sleep 0.3; done; cat "$NHAT_KY_WEB"; exit 1; }
tat() { kill "$W" 2>/dev/null || true; wait "$W" 2>/dev/null || true; }
het() { tat; grep -v '^    at ' "$NHAT_KY_WEB" | tail -25; }
trap het EXIT
mo; node tests/trinh-duyet/that.cjs 1; tat
npx tsx --conditions=react-server tests/trinh-duyet/toi-ngay-hai.ts
mo; node tests/trinh-duyet/that.cjs 2; tat
npx tsx scripts/khoi-phuc.ts "$THU_MUC_DU_LIEU/tai-ve.json.gz"
