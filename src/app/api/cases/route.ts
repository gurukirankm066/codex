import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { randomUUID } from 'crypto'

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const search = searchParams.get('search') || ''
    const district = searchParams.get('district') || ''
    const crimeType = searchParams.get('crimeType') || ''
    const status = searchParams.get('status') || ''
    const priority = searchParams.get('priority') || ''

    const where: any = {}
    if (search) where.fir_number = { contains: search }
    if (district && district !== 'all') where.district_rowid = district
    if (crimeType && crimeType !== 'all') where.crime_type_rowid = crimeType
    if (status && status !== 'All') where.case_status = status
    if (priority && priority !== 'All') where.case_priority = priority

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
    console.error('[GET /api/cases]', error)
    return NextResponse.json({ cases: [], pagination: { page: 1, limit: 20, total: 0, pages: 0 } })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { district_rowid, crime_type_rowid, case_priority, place_of_occurrence, complaint_mode } = body

    if (!district_rowid || !crime_type_rowid || !case_priority) {
      return NextResponse.json({ error: 'District, crime type, and priority are required' }, { status: 400 })
    }

    const now = new Date().toISOString().replace('T', ' ').substring(0, 19)
    const year = new Date().getFullYear()
    const caseCount = await db.caseMaster.count()
    const firNumber = `FIR/${year}/KSP/${String(caseCount + 1).padStart(4, '0')}`

    const newCase = await db.caseMaster.create({
      data: {
        ROWID: randomUUID(),
        CREATORID: 'system',
        CREATEDTIME: now,
        MODIFIEDTIME: now,
        fir_number: firNumber,
        crime_type_rowid,
        crime_category_rowid: '',
        act_rowid: '',
        section_rowid: '',
        unit_rowid: '',
        district_rowid,
        state_rowid: '',
        occurrence_datetime: now,
        complaint_datetime: now,
        latitude: '',
        longitude: '',
        place_of_occurrence: place_of_occurrence || '',
        complaint_mode: complaint_mode || '',
        case_priority,
        case_status: 'Under Investigation',
        investigation_officer_rowid: '',
        created_by_rowid: '',
        is_sensitive: false,
      },
    })

    return NextResponse.json({ case: newCase, fir_number: firNumber }, { status: 201 })
  } catch (error: any) {
    console.error('[POST /api/cases]', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}