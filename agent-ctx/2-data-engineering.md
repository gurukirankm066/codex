# Task 2 — Data Engineering Work Record

**Agent**: Palantir Technologies — Data Engineering
**File**: `/home/z/my-project/src/lib/demo-data.ts`

## Summary

Created the comprehensive demo data module for CrimeSight AI v2. The file provides realistic Karnataka State Police crime data used as fallback when the Supabase database is unreachable.

## What was produced

| Export | Count | Key Details |
|--------|-------|-------------|
| `DEMO_DISTRICTS` | 31 | All Karnataka districts including Vijayanagara (was missing from prior version) |
| `DEMO_CRIME_TYPES` | 21 | Theft → Others, with IPC-style codes |
| `DEMO_CASES` | 150 | Weighted: BLR-U ~25%, Mysuru ~8%, FIR format `FIR/2025/KSP/NNNN` |
| `DEMO_OFFICERS` | 25 | PSI through SP ranks, realistic designations and unit names |
| `DEMO_SUSPECTS` | 60 | 45M/15F, Karnataka names, 15% repeat offender rate |
| `DEMO_ARRESTS` | 40 | Linked to cases & suspects |
| `DEMO_CHARGESHEETS` | 30 | Only against Closed/CS-Filed cases, 10 courts, 8 judges |
| `getDemoDistrictName()` | — | ROWID → name resolver |
| `getDemoCrimeTypeName()` | — | ROWID → name resolver |

## Key design decisions

1. **Seeded PRNG (seed=42)**: Park-Miller LCG ensures identical data on every module load — critical for reproducible demos
2. **Typed interfaces**: All 7 data types exported as TypeScript interfaces for consumer type safety
3. **Lazy-cached maps**: `getDistrictMap()` / `getCrimeTypeMap()` built once, amortized O(1) lookups
4. **Bug fix**: Complaint datetime now always ≥ occurrence datetime (was inverted in prior version due to `Math.min` vs `Math.max` error)
5. **30 AI summaries**: Covering CCTV/ANPR, geospatial clustering, cyber forensics, interstate coordination, predictive modeling, forensic evidence, community tension monitoring
6. **Realistic places**: 20 Bengaluru localities, 10 Mysuru localities, 15 generic for rest of Karnataka

## Verification

- `bun run lint` — passes clean, zero errors