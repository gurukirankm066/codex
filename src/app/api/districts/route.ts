import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const districts = await db.district.findMany({ orderBy: { district_name: 'asc' } })
    const cases = await db.caseMaster.findMany({ select: { district_rowid: true, crime_type_rowid: true, case_status: true } })
    const crimeTypes = await db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } })
    const crimeTypeMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))

    const districtStats = districts.map(d => {
      const dCases = cases.filter(c => c.district_rowid === d.ROWID)
      const byType: Record<string, number> = {}
      const byStatus: Record<string, number> = {}
      dCases.forEach(c => {
        const typeName = crimeTypeMap[c.crime_type_rowid] || 'Other'
        byType[typeName] = (byType[typeName] || 0) + 1
        byStatus[c.case_status] = (byStatus[c.case_status] || 0) + 1
      })
      return { id: d.ROWID, name: d.district_name, code: d.district_code, totalCases: dCases.length, byType, byStatus }
    })

    return NextResponse.json(districtStats)
  } catch (error: any) {
    console.error('[GET /api/districts]', error)
    return NextResponse.json([])
  }
}