import { getOvernightCases, getGeneratedStats, getRecentCases } from '@/lib/case-generator'

export async function GET() {
  const overnight = getOvernightCases()
  const stats = getGeneratedStats()
  const critical = overnight.filter(c => c.priority === 'Critical')
  const high = overnight.filter(c => c.priority === 'High')
  const byType: Record<string, number> = {}
  for (const c of overnight) {
    byType[c.crimeType] = (byType[c.crimeType] || 0) + 1
  }
  const topCrimeTypes = Object.entries(byType).sort((a, b) => b[1] - a[1]).slice(0, 5)

  return Response.json({
    date: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }),
    overnightCount: overnight.length,
    criticalCount: critical.length,
    highCount: high.length,
    topCrimeTypes: topCrimeTypes.map(([name, count]) => ({ name, count })),
    criticalCases: critical.slice(0, 5).map(c => ({
      fir: c.fir,
      crimeType: c.crimeType,
      district: c.district,
      priority: c.priority,
      date: c.occurrenceDate,
      place: c.place,
    })),
    highCases: high.slice(0, 10).map(c => ({
      fir: c.fir,
      crimeType: c.crimeType,
      district: c.district,
      priority: c.priority,
      date: c.occurrenceDate,
      place: c.place,
    })),
    totalActive: stats.activeInvestigations,
    totalCritical: stats.critical,
    stateSummary: `Karnataka recorded ${stats.totalCases} FIRs across ${stats.districts} districts. ${stats.activeInvestigations} cases are under active investigation. ${stats.arrests} arrests have been made with ${stats.chargesheets} chargesheets filed. Overnight: ${overnight.length} new cases including ${critical.length} critical and ${high.length} high-priority.`,
  })
}