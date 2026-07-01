import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const [caseData, districts, crimeTypes, crimeCategories, acts, sections, units] = await Promise.all([
      db.caseMaster.findUnique({ where: { ROWID: id } }),
      db.district.findMany({ select: { ROWID: true, district_name: true } }),
      db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } }),
      db.crimeCategory.findMany({ select: { ROWID: true, crime_category_name: true } }),
      db.act.findMany({ select: { ROWID: true, act_name: true } }),
      db.section.findMany({ select: { ROWID: true, section_code: true, section_title: true } }),
      db.unit.findMany({ select: { ROWID: true, unit_name: true } }),
    ])
    if (!caseData) return NextResponse.json({ error: 'Case not found' }, { status: 404 })

    const dMap = Object.fromEntries(districts.map(d => [d.ROWID, d.district_name]))
    const ctMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))
    const ccMap = Object.fromEntries(crimeCategories.map(c => [c.ROWID, c.crime_category_name]))
    const aMap = Object.fromEntries(acts.map(a => [a.ROWID, a.act_name]))
    const sMap = Object.fromEntries(sections.map(s => [s.ROWID, `${s.section_code} - ${s.section_title}`]))
    const uMap = Object.fromEntries(units.map(u => [u.ROWID, u.unit_name]))

    const [suspects, victims, witnesses, evidence, properties, vehicles, arrests, chargesheet, activities, assignments] = await Promise.all([
      db.suspect.findMany({ where: { case_rowid: id } }),
      db.victim.findMany({ where: { case_rowid: id } }),
      db.witness.findMany({ where: { case_rowid: id } }),
      db.evidence.findMany({ where: { case_rowid: id } }),
      db.property.findMany({ where: { case_rowid: id } }),
      db.vehicle.findMany({ where: { case_rowid: id } }),
      db.arrestSurrender.findMany({ where: { case_rowid: id } }),
      db.chargesheet.findMany({ where: { case_rowid: id } }),
      db.investigationActivity.findMany({ where: { case_rowid: id }, orderBy: { activity_datetime: 'desc' } }),
      db.caseAssignment.findMany({ where: { case_rowid: id } }),
    ])

    const empRowids = [...new Set([
      ...assignments.map(a => [a.assigned_to_rowid, a.assigned_by_rowid]).flat(),
      ...arrests.map(a => a.arresting_officer_rowid),
      ...evidence.map(e => e.collected_by_rowid),
    ].filter(Boolean))]
    const employees = empRowids.length > 0 ? await db.employee.findMany({ where: { ROWID: { in: empRowids } }, select: { ROWID: true, full_name: true, rank_rowid: true } }) : []
    const eMap = Object.fromEntries(employees.map(e => [e.ROWID, e.full_name]))

    return NextResponse.json({
      case: { ...caseData, district_name: dMap[caseData.district_rowid], crime_type_name: ctMap[caseData.crime_type_rowid], crime_category_name: ccMap[caseData.crime_category_rowid], act_name: aMap[caseData.act_rowid], section_name: sMap[caseData.section_rowid], unit_name: uMap[caseData.unit_rowid] },
      suspects, victims, witnesses, evidence, properties, vehicles,
      arrests: arrests.map(a => ({ ...a, arresting_officer_name: eMap[a.arresting_officer_rowid] })),
      chargesheet: chargesheet[0] || null,
      activities, assignments: assignments.map(a => ({ ...a, assigned_to_name: eMap[a.assigned_to_rowid], assigned_by_name: eMap[a.assigned_by_rowid] })),
    })
  } catch (error: any) {
    console.error('[GET /api/cases/[id]]', error)
    return NextResponse.json({ error: 'Case not found' }, { status: 404 })
  }
}