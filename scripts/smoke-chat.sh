#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
QUESTION="${1:-你最近在做什么项目？}"

echo "==> POST /api/chat  question=$QUESTION"
curl -N -sS "$BASE_URL/api/chat" \
  -H 'content-type: application/json' \
  -d "$(node -e "process.stdout.write(JSON.stringify({messages:[{role:'user',content:process.argv[1]}}]))" "$QUESTION")"
echo
