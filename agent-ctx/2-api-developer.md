---
Task ID: 2
Agent: API Developer
Task: Create /api/map/district-detail route returning case locations, police stations, and location clusters for a specific district

Work Log:
- Read worklog.md and dal.ts to understand existing patterns and helpers
- Queried sample data to understand place_of_occurrence format (e.g. "H.No. 40, Sehgal Street, Amritsar 656299")
- Queried Unit and District schema to confirm field names and data shapes
- Created /src/app/api/map/district-detail/route.ts with GET handler
- Implements clearLookups() → getDistricts() → find by name → parallel fetch cases + units
- enrichCases() adds crime_type_name to each case
- extractArea() utility: takes last comma-segment, strips trailing pincode (5-8 digits) to get area name
- Location clusters: groups cases by extracted area, computes average lat/lng per cluster, sorted by count desc
- Error handling: 400 for missing param, 404 for unknown district, 500 with message on failure
- Lint: 0 errors
- Tested successfully: Bengaluru Urban returns 20 cases, 19 clusters, 2 police stations

Stage Summary:
- GET /api/map/district-detail?district=Bengaluru+Urban returns full district detail payload
- Response includes: district name, totalCases, cases array, policeStations array, locationClusters array
- Location clustering extracts city/area from place_of_occurrence by removing trailing pincode
- All edge cases handled (missing param, unknown district, server errors)