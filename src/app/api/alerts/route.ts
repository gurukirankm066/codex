import { NextResponse } from 'next/server'
import { KSP_INTELLIGENCE_INSIGHTS } from '@/lib/ksp-data'

const SEVERITY_ORDER: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 }

export async function GET() {
  try {
    const alerts = KSP_INTELLIGENCE_INSIGHTS.map((insight, index) => ({
      id: String(index + 1),
      type: insight.type,
      severity: insight.severity,
      title: insight.title,
      description: insight.description,
      timestamp: new Date().toISOString(),
      caseRowid: insight.caseRowid ?? insight.caseRowids?.[0] ?? null,
    }))

    // Sort by severity first, then by id for stable ordering
    alerts.sort((a, b) => {
      const sevDiff = (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9)
      if (sevDiff !== 0) return sevDiff
      return a.id.localeCompare(b.id)
    })

    return NextResponse.json({ alerts })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[GET /api/alerts]', message)
    return NextResponse.json({ alerts: [] })
  }
}