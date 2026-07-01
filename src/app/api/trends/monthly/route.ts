import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const cases = await db.caseMaster.findMany({ select: { complaint_datetime: true } })
    const months: Record<string, number> = {}
    cases.forEach(c => {
      const dt = c.complaint_datetime
      if (!dt) return
      const m = dt.substring(0, 7) // "2025-03"
      months[m] = (months[m] || 0) + 1
    })
    return NextResponse.json(
      Object.entries(months).sort((a, b) => a[0].localeCompare(b[0])).map(([month, count]) => ({ month, count }))
    )
  } catch (error: any) {
    console.error('[GET /api/trends/monthly]', error)
    return NextResponse.json([])
  }
}