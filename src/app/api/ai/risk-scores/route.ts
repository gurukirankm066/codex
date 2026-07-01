import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const [cases, crimeTypes, suspects] = await Promise.all([
      db.caseMaster.findMany({ select: { ROWID: true, crime_type_rowid: true, case_priority: true, case_status: true, occurrence_datetime: true, district_rowid: true } }),
      db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } }),
      db.suspect.findMany({ select: { case_rowid: true, is_repeat_offender: true } }),
    ])
    const ctMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))
    const repeatCaseSet = new Set(suspects.filter(s => s.is_repeat_offender).map(s => s.case_rowid))

    // Severity mapping
    const severityMap: Record<string, number> = { 'Murder': 9, 'Robbery': 8, 'Burglary': 7, 'Assault': 6, 'Drug Offence': 7, 'Cyber Crime': 6, 'Fraud': 5, 'Theft': 4, 'Traffic Offence': 2, 'Missing Person': 3 }
    const priorityMap: Record<string, number> = { 'Critical': 3, 'High': 2, 'Medium': 1, 'Low': 0 }

    const riskScores = cases.map(c => {
      const typeName = ctMap[c.crime_type_rowid] || ''
      const baseScore = severityMap[typeName] || 3
      const priorityBonus = priorityMap[c.case_priority] || 0
      const repeatBonus = repeatCaseSet.has(c.ROWID) ? 2 : 0
      const statusBonus = c.case_status === 'Under Investigation' ? 1 : 0
      const raw = baseScore + priorityBonus + repeatBonus + statusBonus
      return { caseId: c.ROWID, fir: '', score: Math.min(raw, 10), level: raw >= 9 ? 'Critical' : raw >= 7 ? 'High' : raw >= 5 ? 'Medium' : 'Low' }
    })

    const summary = { critical: 0, high: 0, medium: 0, low: 0 }
    riskScores.forEach(r => { if (r.level === 'Critical') summary.critical++; else if (r.level === 'High') summary.high++; else if (r.level === 'Medium') summary.medium++; else summary.low++ })

    return NextResponse.json({ summary, scores: riskScores.filter(r => r.level === 'Critical' || r.level === 'High').slice(0, 50) })
  } catch (error: any) {
    console.error('[GET /api/ai/risk-scores]', error)
    return NextResponse.json({ summary: { critical: 0, high: 0, medium: 0, low: 0 }, scores: [] })
  }
}