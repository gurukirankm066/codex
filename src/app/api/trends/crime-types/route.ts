import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const [cases, crimeTypes] = await Promise.all([
      db.caseMaster.findMany({ select: { crime_type_rowid: true } }),
      db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } }),
    ])
    const ctMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))
    const dist: Record<string, number> = {}
    cases.forEach(c => { const n = ctMap[c.crime_type_rowid] || 'Other'; dist[n] = (dist[n] || 0) + 1 })
    return NextResponse.json(Object.entries(dist).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count))
  } catch (error: any) {
    console.error('[GET /api/trends/crime-types]', error)
    return NextResponse.json([])
  }
}