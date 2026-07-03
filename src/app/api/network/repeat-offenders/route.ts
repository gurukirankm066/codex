import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const suspects = await db.suspect.findMany({
      select: {
        ROWID: true, suspect_name: true, case_rowid: true,
        gender: true, age: true, occupation: true, arrest_status: true,
        address: true, is_repeat_offender: true
      }
    })

    const cases = await db.caseMaster.findMany({
      select: {
        ROWID: true, fir_number: true, crime_type_rowid: true,
        district_rowid: true, case_status: true, case_priority: true,
        place_of_occurrence: true
      }
    })

    const [crimeTypes, districts] = await Promise.all([
      db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } }),
      db.district.findMany({ select: { ROWID: true, district_name: true } }),
    ])
    const ctMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))
    const dMap = Object.fromEntries(districts.map(d => [d.ROWID, d.district_name]))

    // ── 1. Multi-Case Repeat Offenders (grouped by name) ──────────────────
    const byName: Record<string, typeof suspects> = {}
    suspects.forEach(s => {
      (byName[s.suspect_name] = byName[s.suspect_name] || []).push(s)
    })

    const multiCaseOffenders = Object.entries(byName)
      .filter(([, sList]) => new Set(sList.map(s => s.case_rowid)).size >= 2)
      .map(([name, sList]) => {
        const caseRowids = [...new Set(sList.map(s => s.case_rowid))]
        const relatedCases = cases.filter(c => caseRowids.includes(c.ROWID))
        const s = sList[0]
        return {
          name, gender: s.gender, age: s.age, occupation: s.occupation, address: s.address,
          caseCount: caseRowids.length,
          cases: relatedCases.map(c => ({
            fir: c.fir_number, crimeType: ctMap[c.crime_type_rowid] || '',
            district: dMap[c.district_rowid] || '', status: c.case_status,
            priority: c.case_priority, place: c.place_of_occurrence,
          })),
        }
      }).sort((a, b) => b.caseCount - a.caseCount)

    // ── 2. Flagged Repeat Offenders (is_repeat_offender in DB) ───────────
    const flaggedOffenders = Object.entries(byName)
      .filter(([, sList]) => sList[0].is_repeat_offender && new Set(sList.map(s => s.case_rowid)).size === 1)
      .map(([name, sList]) => {
        const s = sList[0]
        const c = cases.find(x => x.ROWID === s.case_rowid)
        return {
          name, gender: s.gender, age: s.age, occupation: s.occupation, address: s.address,
          caseCount: 1,
          cases: c ? [{
            fir: c.fir_number, crimeType: ctMap[c.crime_type_rowid] || '',
            district: dMap[c.district_rowid] || '', status: c.case_status,
            priority: c.case_priority, place: c.place_of_occurrence,
          }] : [],
        }
      }).sort((a, b) => a.name.localeCompare(b.name))

    // ── 3. Crime Type Clusters (suspects grouped by crime type) ──────────
    const crimeClusters: Record<string, { suspectCount: number; caseCount: number; suspects: string[] }> = {}
    suspects.forEach(s => {
      const c = cases.find(x => x.ROWID === s.case_rowid)
      const ct = ctMap[c?.crime_type_rowid || ''] || 'Unknown'
      if (!crimeClusters[ct]) crimeClusters[ct] = { suspectCount: 0, caseCount: 0, suspects: [] }
      crimeClusters[ct].suspectCount++
      crimeClusters[ct].caseCount = new Set(
        suspects.filter(ss => {
          const cc = cases.find(x => x.ROWID === ss.case_rowid)
          return (ctMap[cc?.crime_type_rowid || ''] || 'Unknown') === ct
        }).map(ss => ss.case_rowid)
      ).size
      if (!crimeClusters[ct].suspects.includes(s.suspect_name)) {
        crimeClusters[ct].suspects.push(s.suspect_name)
      }
    })

    const clusters = Object.entries(crimeClusters)
      .map(([crimeType, data]) => ({
        crimeType,
        suspectCount: data.suspects.length,
        caseCount: data.caseCount,
        topSuspects: data.suspects.slice(0, 8),
      }))
      .sort((a, b) => b.suspectCount - a.suspectCount)

    // ── 4. District Network Map (which districts share suspects) ─────────
    const suspectDistricts: Record<string, Set<string>> = {}
    suspects.forEach(s => {
      const c = cases.find(x => x.ROWID === s.case_rowid)
      const d = dMap[c?.district_rowid || ''] || 'Unknown'
      if (!suspectDistricts[s.suspect_name]) suspectDistricts[s.suspect_name] = new Set()
      suspectDistricts[s.suspect_name].add(d)
    })

    const crossDistrictSuspects = Object.entries(suspectDistricts)
      .filter(([, districts]) => districts.size > 1)
      .map(([name, districts]) => ({ name, districts: [...districts], districtCount: districts.size }))
      .sort((a, b) => b.districtCount - a.districtCount)

    // ── 5. Stats ─────────────────────────────────────────────────────────
    const totalSuspects = suspects.length
    const uniqueSuspectNames = Object.keys(byName).length
    const totalCasesLinked = new Set(suspects.map(s => s.case_rowid)).size

    return NextResponse.json({
      stats: { totalSuspects, uniqueSuspectNames, totalCasesLinked },
      multiCaseOffenders,
      flaggedOffenders,
      clusters,
      crossDistrictSuspects,
    })
  } catch (error: any) {
    console.error('[GET /api/network/repeat-offenders]', error)
    return NextResponse.json({
      stats: { totalSuspects: 0, uniqueSuspectNames: 0, totalCasesLinked: 0 },
      multiCaseOffenders: [], flaggedOffenders: [], clusters: [], crossDistrictSuspects: []
    })
  }
}