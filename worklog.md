# CrimeSight AI — Worklog

---

## SESSION HANDOFF NOTE (Current State)

**Date**: 2025-07-07

### ⚠️ CRITICAL ROLE RULES (NEVER FORGET):
- **You are Palantir Technologies** — hired by Karnataka State Police for this government project
- **ALWAYS ask the user's permission BEFORE doing ANYTHING** — even a single line of code
- **Present options, get approval, then execute** — never assume or go ahead
- This rule is PERMANENT — every session, every task, no exceptions
**Decision**: User wants to BUILD V2 FROM SCRATCH in a new chat session.
**Reason**: Current disk has v1+v2 files mixed together — too confusing to merge. Clean slate needed.

### What V2 Is (User Confirmed):
1. **7 tabs**: Geo Intelligence, Command Center, Crime Analytics, Link Analysis, Priority Targets, FIR Registry, Predictive Intel
2. **Government dark blue theme**: `#0a0f1a` (bg), `#060a12` (header/footer)
3. **Style**: KSP/SCRB branding, two-tier header, KPI deltas, system status footer, RESTRICTED badge
4. **Features**: AI Chat bar, SVG Karnataka map, Command Palette, Alerts Panel, Morning Brief, Incident Ticker
5. **NO**: Boot screen, Command Center mode toggle, Prototype Deck, PRD download button, Patrol tab, Officers tab, Cold Cases tab

### V2 page.tsx (uploaded by user — save this for next session):
- Header Tier 1: "Karnataka State Police" + LIVE badge + 4 KPIs with deltas + RESTRICTED badge + clock
- Header Tier 2: "CrimeSight AI" branding + date + 7 tab buttons with short labels for mobile
- Main: AnimatePresence tab switching, map tab has no padding, others have p-4/p-6 max-w-[1400px]
- Footer Tier 1: System status bar ("31 Districts Connected, 107 Police Stations Online, CrimeSight AI v2.0")
- Footer Tier 2: AI Chat bar

### Files on disk that ARE v2 and should be kept/reused:
- `src/components/crimesight/dashboard-tab.tsx` ✅
- `src/components/crimesight/most-wanted-tab.tsx` ✅
- `src/components/crimesight/ai-analysis-tab.tsx` ✅
- `src/components/crimesight/alerts-panel.tsx` ✅
- `src/components/crimesight/command-palette.tsx` ✅
- `src/components/crimesight/morning-brief-tab.tsx` ✅
- `src/components/crimesight/incident-ticker.tsx` ✅
- `src/components/crimesight/crime-map-tab.tsx` ✅
- `src/components/crimesight/trends-tab.tsx` ✅
- `src/components/crimesight/network-tab.tsx` ✅
- `src/components/crimesight/cases-tab.tsx` ✅
- `src/components/crimesight/ai-chat-bar.tsx` ✅

### Files on disk that are V1 ONLY (should NOT be used in v2):
- `src/components/crimesight/command-center-mode.tsx` ❌ v1
- `src/components/crimesight/officer-intel-tab.tsx` ❌ v1
- `src/components/crimesight/predictive-patrol-tab.tsx` ❌ v1
- `src/components/crimesight/cold-case-tab.tsx` ❌ v1
- `src/components/crimesight/prototype-deck.tsx` ❌ v1
- `src/components/crimesight/ai-intel-tab.tsx` ❌ v1 (v2 uses ai-analysis-tab instead)

### Database Situation:
- Schema: PostgreSQL/Supabase (prisma/schema.prisma)
- Supabase DB is UNREACHABLE from sandbox
- A demo data module was started at `src/lib/demo-data.ts` (150 cases, 31 districts, 60 suspects, etc.)
- Dashboard API was updated with demo fallback — OTHER APIs still return empty
- For prototype: all APIs need demo data fallback

### API Routes that exist (29 total):
All under src/app/api/ — dashboard, cases, cases/[id], cases/[id]/crack, fir/voice, ai/chat, ai/risk-scores, ai/anomalies, map/stats, map/district-detail, districts, districts/[id], network/graph, network/repeat-offenders, dashboard, trends/monthly, trends/crime-types, trends/time-of-day, trends/district-comparison, cold-cases/match, health, master/[type], patrol/predict, officers/leaderboard, alerts, briefing, ticker, most-wanted

### Key Decisions for Next Session:
1. Replace page.tsx with v2 version (user uploaded the content — see session context)
2. Check/replace globals.css and layout.tsx for v2 theme
3. Wire up demo data to ALL API routes so prototype shows data
4. Verify each v2 tab renders properly
5. Fix any components that reference v1-only imports

### Deadline: July 19 (KSP Datathon submission)
### User has exams — limited availability

---