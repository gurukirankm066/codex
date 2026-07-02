#!/bin/bash
cd /home/z/my-project
DATABASE_URL="file:/home/z/my-project/db/custom.db" NEXT_PRIVATE_DISABLE_DEVTOOLS=1 bun run dev > /home/z/my-project/dev.log 2>&1 &
DPID=$!

# Wait for server to be ready
for i in $(seq 1 30); do
  sleep 1
  CODE=$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 2 http://localhost:3000 2>/dev/null)
  if [ "$CODE" = "200" ]; then
    echo "Server ready after ${i}s"
    sleep 2
    
    # Take screenshot of homepage
    agent-browser open http://localhost:3000
    sleep 3
    agent-browser screenshot /home/z/my-project/upload/s1_home.png --full
    
    # Click on Cases tab
    agent-browser snapshot -i > /tmp/snap1.txt 2>&1
    CASES_REF=$(grep -i "cases" /tmp/snap1.txt | head -1 | grep -o '\[ref=[^]]*\]' | head -1 | grep -o 'e[0-9]*')
    if [ -n "$CASES_REF" ]; then
      agent-browser click "@$CASES_REF"
      sleep 3
      agent-browser screenshot /home/z/my-project/upload/s2_cases.png --full
    fi
    
    # Click on Trends tab
    agent-browser snapshot -i > /tmp/snap2.txt 2>&1
    TRENDS_REF=$(grep -i "trends" /tmp/snap2.txt | head -1 | grep -o '\[ref=[^]]*\]' | head -1 | grep -o 'e[0-9]*')
    if [ -n "$TRENDS_REF" ]; then
      agent-browser click "@$TRENDS_REF"
      sleep 3
      agent-browser screenshot /home/z/my-project/upload/s3_trends.png --full
    fi

    # Click on AI Analysis tab
    agent-browser snapshot -i > /tmp/snap3.txt 2>&1
    AI_REF=$(grep -i "ai analysis" /tmp/snap3.txt | head -1 | grep -o '\[ref=[^]]*\]' | head -1 | grep -o 'e[0-9]*')
    if [ -n "$AI_REF" ]; then
      agent-browser click "@$AI_REF"
      sleep 3
      agent-browser screenshot /home/z/my-project/upload/s4_ai.png --full
    fi

    # Click on Network tab
    agent-browser snapshot -i > /tmp/snap4.txt 2>&1
    NET_REF=$(grep -i "network" /tmp/snap4.txt | head -1 | grep -o '\[ref=[^]]*\]' | head -1 | grep -o 'e[0-9]*')
    if [ -n "$NET_REF" ]; then
      agent-browser click "@$NET_REF"
      sleep 3
      agent-browser screenshot /home/z/my-project/upload/s5_network.png --full
    fi
    
    echo "All screenshots captured!"
    break
  fi
done

kill $DPID 2>/dev/null
