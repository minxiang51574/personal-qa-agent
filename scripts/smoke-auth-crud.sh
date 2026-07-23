#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
ADMIN_USER="${ADMIN_USERNAME:-admin}"
ADMIN_PASS="${ADMIN_PASSWORD:-admin123}"
COOKIE_JAR="$(mktemp)"
MD_FILE="$(mktemp).md"
trap 'rm -f "$COOKIE_JAR" "$MD_FILE"' EXIT

cat > "$MD_FILE" <<'EOF'
# 联系方式
邮箱：demo@example.com
电话：13800000000

# 技术栈
TypeScript、React、Next.js

# 项目经历
personal-qa-agent：独立完成 RAG 问答与管理后台。
EOF

echo "==> unauthorized upload should be 401"
code=$(curl -s -o /tmp/unauth.json -w "%{http_code}" \
  -X POST "$BASE_URL/api/admin/knowledge/upload" \
  -F "title=smoke" \
  -F "file=@${MD_FILE};type=text/markdown")
test "$code" = "401"

echo "==> login"
curl -s -c "$COOKIE_JAR" -X POST "$BASE_URL/api/auth/login" \
  -H 'content-type: application/json' \
  -d "{\"username\":\"${ADMIN_USER}\",\"password\":\"${ADMIN_PASS}\"}" | tee /tmp/login.json
grep -q "\"username\":\"${ADMIN_USER}\"" /tmp/login.json

echo "==> me"
curl -s -b "$COOKIE_JAR" "$BASE_URL/api/auth/me" | tee /tmp/me.json
grep -q '"isLoggedIn":true' /tmp/me.json

echo "==> upload markdown"
curl -s -b "$COOKIE_JAR" -X POST "$BASE_URL/api/admin/knowledge/upload" \
  -F "title=smoke-resume" \
  -F "file=@${MD_FILE};type=text/markdown" \
  | tee /tmp/upload.json
id=$(node -e "const j=require('/tmp/upload.json'); if(!j.items?.[0]?.id) process.exit(1); process.stdout.write(j.items[0].id)")
grep -q '"strategy":"headings"' /tmp/upload.json

echo "==> list"
curl -s -b "$COOKIE_JAR" "$BASE_URL/api/admin/knowledge" | tee /tmp/list.json
grep -q "$id" /tmp/list.json

echo "==> update"
curl -s -b "$COOKIE_JAR" -X PUT "$BASE_URL/api/admin/knowledge/$id" \
  -H 'content-type: application/json' \
  -d '{"title":"联系方式（已更新）"}' | tee /tmp/update.json
grep -q '已更新' /tmp/update.json

echo "==> delete"
curl -s -b "$COOKIE_JAR" -X DELETE "$BASE_URL/api/admin/knowledge/$id" | tee /tmp/delete.json
grep -q '"ok":true' /tmp/delete.json

echo "==> logout"
curl -s -b "$COOKIE_JAR" -c "$COOKIE_JAR" -X POST "$BASE_URL/api/auth/logout" >/dev/null

echo "OK: auth + upload smoke passed"
