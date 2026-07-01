import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getDistricts, getCrimeTypes, extractMonth } from '@/lib/dal'

export async function GET() {
  try {
    const cases = await db.caseMaster.findMany({
      select: {
        ROWID: true,
        district_rowid: true,
        crime_type_rowid: true,
        occurrence_datetime: true,
        case_priority: true,
      },
    })
    const districts = await getDistricts()
    const crimeTypes = await getCrimeTypes()

    // ─── 1. District Crime Spikes ───────────────────────────────────────
    const districtCounts: Record<string, number> = {}
    for (const c of cases) {
      districtCounts[c.district_rowid] = (districtCounts[c.district_rowid] || 0) + 1
    }
    const districtValues = Object.values(districtCounts)
    const avg = districtValues.length > 0
      ? districtValues.reduce((a, b) => a + b, 0) / districtValues.length
      : 0

    const anomalies: Array<{
      id: string
      type: string
      severity: string
      title: string
      description: string
      district: string
      metric: string
      timestamp: string
    }> = []

    for (const [districtRowid, count] of Object.entries(districtCounts)) {
      if (count > avg * 1.5) {
        const district = districts.get(districtRowid)
        if (district) {
          const pctAboveAvg = (((count / avg) - 1) * 100).toFixed(0)
          anomalies.push({
            id: `anom-district-${districtRowid}`,
            type: 'spike',
            severity: count > avg * 2 ? 'critical' : 'warning',
            title: 'District Crime Spike',
            description: `${district.district_name} shows ${pctAboveAvg}% above average crime rate`,
            district: district.district_name,
            metric: `${count} cases (avg: ${Math.round(avg)})`,
            timestamp: new Date().toISOString(),
          })
        }
      }
    }

    // ─── 2. Crime Type Outliers per District ────────────────────────────
    const districtTypeCounts: Record<string, Record<string, number>> = {}
    for (const c of cases) {
      if (!districtTypeCounts[c.district_rowid]) districtTypeCounts[c.district_rowid] = {}
      const typeName = crimeTypes.get(c.crime_type_rowid)?.crime_type_name || 'Unknown'
      districtTypeCounts[c.district_rowid][typeName] = (districtTypeCounts[c.district_rowid][typeName] || 0) + 1
    }

    for (const [dRowid, types] of Object.entries(districtTypeCounts)) {
      const entries = Object.entries(types).sort(([, a], [, b]) => b - a)
      if (entries.length > 1) {
        const topType = entries[0]
        const secondType = entries[1]
        const ratio = topType[1] / (secondType[1] || 1)
        if (ratio > 3) {
          const district = districts.get(dRowid)
          if (district) {
            anomalies.push({
              id: `anom-pattern-${dRowid}`,
              type: 'pattern',
              severity: ratio > 5 ? 'critical' : 'warning',
              title: 'Unusual Crime Pattern',
              description: `${topType[0]} is ${ratio.toFixed(1)}x more prevalent than next crime type in ${district.district_name}`,
              district: district.district_name,
              metric: `${topType[0]}: ${topType[1]} vs ${secondType[0]}: ${secondType[1]}`,
              timestamp: new Date().toISOString(),
            })
          }
        }
      }
    }

    // ─── 3. Time-based Anomalies (Monthly Spikes) ───────────────────────
    const monthCounts: Record<string, number> = {}
    for (const c of cases) {
      const month = extractMonth(c.occurrence_datetime)
      if (month) monthCounts[month] = (monthCounts[month] || 0) + 1
    }

    const monthValues = Object.values(monthCounts)
    const monthAvg = monthValues.length > 0
      ? monthValues.reduce((a, b) => a + b, 0) / monthValues.length
      : 0

    for (const [month, count] of Object.entries(monthCounts)) {
      if (count > monthAvg * 1.5) {
        const [year, mon] = month.split('-')
        const monthNames = ['', 'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December']
        const monthName = monthNames[parseInt(mon)] || mon
        const pctAboveAvg = (((count / monthAvg) - 1) * 100).toFixed(0)
        anomalies.push({
          id: `anom-time-${month}`,
          type: 'outlier',
          severity: count > monthAvg * 2 ? 'critical' : count > monthAvg * 1.7 ? 'warning' : 'info',
          title: 'Temporal Anomaly Detected',
          description: `${monthName} ${year} shows ${pctAboveAvg}% spike in reported crimes`,
          district: 'Statewide',
          metric: `${count} cases (avg: ${Math.round(monthAvg)} per month)`,
          timestamp: new Date().toISOString(),
        })
      }
    }

    // ─── 4. Priority Concentration ──────────────────────────────────────
    const criticalByDistrict: Record<string, number> = {}
    for (const c of cases) {
      if (c.case_priority === 'Critical' || c.case_priority === 'High') {
        criticalByDistrict[c.district_rowid] = (criticalByDistrict[c.district_rowid] || 0) + 1
      }
    }

    const criticalValues = Object.values(criticalByDistrict)
    const criticalAvg = criticalValues.length > 0
      ? criticalValues.reduce((a, b) => a + b, 0) / criticalValues.length
      : 0

    for (const [dRowid, count] of Object.entries(criticalByDistrict)) {
      if (count > criticalAvg * 2) {
        const district = districts.get(dRowid)
        if (district) {
          anomalies.push({
            id: `anom-critical-${dRowid}`,
            type: 'spike',
            severity: 'critical',
            title: 'Critical Case Concentration',
            description: `${district.district_name} has ${count} high-priority cases, ${(((count / (criticalAvg || 1)) - 1) * 100).toFixed(0)}% above district average`,
            district: district.district_name,
            metric: `${count} critical/high cases (avg: ${Math.round(criticalAvg)})`,
            timestamp: new Date().toISOString(),
          })
        }
      }
    }

    // Sort by severity
    const severityOrder: Record<string, number> = { critical: 0, warning: 1, info: 2 }
    anomalies.sort(
      (a, b) => (severityOrder[a.severity] ?? 2) - (severityOrder[b.severity] ?? 2)
    )

    const sliced = anomalies.slice(0, 10)
    return NextResponse.json({
      anomalies: sliced,
      totalAnomalies: anomalies.length,
      criticalCount: anomalies.filter(a => a.severity === 'critical').length,
    })
  } catch (error) {
    console.error('Anomaly detection error:', error)
    return NextResponse.json({ anomalies: [], totalAnomalies: 0, criticalCount: 0 })
  }
}