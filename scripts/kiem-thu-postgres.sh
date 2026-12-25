#!/usr/bin/env bash
# Dựng một PostgreSQL tạm trong thư mục tạm, chạy kiểm thử trên đó, rồi dọn.
# Cần có sẵn PostgreSQL trên máy (thư mục bin trong PG_BIN).
set -euo pipefail
cd "$(dirname "$0")/.."
PG_BIN="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | tail -1)}"
D="$(mktemp -d)"; chmod 777 "$D"
run() { if [ "$(id -u)" = 0 ]; then su postgres -s /bin/bash -c "$*"; else bash -c "$*"; fi; }
trap 'run "$PG_BIN/pg_ctl -D $D/data -m immediate stop" >/dev/null 2>&1 || true; rm -rf "$D"' EXIT
run "$PG_BIN/initdb -D $D/data -U postgres -A trust --locale=C.UTF-8 -E UTF8" >/dev/null
run "$PG_BIN/pg_ctl -D $D/data -w -l $D/log -o '-p 54329 -k $D -c listen_addresses=127.0.0.1 -c fsync=off' start" >/dev/null
TEST_DATABASE_URL="postgres://postgres@127.0.0.1:54329/postgres" npx vitest run nghiep-vu van-hanh tai-khoan tiep-thi mua-sam "$@"
