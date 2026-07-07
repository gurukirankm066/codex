import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { DEMO_CASES, DEMO_DISTRICTS, getDemoCrimeTypeName } from '@/lib/demo-data'

export async function GET() {
  try {
    const cases = await db.caseMaster.findMany({
      orderBy: { CREATEDTIME: 'desc' },
      select: { district_rowid: true, crime_type_rowid: true, case_status: true, case_priority: true },
    })
    const districts = await db.district.findMany({ select: { ROWID: true, district_name: true, district_code: true } })
    const crimeTypes = await db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } })

    const districtMap = Object.fromEntries(districts.map(d => [d.ROWID, d.district_name]))
    const crimeTypeMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))

    const stats = districts.map(d => {
      const dCases = cases.filter(c => c.district_rowid === d.ROWID)
      const byType: Record<string, number> = {}
      dCases.forEach(c => {
        const t = crimeTypeMap[c.crime_type_rowid] || 'Other'
        byType[t] = (byType[t] || 0) + 1
      })
      return {
        id: d.ROWID, name: d.district_name, code: d.district_code,
        totalCases: dCases.length, byType,
        activeCases: dCases.filter(c => c.case_status === 'Under Investigation').length,
        criticalCases: dCases.filter(c => c.case_priority === 'Critical').length,
      }
    })

    return NextResponse.json(stats)
  } catch (error: any) {
    console.error('[GET /api/map/stats] DB unavailable, using demo data', error?.message ?? error)

    const stats = DEMO_DISTRICTS.map(d => {
      const dCases = DEMO_CASES.filter(c => c.district_rowid === d.ROWID)
      const byType: Record<string, number> = {}
      dCases.forEach(c => {
        const t = getDemoCrimeTypeName(c.crime_type_rowid)
        byType[t] = (byType[t] || 0) + 1
      })
      return {
        id: d.ROWID, name: d.district_name, code: d.district_code,
        totalCases: dCases.length, byType,
        latitude: d.latitude, longitude: d.longitude,
        activeCases: dCases.filter(c => c.case_status === 'Under Investigation').length,
        criticalCases: dCases.filter(c => c.case_priority === 'Critical').length,
      }
    })

    return NextResponse.json(stats)
  }
}