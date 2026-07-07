# CrimeSight AI — Worklog

---

## 2025-07-11 — Intelligence Alerts & Incident Ticker

### Files Created

#### 1. `src/app/api/alerts/route.ts` — Intelligence Alerts API
- **GET** endpoint that queries 5 alert types from the database:
  1. **Critical Cases** — Cases with `case_priority = 'Critical'` (top 5, newest first)
  2. **Stale Investigations** — Cases `Under Investigation` for >90 days (top 10, filtered in JS via `parseDatetime`)
  3. **Chargesheet Overdue** — Cases with arrests in `ArrestSurrender` but no entry in `Chargesheet` (top 5)
  4. **Repeat Offender Active** — Cases linked to suspects with `is_repeat_offender = true` still under investigation (top 5)
  5. **District Spike** — Districts with >30% case increase comparing recent 30 days vs previous 30 days (top 5, using `occurrence_datetime` parsed in JS)
- Enriches each alert with `district_name` via `getDistricts()` from `@/lib/dal`
- Sorts by severity (critical → low), then by timestamp (newest first)
- Returns `{ alerts: [...] }` with each alert containing id, type, severity, title, description, district, caseNo, timestamp, metric, actionLabel, actionValue

#### 2. `src/app/api/ticker/route.ts` — Incident Ticker API
- **GET** endpoint returning the 30 most recent FIRs ordered by `CREATEDTIME desc`
- Selects: ROWID, fir_number, crime_type_rowid, district_rowid, case_priority, case_status, complaint_datetime
- Enriches with `district_name` and `crime_type_name` via DAL helpers
- Returns `{ incidents: [...] }` with flat structure (id, fir, district, crimeType, priority, status, date)

#### 3. `src/components/crimesight/alerts-panel.tsx` — Intelligence Alerts Panel
- `'use client'` component with props: `open`, `onClose`, `onNavigate`, `onOpenCase`, `alertCount`
- Fixed position popup: `top-14 right-4 lg:right-6 z-50 w-[420px] max-w-[calc(100vw-2rem)]`
- Dark glass UI: `bg-[#0c1120] border-white/[0.08] rounded-xl shadow-2xl`
- **Header**: Bell icon, "Intelligence Alerts" title, alert count subtitle, refresh & close buttons
- **Filter Tabs**: All / Critical / High / Medium — each with count badge, active tab `bg-white/[0.08]`
- **Alert List**: `max-h-[400px] overflow-y-auto` with `custom-scrollbar`. Each card shows:
  - Severity icon (ShieldAlert/AlertTriangle/Clock/FileWarning) with colored background
  - Colored outline severity badge (CRITICAL/HIGH/MEDIUM)
  - Title, description (line-clamp-2), metric
  - District with MapPin, case number in mono font
  - Action arrow (ChevronRight) on hover
- **Footer**: Severity counts with colored dots + "Last scanned: HH:MM"
- **Empty state**: ShieldAlert + "No alerts" + "All clear for now"
- **Loading state**: Loader2 spinner + "Scanning intelligence feeds..."
- Fetches on `open` change using `.then()/.catch()` pattern (no synchronous setState in useEffect)
- `AnimatePresence` + `motion.div` for open/close animation
- Click-outside close via `useRef` + `document mousedown` listener
- Escape key close

#### 4. `src/components/crimesight/incident-ticker.tsx` — Incident Ticker
- `'use client'` component, horizontal scrolling bar
- Container: `h-8 bg-white/[0.02] border-b border-white/[0.04] overflow-hidden`
- Left label: "LIVE FEED" with Radio icon and animated ping dot (emerald)
- Scrolling: `animate-[ticker_120s_linear_infinite]`, pauses on hover via `group-hover:[animation-play-state:paused]`
- Each incident: inline-flex with priority badge (Critical=red, High=amber, others=outline), FIR in mono, district, crime type, date
- Content duplicated 2x for seamless infinite scroll

### File Modified

#### 5. `src/app/globals.css` — Added ticker keyframes
```css
@keyframes ticker {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
```

### Notes
- All components use `'use client'` directive
- No `useEffect` with synchronous `setState` — all state updates are in async `.then()/.catch()` callbacks
- No `serialize()` function used (PostgreSQL, not SQLite)
- Lint passes clean with zero errors/warnings