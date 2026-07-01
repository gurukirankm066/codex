import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const [totalCases, activeCases, totalArrests, totalChargesheets, totalDistricts, totalOfficers, recentCases, highPriorityCases] = await Promise.all([
      db.caseMaster.count(),
      db.caseMaster.count({ where: { case_status: 'Under Investigation' } }),
      db.arrestSurrender.count(),
      db.chargesheet.count(),
      db.district.count(),
      db.employee.count(),
      db.caseMaster.findMany({ orderBy: { CREATEDTIME: 'desc' }, take: 10 }),
      db.caseMaster.findMany({ where: { OR: [{ case_priority: 'High' }, { case_priority: 'Critical' }] }, orderBy: { CREATEDTIME: 'desc' }, take: 8 }),
    ])

    const districts = await db.district.findMany({ select: { ROWID: true, district_name: true } })
    const crimeTypes = await db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } })
    const districtMap = Object.fromEntries(districts.map(d => [d.ROWID, d.district_name]))
    const crimeTypeMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))

    const alerts = highPriorityCases.map(c => ({
      id: c.ROWID,
      fir: c.fir_number,
      district: districtMap[c.district_rowid] || 'Unknown',
      crimeType: crimeTypeMap[c.crime_type_rowid] || 'Unknown',
      priority: c.case_priority,
      status: c.case_status,
      date: c.complaint_datetime?.split(' ')[0] || '',
    }))

    const repeatOffenderCases = await db.caseMaster.findMany({
      where: { case_status: 'Under Investigation' },
      take: 5,
    })
    const repeatCaseRowids = repeatOffenderCases.map(c => c.ROWID)
    const repeatSuspects = repeatCaseRowids.length > 0
      ? await db.suspect.findMany({ where: { case_rowid: { in: repeatCaseRowids }, is_repeat_offender: true } })
      : []
    const hasRepeatAlerts = repeatSuspects.length > 0

    return NextResponse.json({
      stats: {
        totalCases,
        activeInvestigations: activeCases,
        arrests: totalArrests,
        chargesheets: totalChargesheets,
        districts: totalDistricts,
        officers: totalOfficers,
      },
      alerts,
      hasRepeatAlerts,
      recentCases: recentCases.map(c => ({
        id: c.ROWID,
        fir: c.fir_number,
        district: districtMap[c.district_rowid] || 'Unknown',
        crimeType: crimeTypeMap[c.crime_type_rowid] || 'Unknown',
        status: c.case_status,
        priority: c.case_priority,
        date: c.complaint_datetime?.split(' ')[0] || '',
      })),
    })
  } catch (error: any) {
    console.error('[GET /api/dashboard]', error)
    return NextResponse.json({ stats: { totalCases: 0, activeInvestigations: 0, arrests: 0, chargesheets: 0, districts: 0, officers: 0 }, alerts: [], hasRepeatAlerts: false, recentCases: [] })
  }
}