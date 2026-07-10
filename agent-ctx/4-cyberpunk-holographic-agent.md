# Task ID: 4 — Cyberpunk Holographic Style Transform

## Agent: Cyberpunk Holographic Agent

## Task: Transform dashboard-tab.tsx into CYBERPUNK HOLOGRAPHIC style (visual styling only)

## Work Log:
- Read full 944-line dashboard-tab.tsx file
- Verified all required CSS classes exist in globals.css (holo-card, holo-card-inner, stat-value-glow-*, neon-text-*, neon-box-cyan, alert-row-critical, alert-row-high, radar-sweep keyframes)
- Applied all 9 visual changes:

### 1. KPI Cards → Holographic Cards
- Replaced `glass-card` wrapper with `holo-card` > `holo-card-inner` pattern
- Moved `border-l-2 ${kpi.accentColor}` and `group cursor-default` to holo-card-inner

### 2. Stat Values → Glowing Numbers
- Changed `text-[28px]` to `text-[32px]`
- Added computed `glowClass` per KPI label:
  - Total FIRs → `stat-value-glow-cyan`
  - Active Investigations → `stat-value-glow-amber`
  - Arrests Made → `stat-value-glow-emerald`
  - Chargesheets Filed → `stat-value-glow-violet`

### 3. THREATCON Gauge Enhancement
- Updated SVG viewBox from 200x200 to 220x220, center from 100,100 to 110,110, radius from 80 to 90
- Updated `gaugeArcPath` useMemo: `describeArc(110, 110, 90, ...)`
- Updated zone background arcs to use 110,110,90
- Added `<defs>` with `<filter id="glow">` (feGaussianBlur + feMerge)
- Added outer ring circle at r=92 with very low opacity
- Added rotating radar sweep line from center to y=25 with `radar-sweep 4s linear infinite`
- Added 11 tick marks (every 10% of 270°) using polarToCartesian at r=85 to r=95
- Score text: fontSize="48" with `filter="url(#glow)"`
- Repositioned text elements: score y=100, label y=130, THREATCON y=150

### 4. ORACLE Intelligence Brief Enhancement
- Changed `border-cyan-500/40` to `border-cyan-400/60`
- Added `neon-box-cyan` class to card
- Added `neon-text-cyan` to Brain icon
- Changed text size from `text-[12px]` to `text-[13px]`

### 5. Alert Rows — Critical/High Glow
- Added conditional classes: `alert-row-critical` for Critical, `alert-row-high` for High
- Added Critical priority dot glow: `style={{ boxShadow: '0 0 6px rgba(239,68,68,0.6)' }}`

### 6. Case Pipeline — Enhanced with Glow
- Added `boxShadow: \`0 0 8px ${stage.color}15\`` to pipeline motion.div style

### 7. District Bars — Gradient with Glow
- Changed gradient from `${color}cc`/`${color}60` to `${color}`/`${color}80`
- Added `boxShadow: \`0 0 10px ${DISTRICT_BAR_COLORS[idx]}40\``

### 8. Severity Donut — Add Glow Ring
- Added `relative` to donut container
- Added absolute glow div: `boxShadow: '0 0 20px rgba(239,68,68,0.1), 0 0 20px rgba(245,158,11,0.1)'`

### 9. Section Headers — Neon Glow Icons
- Shield (Command Center): `text-emerald-400 neon-text-emerald`
- AlertTriangle (Case Severity): `text-red-400 neon-text-red`
- Activity (Case Pipeline): `text-emerald-400 neon-text-emerald`
- MapPin (District Overview): `text-emerald-400 neon-text-emerald`

## Verification:
- ESLint: zero new errors/warnings in dashboard-tab.tsx
- All existing pre-existing errors are from prisma generated code only
- ALL state, effects, logic, types, constants, API calls, navigation functions preserved identically