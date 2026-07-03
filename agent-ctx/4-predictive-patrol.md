# Task 4: Predictive Patrol — Time-slider showing predicted crime hotspots

## Files Created
1. **`/home/z/my-project/src/app/api/patrol/predict/route.ts`** — GET API endpoint
2. **`/home/z/my-project/src/components/crimesight/predictive-patrol-tab.tsx`** — UI component

## Files Modified
3. **`/home/z/my-project/src/app/page.tsx`** — Added Patrol tab to navigation

## API Route (`/api/patrol/predict`)
- Queries all `CaseMaster` records with `district_rowid` and `occurrence_datetime`
- Uses `extractHour()` from dal.ts to parse hour from datetime strings
- Builds 24-element hourly count arrays per district
- Computes global peak hours (top 3 highest-crime hours)
- Calculates risk thresholds based on max single-hour count:
  - Critical: ≥80% of max
  - High: ≥55% of max
  - Medium: ≥25% of max
  - Low: below 25%
- Returns: `{ districts, peakHours, globalHourly, maxHourlyCount }`

## UI Component (PredictivePatrolTab)
- **Dark theme**: `bg-[#030712]` base, emerald-500 accent, slate colors (matches existing CrimeSight theme)
- **Time Slider**: shadcn/ui Slider (0-23), defaults to current hour, large "HH:00 HOURS" display
- **Peak hour badges**: Red badges showing global peak crime hours
- **Top 3 Hotspot Cards**: Sorted by predicted crime count at selected hour, showing risk level badges and counts
- **24-hour Mini Bar Chart**: Visualizes hourly distribution for the #1 hotspot district, interactive (click to select hour)
- **District Heatmap List**: All districts as horizontal bars sorted by count, color-coded (green→yellow→amber→red), with risk badges for top 10
- **Deployment Recommendation**: Auto-generated text like "Deploy 4 units to Bengaluru Urban, 3 to Kodagu, 2 to Mysuru"
- **Animations**: framer-motion for container stagger, bar width animation, layout animations on sort
- **Loading state**: Skeleton loader matching the layout

## Integration
- Added `{ value: 'patrol', label: 'Patrol', icon: Radio }` to tabs array
- Added `patrol: PredictivePatrolTab` to tabComponents record
- Imported `PredictivePatrolTab` component
- `Radio` icon was already imported in page.tsx

## Lint Status
- No new lint errors introduced
- Pre-existing errors in `officer-intel-tab.tsx` and `use-speech-recognition.ts` (not modified)