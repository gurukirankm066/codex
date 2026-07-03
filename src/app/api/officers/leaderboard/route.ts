import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import {
  getDistricts,
  getUnits,
  getEmployees,
  getRanks,
  getDesignations,
  clearLookups,
} from '@/lib/dal'

export async function GET() {
  try {
    // Clear cached lookups to ensure fresh data
    clearLookups()

    // Fetch lookup maps
    const [districts, units, employees, ranks, designations] = await Promise.all([
      getDistricts(),
      getUnits(),
      getEmployees(),
      getRanks(),
      getDesignations(),
    ])

    // Fetch all relevant data in parallel
    const [cases, arrests, chargesheets] = await Promise.all([
      db.caseMaster.findMany({
        select: {
          ROWID: true,
          investigation_officer_rowid: true,
          case_status: true,
          case_priority: true,
          district_rowid: true,
          unit_rowid: true,
          fir_number: true,
          crime_type_rowid: true,
          complaint_datetime: true,
          CREATEDTIME: true,
        },
      }),
      db.arrestSurrender.findMany({
        select: {
          ROWID: true,
          case_rowid: true,
          arresting_officer_rowid: true,
          arrest_datetime: true,
        },
      }),
      db.chargesheet.findMany({
        select: {
          ROWID: true,
          case_rowid: true,
          filing_date: true,
          CREATEDTIME: true,
        },
      }),
    ])

    // Build officer -> cases mapping
    const officerCases = new Map<string, typeof cases>()
    const caseSet = new Set<string>()
    for (const c of cases) {
      const oid = c.investigation_officer_rowid
      if (!oid) continue
      if (!officerCases.has(oid)) officerCases.set(oid, [])
      officerCases.get(oid)!.push(c)
      caseSet.add(c.ROWID)
    }

    // Build officer -> arrests mapping
    const officerArrests = new Map<string, number>()
    for (const a of arrests) {
      const oid = a.arresting_officer_rowid
      if (!oid) continue
      officerArrests.set(oid, (officerArrests.get(oid) ?? 0) + 1)
    }

    // Build case -> chargesheet mapping
    const caseChargesheet = new Map<string, { filing_date: string; CREATEDTIME: string }>()
    for (const cs of chargesheets) {
      caseChargesheet.set(cs.case_rowid, {
        filing_date: cs.filing_date,
        CREATEDTIME: cs.CREATEDTIME,
      })
    }

    // Build officer stats
    interface OfficerStat {
      ROWID: string
      full_name: string
      badge_number: string
      rank_name: string
      designation_name: string
      unit_name: string
      unit_type: string
      district_name: string
      district_rowid: string
      unit_rowid: string
      totalCases: number
      arrestsMade: number
      chargesheetsFiled: number
      closedCases: number
      activeCases: number
      openCases: number
      chargeSheetFiled: number
      resolutionRate: number
      efficiencyScore: number
      caseStatusBreakdown: Record<string, number>
    }

    const officerStats: OfficerStat[] = []

    for (const [empRowid, emp] of employees) {
      if (!emp.is_active) continue
      const oCases = officerCases.get(empRowid) ?? []
      if (oCases.length === 0) continue // Only show officers with cases

      const closedCases = oCases.filter(c => c.case_status === 'Closed').length
      const activeCases = oCases.filter(c => c.case_status === 'Under Investigation').length
      const openCases = oCases.filter(c => c.case_status === 'Open').length
      const csFiled = oCases.filter(c => c.case_status === 'Charge Sheet Filed').length
      const totalCases = oCases.length
      const arrestsMade = officerArrests.get(empRowid) ?? 0

      // Count chargesheets filed for this officer's cases
      let chargesheetsFiled = 0
      for (const c of oCases) {
        if (caseChargesheet.has(c.ROWID)) chargesheetsFiled++
      }

      const resolutionRate = totalCases > 0 ? Math.round((closedCases / totalCases) * 100) : 0

      // Efficiency score: weighted combination (0-100)
      // 40% resolution rate, 30% arrests per case, 30% chargesheet rate
      const arrestRate = totalCases > 0 ? Math.min((arrestsMade / totalCases) * 100, 100) : 0
      const chargesheetRate = totalCases > 0 ? Math.min((chargesheetsFiled / totalCases) * 100, 100) : 0
      const efficiencyScore = Math.round(
        resolutionRate * 0.4 + arrestRate * 0.3 + chargesheetRate * 0.3
      )

      const rank = ranks.get(emp.rank_rowid)
      const designation = designations.get(emp.designation_rowid)
      const unit = units.get(emp.unit_rowid)
      const district = unit ? districts.get(unit.district_rowid) : null

      // Case status breakdown
      const caseStatusBreakdown: Record<string, number> = {}
      for (const c of oCases) {
        const status = c.case_status || 'Unknown'
        caseStatusBreakdown[status] = (caseStatusBreakdown[status] ?? 0) + 1
      }

      officerStats.push({
        ROWID: empRowid,
        full_name: emp.full_name,
        badge_number: emp.badge_number,
        rank_name: rank?.rank_name ?? 'Unknown',
        designation_name: designation?.designation_name ?? 'Unknown',
        unit_name: unit?.unit_name ?? 'Unknown',
        unit_type: unit?.unit_type ?? '',
        district_name: district?.district_name ?? 'Unknown',
        district_rowid: unit?.district_rowid ?? '',
        unit_rowid: emp.unit_rowid,
        totalCases,
        arrestsMade,
        chargesheetsFiled,
        closedCases,
        activeCases,
        openCases,
        chargeSheetFiled: csFiled,
        resolutionRate,
        efficiencyScore,
        caseStatusBreakdown,
      })
    }

    // Sort by totalCases descending, then by efficiency score
    officerStats.sort((a, b) => b.totalCases - a.totalCases || b.efficiencyScore - a.efficiencyScore)

    // Top 50 officers
    const topOfficers = officerStats.slice(0, 50)

    // Unit-level aggregation
    const unitAgg = new Map<string, {
      unit_name: string
      district_name: string
      unit_type: string
      district_rowid: string
      totalCases: number
      arrests: number
      chargesheets: number
      closedCases: number
    }>()

    for (const os of officerStats) {
      const key = os.unit_rowid
      if (!unitAgg.has(key)) {
        unitAgg.set(key, {
          unit_name: os.unit_name,
          district_name: os.district_name,
          unit_type: os.unit_type,
          district_rowid: os.district_rowid,
          totalCases: 0,
          arrests: 0,
          chargesheets: 0,
          closedCases: 0,
        })
      }
      const u = unitAgg.get(key)!
      u.totalCases += os.totalCases
      u.arrests += os.arrestsMade
      u.chargesheets += os.chargesheetsFiled
      u.closedCases += os.closedCases
    }

    const unitsList = Array.from(unitAgg.values())
      .map(u => ({
        ...u,
        resolutionRate: u.totalCases > 0 ? Math.round((u.closedCases / u.totalCases) * 100) : 0,
      }))
      .sort((a, b) => b.totalCases - a.totalCases || b.resolutionRate - a.resolutionRate)

    // Top stats
    const totalOfficersWithCases = topOfficers.length
    const avgResolutionRate =
      totalOfficersWithCases > 0
        ? Math.round(topOfficers.reduce((sum, o) => sum + o.resolutionRate, 0) / totalOfficersWithCases)
        : 0
    const topPerformer = topOfficers.length > 0 ? topOfficers[0].full_name : 'N/A'
    const mostActiveUnit = unitsList.length > 0 ? unitsList[0].unit_name : 'N/A'

    return NextResponse.json({
      officers: topOfficers,
      units: unitsList,
      summary: {
        totalOfficers: totalOfficersWithCases,
        avgResolutionRate,
        topPerformer,
        mostActiveUnit,
      },
    })
  } catch (error: unknown) {
    console.error('[GET /api/officers/leaderboard]', error)
    return NextResponse.json(
      { officers: [], units: [], summary: { totalOfficers: 0, avgResolutionRate: 0, topPerformer: 'N/A', mostActiveUnit: 'N/A' } },
      { status: 500 }
    )
  }
}