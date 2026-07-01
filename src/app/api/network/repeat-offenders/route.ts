import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const suspects = await db.suspect.findMany({ where: { is_repeat_offender: true }, select: { ROWID: true, suspect_name: true, case_rowid: true, gender: true, age: true, occupation: true, arrest_status: true, address: true } })
    const byName: Record<string, typeof suspects> = {}
    suspects.forEach(s => { (byName[s.suspect_name] = byName[s.suspect_name] || []).push(s) })

    const cases = await db.caseMaster.findMany({ select: { ROWID: true, fir_number: true, crime_type_rowid: true, district_rowid: true, case_status: true } })
    const [crimeTypes, districts] = await Promise.all([
      db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } }),
      db.district.findMany({ select: { ROWID: true, district_name: true } }),
    ])
    const ctMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))
    const dMap = Object.fromEntries(districts.map(d => [d.ROWID, d.district_name]))

    const offenders = Object.entries(byName).map(([name, sList]) => {
      const caseRowids = [...new Set(sList.map(s => s.case_rowid))]
      const relatedCases = cases.filter(c => caseRowids.includes(c.ROWID))
      const s = sList[0]
      return {
        name, gender: s.gender, age: s.age, occupation: s.occupation, address: s.address,
        caseCount: caseRowids.length,
        cases: relatedCases.map(c => ({
          fir: c.fir_number, crimeType: ctMap[c.crime_type_rowid] || '',
          district: dMap[c.district_rowid] || '', status: c.case_status,
        })),
      }
    }).sort((a, b) => b.caseCount - a.caseCount)

    return NextResponse.json({ total: offenders.length, offenders })
  } catch (error: any) {
    console.error('[GET /api/network/repeat-offenders]', error)
    return NextResponse.json({ total: 0, offenders: [] })
  }
}