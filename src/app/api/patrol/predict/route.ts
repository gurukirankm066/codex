import { db } from '@/lib/db'
import { getDistricts, extractHour } from '@/lib/dal'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    // 1. Get all districts
    const districtMap = await getDistricts()

    // 2. Fetch all cases with district and datetime
    const cases = await db.caseMaster.findMany({
      select: {
        district_rowid: true,
        occurrence_datetime: true,
      },
    })

    // 3. Build hourly counts per district
    const districtHourly = new Map<string, number[]>() // ROWID -> [0..23]
    const globalHourly = new Array(24).fill(0)

    for (const c of cases) {
      const hour = extractHour(c.occurrence_datetime)
      if (hour === null) continue
      globalHourly[hour]++

      if (!districtHourly.has(c.district_rowid)) {
        districtHourly.set(c.district_rowid, new Array(24).fill(0))
      }
      districtHourly.get(c.district_rowid)![hour]++
    }

    // 4. Calculate global peak hours (top 3)
    const hourEntries = globalHourly
      .map((count, hour) => ({ hour, count }))
      .sort((a, b) => b.count - a.count)
    const peakHours = hourEntries.slice(0, 3).map(h => h.hour)

    // 5. Find max single-hour count across all districts for risk thresholds
    let maxHourlyCount = 0
    for (const counts of districtHourly.values()) {
      for (const c of counts) {
        if (c > maxHourlyCount) maxHourlyCount = c
      }
    }
    const criticalThreshold = maxHourlyCount * 0.8
    const highThreshold = maxHourlyCount * 0.55
    const mediumThreshold = maxHourlyCount * 0.25

    // 6. Build district list
    const districts = Array.from(districtMap.entries())
      .map(([rowid, dist]) => {
        const hourlyCounts = districtHourly.get(rowid) ?? new Array(24).fill(0)
        const totalCrimes = hourlyCounts.reduce((s, c) => s + c, 0)

        // Compute risk levels for each hour
        const riskLevels: string[] = []
        for (const count of hourlyCounts) {
          if (count >= criticalThreshold) riskLevels.push('Critical')
          else if (count >= highThreshold) riskLevels.push('High')
          else if (count >= mediumThreshold) riskLevels.push('Medium')
          else riskLevels.push('Low')
        }

        return {
          id: rowid,
          name: dist.district_name,
          hourlyCounts,
          totalCrimes,
          riskLevels,
        }
      })
      .filter(d => d.totalCrimes > 0)
      .sort((a, b) => b.totalCrimes - a.totalCrimes)

    return NextResponse.json({ districts, peakHours, globalHourly, maxHourlyCount })
  } catch (error: any) {
    console.error('[GET /api/patrol/predict]', error)
    return NextResponse.json(
      { districts: [], peakHours: [], globalHourly: new Array(24).fill(0), maxHourlyCount: 0 },
      { status: 500 }
    )
  }
}