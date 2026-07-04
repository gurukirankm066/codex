#!/bin/bash
cd /home/z/my-project
export DATABASE_URL="postgresql://postgres.qfdiajswvoodbwpmjscu:Guru%40636070@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres"
while true; do
  echo "=== Starting Next.js dev server ==="
  npx next dev -p 3000 2>&1
  echo "=== Server exited, restarting in 2s ==="
  sleep 2
done
