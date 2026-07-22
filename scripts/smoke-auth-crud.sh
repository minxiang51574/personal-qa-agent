#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
COOKIE_JAR="$(mktemp)"
trap 'rm -f "$COOKIE_JAR"' EXIT

echo "==> unauthorized create should be 401"
code=$(curl -s -o /tmp/unauth.json -w "%{http_code}" \
  -X POST "$BASE_URL/api/admin/knowledge" \
  -H 'content-type: application/json' \
  -d '{"title":"x","type":"about","body":"y"}')
test "$code" = "401"

echo "==> login"
curl -s -c "$COOKIE_JAR" -X POST "$BASE_URL/api/auth/login" \
  -H 'content-type: application/json' \
  -d '{"username":"admin","password":"admin123"}' | tee /tmp/login.json
grep -q '"username":"admin"' /tmp/login.json

echo "==> me"
curl -s -b "$COOKIE_JAR" "$BASE_URL/api/auth/me" | tee /tmp/me.json
grep -q '"isLoggedIn":true' /tmp/me.json

echo "==> create knowledge"
curl -s -b "$COOKIE_JAR" -X POST "$BASE_URL/api/admin/knowledge" \
  -H 'content-type: application/json' \
  -d '{"title":"关于我","type":"about","body":"前端转全栈，正在做个人问答 Agent。","tags":["intro"],"isPublic":true}' \
  | tee /tmp/create.json
id=$(node -e "const j=require('/tmp/create.json'); if(!j.item?.id) process.exit(1); process.stdout.write(j.item.id)")

echo "==> list"
curl -s -b "$COOKIE_JAR" "$BASE_URL/api/admin/knowledge" | tee /tmp/list.json
grep -q "$id" /tmp/list.json

echo "==> update"
curl -s -b "$COOKIE_JAR" -X PUT "$BASE_URL/api/admin/knowledge/$id" \
  -H 'content-type: application/json' \
  -d '{"title":"关于我（已更新）"}' | tee /tmp/update.json
grep -q '已更新' /tmp/update.json

echo "==> delete"
curl -s -b "$COOKIE_JAR" -X DELETE "$BASE_URL/api/admin/knowledge/$id" | tee /tmp/delete.json
grep -q '"ok":true' /tmp/delete.json

echo "==> logout"
curl -s -b "$COOKIE_JAR" -c "$COOKIE_JAR" -X POST "$BASE_URL/api/auth/logout" >/dev/null

echo "OK: auth + CRUD smoke passed"
