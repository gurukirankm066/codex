import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { parseDatetime } from '@/lib/dal'

export async function GET() {
  try {
    const now = new Date()

    // Fetch all cases — date filtering in JS since complaint_datetime / arrest_datetime / filing_date are TEXT
    const [allCases, allArrests, allChargesheets, districts, crimeTypes] =
      await Promise.all([
        db.caseMaster.findMany(),
        db.arrestSurrender.findMany(),
        db.chargesheet.findMany(),
        db.district.findMany({ select: { ROWID: true, district_name: true } }),
        db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } }),
      ])

    const districtMap = Object.fromEntries(
      districts.map((d) => [d.ROWID, d.district_name])
    )
    const crimeTypeMap = Object.fromEntries(
      crimeTypes.map((c) => [c.ROWID, c.crime_type_name])
    )

    // ── Helper: is within last N hours? ──
    const isWithinHours = (raw: string | null | undefined, hours: number) => {
      const d = parseDatetime(raw)
      if (!d) return false
      const cutoff = new Date(now.getTime() - hours * 60 * 60 * 1000)
      return d >= cutoff
    }

    // ── 1-3: 24h metrics & active investigations ──
    let totalFIRs24h = 0
    let critical24h = 0
    let activeInvestigations = 0
    for (const c of allCases) {
      if (isWithinHours(c.complaint_datetime, 24)) {
        totalFIRs24h++
        if (c.case_priority === 'Critical') critical24h++
      }
      if (c.case_status === 'Under Investigation') activeInvestigations++
    }

    // ── 4: Arrests in last 24h ──
    let arrests24h = 0
    for (const a of allArrests) {
      if (isWithinHours(a.arrest_datetime, 24)) arrests24h++
    }

    // ── 5: Chargesheets in last 24h ──
    let chargesheets24h = 0
    for (const cs of allChargesheets) {
      if (isWithinHours(cs.filing_date, 24)) chargesheets24h++
    }

    // ── 6: Top 5 districts by case count ──
    const districtCountMap: Record<string, number> = {}
    for (const c of allCases) {
      const name = districtMap[c.district_rowid] || 'Unknown'
      districtCountMap[name] = (districtCountMap[name] || 0) + 1
    }
    const topDistricts = Object.entries(districtCountMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, cases]) => ({ name, cases }))

    // ── 7: Critical cases from last 7 days ──
    const criticalAlerts = allCases
      .filter(
        (c) =>
          c.case_priority === 'Critical' &&
          isWithinHours(c.complaint_datetime, 168) // 7 days = 168 hours
      )
      .slice(0, 8)
      .map((c) => ({
        id: c.ROWID,
        fir: c.fir_number,
        district: districtMap[c.district_rowid] || 'Unknown',
        crimeType: crimeTypeMap[c.crime_type_rowid] || 'Unknown',
        date:
          c.complaint_datetime?.substring(0, 19) ||
          c.complaint_datetime ||
          '',
      }))

    // ── 8: Crime type breakdown ──
    const crimeTypeCountMap: Record<string, number> = {}
    for (const c of allCases) {
      const name = crimeTypeMap[c.crime_type_rowid] || 'Unknown'
      crimeTypeCountMap[name] = (crimeTypeCountMap[name] || 0) + 1
    }
    const crimeBreakdown = Object.entries(crimeTypeCountMap)
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({ type, count }))

    return NextResponse.json({
      last24h: {
        totalFIRs: totalFIRs24h,
        criticalCases: critical24h,
        activeInvestigations,
        arrests: arrests24h,
        chargesheets: chargesheets24h,
      },
      topDistricts,
      criticalAlerts,
      crimeBreakdown,
    })
  } catch (error: unknown) {
    console.error('[GET /api/briefing]', error)
    return NextResponse.json({
      last24h: { totalFIRs: 0, criticalCases: 0, activeInvestigations: 0, arrests: 0, chargesheets: 0 },
      topDistricts: [],
      criticalAlerts: [],
      crimeBreakdown: [],
    })
  }
}
