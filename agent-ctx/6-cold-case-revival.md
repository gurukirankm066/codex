# Task 6: Cold Case Revival Engine

## Files Created
1. `/home/z/my-project/src/app/api/cold-cases/match/route.ts` - API endpoint
2. `/home/z/my-project/src/components/crimesight/cold-case-tab.tsx` - UI component

## Files Modified
1. `/home/z/my-project/src/app/page.tsx` - Added Cold Cases tab (Snowflake icon, `coldcases` key)
2. `/home/z/my-project/src/components/crimesight/officer-intel-tab.tsx` - Fixed pre-existing `Handcuffs` icon (doesn't exist in lucide-react) → replaced with `Link2`

## API Details
- GET `/api/cold-cases/match` with query params: `district`, `crimeType`, `minScore`, `limit`
- Finds cold cases (Open/Under Investigation, >6 months old)
- Matches against recent active cases (last 3 months)
- Scoring: crime_type (+2), district (+3), place substring (+4), shared suspect (+5), shared vehicle (+5), property type (+2) = max 21
- Returns summary + sorted match pairs with reasons and recommendations

## Test Results
- API returns 200 with valid JSON: 174 cold cases found, 20 matches, avg score 28%
- Page loads with 200 status
- Lint passes clean
- Pre-existing bug fixed: `Handcuffs` icon → `Link2`
