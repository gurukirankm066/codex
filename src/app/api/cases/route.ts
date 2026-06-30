import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || ''
    const district = searchParams.get('district') || ''
    const status = searchParams.get('status') || ''
    const priority = searchParams.get('priority') || ''

    const where: any = {}
    if (search) where.fir_number = { contains: search }
    if (district) where.district_rowid = district
    if (status) where.case_status = status
    if (priority) where.case_priority = priority

    const [cases, total] = await Promise.all([
      db.caseMaster.findMany({ where, orderBy: { CREATEDTIME: 'desc' }, skip: (page - 1) * limit, take: limit }),
      db.caseMaster.count({ where }),
    ])

    const districtRowids = [...new Set(cases.map(c => c.district_rowid))]
    const crimeTypeRowids = [...new Set(cases.map(c => c.crime_type_rowid))]
    const [districts, crimeTypes] = await Promise.all([
      districtRowids.length > 0 ? db.district.findMany({ where: { ROWID: { in: districtRowids } }, select: { ROWID: true, district_name: true } }) : [],
      crimeTypeRowids.length > 0 ? db.crimeType.findMany({ where: { ROWID: { in: crimeTypeRowids } }, select: { ROWID: true, crime_type_name: true } }) : [],
    ])
    const dMap = Object.fromEntries(districts.map(d => [d.ROWID, d.district_name]))
    const cMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))

    return NextResponse.json({
      cases: cases.map(c => ({ ...c, district_name: dMap[c.district_rowid] || '', crime_type_name: cMap[c.crime_type_rowid] || '' })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}