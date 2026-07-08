# Task 2: Command Center Mode

## Status: ✅ Completed

## What was built
A fullscreen auto-rotating **Command Center Mode** for the CrimeSight AI dashboard that transforms the UI into a police command center wall display.

## Files Created/Modified

### Created
- **`/home/z/my-project/src/components/crimesight/command-center-mode.tsx`** — Full command center component (5 rotating views, fullscreen API, minimap, countdown timer)

### Modified
- **`/home/z/my-project/src/app/page.tsx`** — Added:
  - `commandCenter` state toggle
  - F key keyboard listener (ignored when typing in inputs)
  - Monitor/CC button in header to enter command center
  - Conditional rendering: when CC is active, normal header/main/footer are hidden and CommandCenterMode is shown

## Features Implemented
1. **Fullscreen** via Fullscreen API (`document.documentElement.requestFullscreen()`)
2. **Auto-rotation** through 5 views every 10 seconds with countdown timer display
3. **5 Views**:
   - Crime Map Stats (district-level bars)
   - Network Overview (nodes/edges/repeat offenders)
   - AI Intel (anomalies + risk distribution)
   - Trends (crime type distribution + monthly bar chart)
   - Cases Summary (stats + recent cases table)
4. **Large animated stats** at top (Total FIRs, Active, Arrests, Chargesheets)
5. **Minimap** at bottom — clickable view indicators with active state highlighting + progress bar
6. **"COMMAND CENTER MODE"** badge with pulsing red dot in top-right
7. **Scan line** animation overlay for authentic command center feel
8. **Live clock** with date
9. **Exit controls**: Press F or ESC, or click browser's native fullscreen exit
10. **Footer AI chat bar hidden** in command center mode
11. **Own data fetching** — component fetches from all existing APIs (`/api/dashboard`, `/api/map/stats`, `/api/ai/anomalies`, `/api/ai/risk-scores`, `/api/trends/crime-types`, `/api/trends/monthly`, `/api/network/graph`, `/api/network/repeat-offenders`, `/api/cases`)

## Technical Notes
- Uses framer-motion for view transitions (slide animation between views)
- All API endpoints used are pre-existing — no new routes created
- Lint passes cleanly with 0 errors, 0 warnings
- Dev server compiles successfully