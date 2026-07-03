import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { randomUUID } from 'crypto'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { crimeType, district, place, description, complaintMode } = body

    if (!crimeType || !district) {
      return NextResponse.json(
        { error: 'Crime type and district are required' },
        { status: 400 }
      )
    }

    // Look up district by name
    const districtRecord = await db.district.findFirst({
      where: {
        district_name: { equals: district },
        is_active: true,
      },
    })

    if (!districtRecord) {
      return NextResponse.json(
        { error: `District "${district}" not found in the database` },
        { status: 400 }
      )
    }

    // Look up crime type by name
    const crimeTypeRecord = await db.crimeType.findFirst({
      where: {
        crime_type_name: { equals: crimeType },
        is_active: true,
      },
    })

    if (!crimeTypeRecord) {
      return NextResponse.json(
        { error: `Crime type "${crimeType}" not found in the database` },
        { status: 400 }
      )
    }

    // Generate FIR number: FIR-2026-{5-digit sequential}
    const now = new Date()
    const year = now.getFullYear()
    const caseCount = await db.caseMaster.count()
    const firNumber = `FIR-${year}-${String(caseCount + 1).padStart(5, '0')}`

    const timestamp = now.toISOString().replace('T', ' ').substring(0, 19)

    // Create the CaseMaster record
    const newCase = await db.caseMaster.create({
      data: {
        ROWID: randomUUID(),
        CREATORID: 'voice-fir',
        CREATEDTIME: timestamp,
        MODIFIEDTIME: timestamp,
        fir_number: firNumber,
        crime_type_rowid: crimeTypeRecord.ROWID,
        crime_category_rowid: '',
        act_rowid: '',
        section_rowid: '',
        unit_rowid: '',
        district_rowid: districtRecord.ROWID,
        state_rowid: districtRecord.state_rowid || '',
        occurrence_datetime: timestamp,
        complaint_datetime: timestamp,
        latitude: '',
        longitude: '',
        place_of_occurrence: place || '',
        complaint_mode: complaintMode || 'Oral',
        case_priority: 'Medium',
        case_status: 'Open',
        investigation_officer_rowid: '',
        created_by_rowid: '',
        ai_summary: description || '',
        is_sensitive: false,
      },
    })

    return NextResponse.json(
      {
        case: newCase,
        fir_number: firNumber,
        message: 'Voice FIR filed successfully',
      },
      { status: 201 }
    )
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[POST /api/fir/voice]', error)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}