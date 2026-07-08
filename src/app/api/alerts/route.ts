import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import { getDistricts, parseDatetime } from '@/lib/dal'
import { randomUUID } from 'crypto'

// ── Types ──

interface Alert {
  id: string
  type: 'critical_case' | 'stale' | 'cs_pending' | 'repeat_offender' | 'district_spike'
  severity: 'critical' | 'high' | 'medium' | 'low'
  title: string
  description: string
  district: string
  caseNo: string | null
  timestamp: string
  metric: string
  actionLabel: string | null
  actionValue: string
}

const SEVERITY_ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }

export async function GET() {
  try {
    const districts = await getDistricts()
    const dName = (rid: string) => districts.get(rid)?.district_name ?? 'Unknown'

    const alerts: Alert[] = []

    // ── 1. Critical Cases ──
    const criticalCases = await db.caseMaster.findMany({
      where: { case_priority: 'Critical' },
      take: 5,
      orderBy: { CREATEDTIME: 'desc' },
    })

    for (const c of criticalCases) {
      alerts.push({
        id: randomUUID(),
        type: 'critical_case',
        severity: 'critical',
        title: `Critical case in ${dName(c.district_rowid)}`,
        description: `FIR ${c.fir_number} — Priority: Critical. Requires immediate attention.`,
        district: dName(c.district_rowid),
        caseNo: c.fir_number,
        timestamp: c.CREATEDTIME,
        metric: `Priority: ${c.case_priority}`,
        actionLabel: 'View Case',
        actionValue: c.ROWID,
      })
    }

    // ── 2. Stale Investigations (> 90 days, still Under Investigation) ──
    const now = Date.now()
    const ninetyDaysMs = 90 * 24 * 60 * 60 * 1000

    const underInvestigation = await db.caseMaster.findMany({
      where: { case_status: 'Under Investigation' },
      orderBy: { CREATEDTIME: 'desc' },
    })

    const staleCases = underInvestigation
      .filter(c => {
        const created = parseDatetime(c.CREATEDTIME)
        if (!created) return false
        return now - created.getTime() > ninetyDaysMs
      })
      .slice(0, 10)

    for (const c of staleCases) {
      const created = parseDatetime(c.CREATEDTIME)
      const daysOld = created
        ? Math.floor((now - created.getTime()) / (24 * 60 * 60 * 1000))
        : 0
      alerts.push({
        id: randomUUID(),
        type: 'stale',
        severity: 'medium',
        title: `Stale investigation: ${daysOld} days`,
        description: `FIR ${c.fir_number} has been under investigation for ${daysOld} days without resolution.`,
        district: dName(c.district_rowid),
        caseNo: c.fir_number,
        timestamp: c.CREATEDTIME,
        metric: `${daysOld} days open`,
        actionLabel: 'View Case',
        actionValue: c.ROWID,
      })
    }

    // ── 3. Arrests Made but No Chargesheet ──
    // Get case_rowids that have arrests
    const arrests = await db.arrestSurrender.findMany({
      select: { case_rowid: true },
      distinct: ['case_rowid'],
    })
    const arrestedCaseRowids = arrests.map(a => a.case_rowid)

    // Get case_rowids that have chargesheets
    const chargesheets = await db.chargesheet.findMany({
      select: { case_rowid: true },
      distinct: ['case_rowid'],
    })
    const chargesheetCaseRowids = new Set(chargesheets.map(c => c.case_rowid))

    // Cases with arrests but no chargesheet
    const pendingCsRowids = arrestedCaseRowids.filter(r => !chargesheetCaseRowids.has(r))

    let csPendingCases: { ROWID: string; fir_number: string; district_rowid: string; CREATEDTIME: string }[] = []
    if (pendingCsRowids.length > 0) {
      csPendingCases = await db.caseMaster.findMany({
        where: { ROWID: { in: pendingCsRowids } },
        take: 5,
        orderBy: { CREATEDTIME: 'desc' },
        select: { ROWID: true, fir_number: true, district_rowid: true, CREATEDTIME: true },
      })
    }

    for (const c of csPendingCases) {
      alerts.push({
        id: randomUUID(),
        type: 'cs_pending',
        severity: 'medium',
        title: `Chargesheet overdue for ${c.fir_number}`,
        description: `Arrests have been made but no chargesheet has been filed yet.`,
        district: dName(c.district_rowid),
        caseNo: c.fir_number,
        timestamp: c.CREATEDTIME,
        metric: 'Arrest → No chargesheet',
        actionLabel: 'View Case',
        actionValue: c.ROWID,
      })
    }

    // ── 4. Repeat Offender Active ──
    // Find suspects who are repeat offenders
    const repeatSuspects = await db.suspect.findMany({
      where: { is_repeat_offender: true },
      select: { case_rowid: true },
    })
    const repeatCaseRowids = [...new Set(repeatSuspects.map(s => s.case_rowid))]

    let repeatCases: { ROWID: string; fir_number: string; district_rowid: string; CREATEDTIME: string }[] = []
    if (repeatCaseRowids.length > 0) {
      repeatCases = await db.caseMaster.findMany({
        where: {
          ROWID: { in: repeatCaseRowids },
          case_status: 'Under Investigation',
        },
        take: 5,
        orderBy: { CREATEDTIME: 'desc' },
        select: { ROWID: true, fir_number: true, district_rowid: true, CREATEDTIME: true },
      })
    }

    for (const c of repeatCases) {
      alerts.push({
        id: randomUUID(),
        type: 'repeat_offender',
        severity: 'high',
        title: `Repeat offender active case`,
        description: `FIR ${c.fir_number} involves a known repeat offender currently under investigation.`,
        district: dName(c.district_rowid),
        caseNo: c.fir_number,
        timestamp: c.CREATEDTIME,
        metric: 'Repeat offender flagged',
        actionLabel: 'View Case',
        actionValue: c.ROWID,
      })
    }

    // ── 5. Recent Case Spike by District ──
    const thirtyDaysAgo = new Date(now - 30 * 24 * 60 * 60 * 1000)
    const sixtyDaysAgo = new Date(now - 60 * 24 * 60 * 60 * 1000)

    const recentCases = await db.caseMaster.findMany({
      where: {
        occurrence_datetime: { not: '' },
      },
      select: { district_rowid: true, occurrence_datetime: true },
    })

    // Group by district, count recent 30 days vs previous 30 days
    const districtCounts: Record<string, { recent: number; previous: number }> = {}

    for (const c of recentCases) {
      const occ = parseDatetime(c.occurrence_datetime)
      if (!occ) continue

      if (!districtCounts[c.district_rowid]) {
        districtCounts[c.district_rowid] = { recent: 0, previous: 0 }
      }

      if (occ >= thirtyDaysAgo) {
        districtCounts[c.district_rowid].recent++
      } else if (occ >= sixtyDaysAgo) {
        districtCounts[c.district_rowid].previous++
      }
    }

    // Find districts with >30% increase (need at least 3 cases in recent period)
    const spikes: { districtRowid: string; pctIncrease: number; recent: number; previous: number }[] = []

    for (const [drid, counts] of Object.entries(districtCounts)) {
      if (counts.recent < 3) continue
      if (counts.previous === 0) {
        // If no previous cases, only spike if recent >= 5
        if (counts.recent >= 5) {
          spikes.push({ districtRowid: drid, pctIncrease: 100, recent: counts.recent, previous: 0 })
        }
        continue
      }
      const pctIncrease = ((counts.recent - counts.previous) / counts.previous) * 100
      if (pctIncrease > 30) {
        spikes.push({ districtRowid: drid, pctIncrease, recent: counts.recent, previous: counts.previous })
      }
    }

    spikes.sort((a, b) => b.pctIncrease - a.pctIncrease)

    for (const spike of spikes.slice(0, 5)) {
      const distName = dName(spike.districtRowid)
      alerts.push({
        id: randomUUID(),
        type: 'district_spike',
        severity: 'high',
        title: `Case spike in ${distName}`,
        description: `${distName} has seen a ${Math.round(spike.pctIncrease)}% increase in cases compared to the previous 30-day period.`,
        district: distName,
        caseNo: null,
        timestamp: new Date().toISOString(),
        metric: `${spike.recent} cases (↑${Math.round(spike.pctIncrease)}%)`,
        actionLabel: 'View District',
        actionValue: spike.districtRowid,
      })
    }

    // ── Sort: severity first, then timestamp (newest first) ──
    alerts.sort((a, b) => {
      const sevDiff = (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9)
      if (sevDiff !== 0) return sevDiff
      return b.timestamp.localeCompare(a.timestamp)
    })

    return NextResponse.json({ alerts })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[GET /api/alerts]', message)
    return NextResponse.json({ alerts: [] })
  }
}