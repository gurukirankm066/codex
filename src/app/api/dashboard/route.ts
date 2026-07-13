import { NextResponse } from 'next/server'
import { getGeneratedStats } from '@/lib/case-generator'

export async function GET() {
  try {
    const stats = getGeneratedStats()

    return NextResponse.json({
      stats: {
        totalCases: stats.totalCases,
        activeInvestigations: stats.activeInvestigations,
        closedCases: stats.closed,
        chargeSheetFiled: stats.chargesheets,
        criticalCases: stats.critical,
        repeatOffenders: stats.repeatOffenders,
        todayCount: stats.todayCount,
        yesterdayCount: stats.yesterdayCount,
        arrests: stats.arrests,
        districts: stats.districts,
        officers: stats.officers,
      },
    })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[GET /api/dashboard]', message)
    return NextResponse.json({ error: 'Failed to load dashboard stats' }, { status: 500 })
  }
}