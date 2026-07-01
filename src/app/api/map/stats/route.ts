import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const cases = await db.caseMaster.findMany({
      orderBy: { CREATEDTIME: 'desc' },
      select: { district_rowid: true, crime_type_rowid: true, case_status: true, case_priority: true },
    })
    const districts = await db.district.findMany({ select: { ROWID: true, district_name: true } })
    const crimeTypes = await db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } })
    const units = await db.unit.findMany({ select: { ROWID: true, district_rowid: true, latitude: true, longitude: true, unit_name: true } })

    const districtMap = Object.fromEntries(districts.map(d => [d.ROWID, d.district_name]))
    const crimeTypeMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))
    const unitByDistrict: Record<string, typeof units> = {}
    units.forEach(u => {
      if (!unitByDistrict[u.district_rowid]) unitByDistrict[u.district_rowid] = []
      unitByDistrict[u.district_rowid].push(u)
    })

    const stats = districts.map(d => {
      const dCases = cases.filter(c => c.district_rowid === d.ROWID)
      const byType: Record<string, number> = {}
      dCases.forEach(c => {
        const t = crimeTypeMap[c.crime_type_rowid] || 'Other'
        byType[t] = (byType[t] || 0) + 1
      })
      const dUnits = unitByDistrict[d.ROWID] || []
      const lat = dUnits[0]?.latitude || '12.9716'
      const lng = dUnits[0]?.longitude || '77.5946'
      return {
        id: d.ROWID, name: d.district_name, code: d.district_code,
        totalCases: dCases.length, byType, latitude: lat, longitude: lng,
        activeCases: dCases.filter(c => c.case_status === 'Under Investigation').length,
        criticalCases: dCases.filter(c => c.case_priority === 'Critical').length,
      }
    })

    return NextResponse.json(stats)
  } catch (error: any) {
    console.error('[GET /api/map/stats]', error)
    return NextResponse.json([])
  }
}