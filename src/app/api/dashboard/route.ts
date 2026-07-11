import { NextResponse } from 'next/server'
import {
  KSP_CASES,
  KSP_REPEAT_OFFENDERS,
  KSP_SPATIAL_CLUSTERS,
  KSP_TOTAL_CASES,
  KSP_TOTAL_SUSPECTS,
  KSP_TOTAL_VEHICLES,
  KSP_TOTAL_EVIDENCE,
  KSP_TOTAL_ARRESTS,
} from '@/lib/ksp-data'

export async function GET() {
  try {
    // Use KSP data as primary source (in-memory, no DB dependency)
    const activeInvestigations = KSP_CASES.filter(
      c => c.status === 'Open' || c.status === 'Under Investigation'
    ).length
    const closedCases = KSP_CASES.filter(c => c.status === 'Closed').length
    const chargeSheetFiled = KSP_CASES.filter(c => c.status === 'Charge Sheet Filed').length
    const criticalCases = KSP_CASES.filter(c => c.priority === 'Critical').length
    const totalForensicMatches = KSP_CASES.reduce((sum, c) => sum + c.forensicMatches.length, 0)

    return NextResponse.json({
      stats: {
        totalCases: KSP_TOTAL_CASES,
        activeInvestigations,
        closedCases,
        chargeSheetFiled,
        criticalCases,
        repeatOffenders: KSP_REPEAT_OFFENDERS.length,
        forensicMatches: totalForensicMatches,
        spatialClusters: KSP_SPATIAL_CLUSTERS.length,
        totalSuspects: KSP_TOTAL_SUSPECTS,
        totalArrests: KSP_TOTAL_ARRESTS,
        totalVehicles: KSP_TOTAL_VEHICLES,
        totalEvidence: KSP_TOTAL_EVIDENCE,
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[GET /api/dashboard]', message)
    return NextResponse.json({ error: 'Failed to load dashboard stats' }, { status: 500 })
  }
}