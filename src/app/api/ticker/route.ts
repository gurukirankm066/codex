import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getDistricts, getCrimeTypes } from '@/lib/dal'
import {
  DEMO_CASES, getDemoDistrictName, getDemoCrimeTypeName
} from '@/lib/demo-data'

export async function GET() {
  try {
    const cases = await db.caseMaster.findMany({
      orderBy: { CREATEDTIME: 'desc' },
      take: 30,
      select: {
        ROWID: true,
        fir_number: true,
        crime_type_rowid: true,
        district_rowid: true,
        case_priority: true,
        case_status: true,
        complaint_datetime: true,
      },
    })

    const [districts, crimeTypes] = await Promise.all([getDistricts(), getCrimeTypes()])

    const incidents = cases.map(c => ({
      id: c.ROWID,
      fir: c.fir_number,
      district: districts.get(c.district_rowid)?.district_name ?? 'Unknown',
      crimeType: crimeTypes.get(c.crime_type_rowid)?.crime_type_name ?? 'Unknown',
      priority: c.case_priority,
      status: c.case_status,
      date: c.complaint_datetime,
    }))

    return NextResponse.json({ incidents })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[GET /api/ticker]', message)

    // ── DEMO FALLBACK ──
    const recent = [...DEMO_CASES]
      .sort((a, b) => (b.complaint_datetime || '').localeCompare(a.complaint_datetime || ''))
      .slice(0, 30)

    const incidents = recent.map(c => ({
      id: c.ROWID,
      fir: c.fir_number,
      district: getDemoDistrictName(c.district_rowid),
      crimeType: getDemoCrimeTypeName(c.crime_type_rowid),
      priority: c.case_priority,
      status: c.case_status,
      date: c.complaint_datetime?.split(' ')[0] || '',
    }))

    return NextResponse.json({ incidents })
  }
}