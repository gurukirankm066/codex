#!/bin/sh
cd /home/z/my-project
while true; do
  # Wait for port to be free before starting
  while ss -tlnp 2>/dev/null | rg -q ":3000 "; do
    sleep 1
  done
  npx next dev -p 3000 2>&1
  sleep 2
done