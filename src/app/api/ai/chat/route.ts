import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { question } = await request.json()
    if (!question) return NextResponse.json({ error: 'Question required' }, { status: 400 })

    // Fetch relevant data based on keywords
    let contextData = ''
    const q = question.toLowerCase()

    if (q.includes('district') || q.includes('area') || q.includes('region')) {
      const districts = await db.district.findMany()
      const cases = await db.caseMaster.findMany({ select: { district_rowid: true, case_status: true } })
      const dMap = Object.fromEntries(districts.map(d => [d.ROWID, d.district_name]))
      const counts: Record<string, { total: number; active: number }> = {}
      districts.forEach(d => { counts[d.district_name] = { total: 0, active: 0 } })
      cases.forEach(c => { const n = dMap[c.district_rowid]; if (n && counts[n]) { counts[n].total++; if (c.case_status === 'Under Investigation') counts[n].active++ } })
      contextData = 'District crime data: ' + JSON.stringify(Object.entries(counts).sort((a, b) => b[1].total - a[1].total).slice(0, 10))
    } else if (q.includes('crime type') || q.includes('theft') || q.includes('murder') || q.includes('fraud') || q.includes('assault') || q.includes('cyber')) {
      const crimeTypes = await db.crimeType.findMany()
      const cases = await db.caseMaster.findMany({ select: { crime_type_rowid: true } })
      const ctMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))
      const counts: Record<string, number> = {}
      cases.forEach(c => { const n = ctMap[c.crime_type_rowid]; if (n) counts[n] = (counts[n] || 0) + 1 })
      contextData = 'Crime type distribution: ' + JSON.stringify(counts)
    } else if (q.includes('repeat') || q.includes('offender') || q.includes('suspect')) {
      const suspects = await db.suspect.findMany({ where: { is_repeat_offender: true }, select: { suspect_name: true, case_rowid: true, arrest_status: true } })
      const byName: Record<string, number> = {}
      suspects.forEach(s => { byName[s.suspect_name] = (byName[s.suspect_name] || 0) + 1 })
      const top = Object.entries(byName).sort((a, b) => b[1] - a[1]).slice(0, 10)
      contextData = `Repeat offenders: ${top.length} unique repeat offenders. Top: ${JSON.stringify(top)}`
    } else {
      const [total, active, arrests, charges] = await Promise.all([
        db.caseMaster.count(), db.caseMaster.count({ where: { case_status: 'Under Investigation' } }),
        db.arrestSurrender.count(), db.chargesheet.count(),
      ])
      contextData = `Total FIRs: ${total}, Active: ${active}, Arrests: ${arrests}, Chargesheets: ${charges}`
    }

    const ZAI = (await import('z-ai-web-dev-sdk')).default
    const zai = await ZAI.create()
    const response = await zai.chat.completions.create({
      messages: [
        { role: 'system', content: 'You are CrimeSight AI, an intelligent crime analytics assistant for Karnataka State Police. Answer concisely using the provided data. Be professional and helpful.' },
        { role: 'user', content: `Crime data context: ${contextData}\n\nQuestion: ${question}` },
      ],
    })

    return NextResponse.json({ answer: response.choices[0]?.message?.content || 'No response generated' })
  } catch (error: any) {
    console.error('[POST /api/ai/chat]', error)
    return NextResponse.json({ answer: 'Unable to process your query. Please ensure the database is configured.' })
  }
}