#!/usr/bin/env bash
# Kiểm thử mời mua và email trên bản thật bằng trình duyệt, với một máy chủ thư chạy ngay trên máy này. Không gửi gì ra ngoài.
set -euo pipefail
cd "$(dirname "$0")/../.."
export THU_MUC_DU_LIEU="$(mktemp -d)/cho-luong-thu" PORT="${PORT:-3210}"; mkdir -p "$THU_MUC_DU_LIEU"
export WEB="http://localhost:$PORT" DIA_CHI_WEB="http://localhost:$PORT" NHAT_KY_WEB="$THU_MUC_DU_LIEU/web.log" DATA_MODE=that DATABASE_URL= ANTHROPIC_API_KEY= KHOA_TU_DONG=khoa-chi-dung-khi-kiem-thu-0001 TAT_MANG=1
node node_modules/next/dist/bin/next start -p "$PORT" >"$NHAT_KY_WEB" 2>&1 & W=$!
trap 'kill $W 2>/dev/null || true; grep -v "^    at " "$NHAT_KY_WEB" | tail -15' EXIT
for _ in $(seq 60); do curl -sf "$WEB/api/suc-khoe" >/dev/null && break; sleep 0.3; done
node tests/trinh-duyet/tiep-thi.cjs
