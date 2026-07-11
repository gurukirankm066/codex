# Task ID: 4 — Cases Tab Cross-Tab Navigation

## Status: COMPLETE

## Changes Made

### File: `/home/z/my-project/src/components/crimesight/cases-tab.tsx`

**Imports Added:**
- `useEffect` from React
- `Network`, `X`, `Users` from lucide-react
- `DEMO_NARRATIVE_ARCS`, `getCaseNarrativeArc`, `getArcCases`, `getCaseSuspects` from `@/lib/demo-data`

**Constants Added:**
- `ARC_BADGE_STYLES` — per-arc color mapping (violet/amber/red)
- `ARREST_STYLES` — arrest status color mapping (green/red/amber)

**Store Selectors Added:**
- `activeNarrativeArc`, `setActiveNarrativeArc`, `clearArcSelection`, `navigateToArcNetwork`, `navigateToSuspect`

**5 Features Implemented:**

1. **Arc Filter Banner** (lines 251-272): Dismissible banner between filters and table. Shows arc name + linked FIR count with status-colored dot. "Clear Filter ×" button calls `clearArcSelection()`.

2. **Arc Auto-Filter** (line 82): `filtered` useMemo now uses `getArcCases(activeNarrativeArc)` as base when arc is active. Existing search/district/status/priority filters apply within the arc-filtered set.

3. **Operation Column** (lines 285, 338-350): Conditionally shown "Operation" table column. Each cell shows a colored Badge with arc name for narrative cases, "—" otherwise. Column hidden when no arc cases on current page.

4. **Operation Dropdown** (lines 219-247): New Popover filter in filter bar. Options: "All Operations" (default), plus all 3 narrative arcs. Selection calls `setActiveNarrativeArc(arc.id)`.

5. **Enhanced Expanded Row** (lines 422-472):
   - **Linked Suspects**: Shows suspect names (clickable → `navigateToSuspect`), arrest status badges, "Repeat Offender" badges
   - **View in Network**: Outline button with Network icon, calls `navigateToArcNetwork(arc.id)` for arc cases

**Lint Result:** Zero new errors. Pre-existing errors in network-tab.tsx and prisma generated files unchanged.