import { db } from '@/lib/db'
import { NextResponse } from 'next/server'
import {
  DEMO_CASES, DEMO_DISTRICTS, DEMO_SUSPECTS, DEMO_ARRESTS, DEMO_CHARGESHEETS,
  DEMO_NARRATIVE_ARCS,
  getDemoDistrictName, getDemoCrimeTypeName
} from '@/lib/demo-data'

/* ── Build demo data context for the LLM ── */
function buildDemoContext(question: string): string {
  const q = question.toLowerCase()

  // District stats
  const districtCounts: Record<string, { total: number; active: number; critical: number }> = {}
  DEMO_CASES.forEach(c => {
    const name = getDemoDistrictName(c.district_rowid)
    if (!districtCounts[name]) districtCounts[name] = { total: 0, active: 0, critical: 0 }
    districtCounts[name].total++
    if (c.case_status === 'Under Investigation' || c.case_status === 'Open') districtCounts[name].active++
    if (c.case_priority === 'Critical' || c.case_priority === 'High') districtCounts[name].critical++
  })
  const topDistricts = Object.entries(districtCounts)
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, 10)
    .map(([name, d]) => `${name}: ${d.total} cases (${d.active} active, ${d.critical} critical)`)

  // Crime type stats
  const crimeCounts: Record<string, number> = {}
  DEMO_CASES.forEach(c => { crimeCounts[getDemoCrimeTypeName(c.crime_type_rowid)] = (crimeCounts[getDemoCrimeTypeName(c.crime_type_rowid)] || 0) + 1 })
  const topCrimes = Object.entries(crimeCounts).sort((a, b) => b[1] - a[1]).slice(0, 10)

  // Repeat offenders
  const repeatNames = new Set<string>()
  DEMO_SUSPECTS.filter(s => s.is_repeat_offender).forEach(s => repeatNames.add(s.suspect_name))
  const repeatList = Array.from(repeatNames).slice(0, 10)

  // Arrest stats
  const arrestStatusCounts: Record<string, number> = {}
  DEMO_SUSPECTS.forEach(s => { arrestStatusCounts[s.arrest_status] = (arrestStatusCounts[s.arrest_status] || 0) + 1 })

  // Priority distribution
  const priorityCounts: Record<string, number> = {}
  DEMO_CASES.forEach(c => { priorityCounts[c.case_priority] = (priorityCounts[c.case_priority] || 0) + 1 })

  // Status distribution
  const statusCounts: Record<string, number> = {}
  DEMO_CASES.forEach(c => { statusCounts[c.case_status] = (statusCounts[c.case_status] || 0) + 1 })

  // Recent critical cases
  const recentCritical = DEMO_CASES
    .filter(c => c.case_priority === 'Critical')
    .sort((a, b) => (b.complaint_datetime || '').localeCompare(a.complaint_datetime || ''))
    .slice(0, 5)
    .map(c => `${c.fir_number}: ${getDemoCrimeTypeName(c.crime_type_rowid)} in ${getDemoDistrictName(c.district_rowid)} — ${c.case_status}`)

  // Build context string — include everything so the LLM can answer any question
  let context = `CRIMESIGHT AI — Karnataka State Police Crime Analytics System\n`
  context += `═══════════════════════════════════════════\n\n`
  context += `OVERVIEW:\n`
  context += `- Total FIRs: ${DEMO_CASES.length}\n`
  context += `- Districts covered: ${DEMO_DISTRICTS.length}\n`
  context += `- Total suspects: ${DEMO_SUSPECTS.length}\n`
  context += `- Repeat offenders: ${repeatNames.size}\n`
  context += `- Arrests made: ${DEMO_ARRESTS.length}\n`
  context += `- Chargesheets filed: ${DEMO_CHARGESHEETS.length}\n\n`

  context += `CASE STATUS DISTRIBUTION:\n`
  Object.entries(statusCounts).forEach(([k, v]) => { context += `- ${k}: ${v}\n` })

  context += `\nPRIORITY DISTRIBUTION:\n`
  Object.entries(priorityCounts).forEach(([k, v]) => { context += `- ${k}: ${v}\n` })

  context += `\nARREST STATUS OF SUSPECTS:\n`
  Object.entries(arrestStatusCounts).forEach(([k, v]) => { context += `- ${k}: ${v}\n` })

  context += `\nTOP 10 DISTRICTS BY CRIME:\n`
  topDistricts.forEach((d, i) => { context += `${i + 1}. ${d}\n` })

  context += `\nTOP 10 CRIME TYPES:\n`
  topCrimes.forEach(([name, count], i) => { context += `${i + 1}. ${name}: ${count} cases\n` })

  if (repeatList.length > 0) {
    context += `\nTOP REPEAT OFFENDERS:\n`
    repeatList.forEach((name, i) => { context += `${i + 1}. ${name}\n` })
  }

  if (recentCritical.length > 0) {
    context += `\nRECENT CRITICAL CASES:\n`
    recentCritical.forEach((c, i) => { context += `${i + 1}. ${c}\n` })
  }

  // Active intelligence operations / narrative arcs
  if (DEMO_NARRATIVE_ARCS.length > 0) {
    context += `\nACTIVE INTELLIGENCE OPERATIONS:\n`
    DEMO_NARRATIVE_ARCS.forEach((arc, i) => {
      context += `${i + 1}. ${arc.name} [${arc.status}]\n`
      context += `   Lead: ${arc.leadOfficer} | FIRs: ${arc.caseIds.length} | Suspects: ${arc.suspectNames.join(', ')}\n`
      context += `   Districts: ${arc.districts.join(', ')}\n`
      context += `   Summary: ${arc.description}\n`
    })
  }

  // If user asks about a specific district, include its full breakdown
  const districtMatch = DEMO_DISTRICTS.find(d =>
    q.includes(d.district_name.toLowerCase()) ||
    q.includes(d.district_name.replace(/\s+/g, '').toLowerCase())
  )
  if (districtMatch) {
    const dName = districtMatch.district_name
    const dCases = DEMO_CASES.filter(c => c.district_rowid === districtMatch.ROWID)
    const dCrimeTypes: Record<string, number> = {}
    dCases.forEach(c => { const ct = getDemoCrimeTypeName(c.crime_type_rowid); dCrimeTypes[ct] = (dCrimeTypes[ct] || 0) + 1 })
    context += `\nDETAILED BREAKDOWN FOR ${dName.toUpperCase()}:\n`
    context += `- Total cases: ${dCases.length}\n`
    context += `- Crime types: ${JSON.stringify(dCrimeTypes)}\n`
    const dSuspects = DEMO_SUSPECTS.filter(s => dCases.some(c => c.ROWID === s.case_rowid))
    context += `- Suspects linked: ${dSuspects.length}\n`
    const dAbsconding = dSuspects.filter(s => s.arrest_status === 'Absconding')
    if (dAbsconding.length > 0) {
      context += `- Absconding suspects: ${dAbsconding.map(s => s.suspect_name).join(', ')}\n`
    }
  }

  // If user asks about a specific crime type
  const crimeMatch = topCrimes.find(([name]) => q.includes(name.toLowerCase()))
  if (crimeMatch) {
    const ctName = crimeMatch[0]
    const ctCases = DEMO_CASES.filter(c => getDemoCrimeTypeName(c.crime_type_rowid) === ctName)
    const ctDistricts: Record<string, number> = {}
    ctCases.forEach(c => { const d = getDemoDistrictName(c.district_rowid); ctDistricts[d] = (ctDistricts[d] || 0) + 1 })
    context += `\nDETAILED BREAKDOWN FOR ${ctName.toUpperCase()}:\n`
    context += `- Total cases: ${ctCases.length}\n`
    context += `- District distribution: ${JSON.stringify(ctDistricts)}\n`
    const ctSuspects = DEMO_SUSPECTS.filter(s => ctCases.some(c => c.ROWID === s.case_rowid))
    const ctRepeat = ctSuspects.filter(s => s.is_repeat_offender)
    context += `- Repeat offenders: ${ctRepeat.length}\n`
  }

  return context
}

export async function POST(request: Request) {
  try {
    const { question, history } = await request.json()
    if (!question) return NextResponse.json({ error: 'Question required' }, { status: 400 })

    let contextData = ''

    try {
      // Try to get real data from DB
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
    } catch {
      // DB unavailable — build context from demo data
      contextData = buildDemoContext(question)
    }

    const ZAI = (await import('z-ai-web-dev-sdk')).default
    const zai = await ZAI.create()

    // Import cross-reference intelligence from KSP data
    let kspIntel = ''
    try {
      const { KSP_REPEAT_OFFENDERS, KSP_SPATIAL_CLUSTERS, KSP_TOTAL_CASES, KSP_TOTAL_SUSPECTS, KSP_TOTAL_ARRESTS, KSP_TOTAL_VEHICLES } = await import('@/lib/ksp-data')
      kspIntel = `\n\nKSP CROSS-REFERENCE INTELLIGENCE (Real Database):\n`
      kspIntel += `- ${KSP_TOTAL_CASES} total cases in KSP database\n`
      kspIntel += `- ${KSP_TOTAL_SUSPECTS} suspects identified\n`
      kspIntel += `- ${KSP_TOTAL_ARRESTS} arrests recorded\n`
      kspIntel += `- ${KSP_TOTAL_VEHICLES} vehicles linked to cases\n`
      kspIntel += `- ${KSP_REPEAT_OFFENDERS.length} repeat offenders detected via cross-case entity linking\n`
      kspIntel += `- ${KSP_SPATIAL_CLUSTERS.length} spatial crime clusters identified\n`
      if (KSP_REPEAT_OFFENDERS.length > 0) {
        kspIntel += `- Top cross-linked suspects: ${KSP_REPEAT_OFFENDERS.slice(0, 8).map(r => `${r.name} (${r.totalCases} cases)`).join('; ')}\n`
      }
    } catch { /* ksp-data unavailable */ }

    // Build message array with conversation history
    type MsgRole = 'user' | 'assistant' | 'system'
    const messages: { role: MsgRole; content: string }[] = [
      {
        role: 'assistant',
        content: `You are CrimeSight AI v2, an advanced crime analytics assistant built for Karnataka State Police (KSP) — State Crime Records Bureau (SCRB). You are part of a Palantir-grade intelligence platform.

RULES:
- Answer concisely and professionally — like an intelligence analyst briefing a DGP
- ALWAYS use specific numbers, FIR numbers, district names, and crime types from the provided data
- When giving recommendations, reference specific data points
- If asked about something not in the data, say so honestly but offer related insights
- Use short paragraphs. Use bullet points for lists.
- Never make up FIR numbers or statistics not in the data
- Be direct — no filler text, no "I'd be happy to help"
- For sensitive topics (murder, kidnapping, trafficking), maintain professional clinical tone
- Reference districts by their correct Karnataka names (e.g., "Bengaluru Urban" not "Bangalore Urban")

RESPONSE FORMATTING RULES:
- Use **bold** for key terms, FIR numbers, district names, and suspect names
- Use bullet points (- ) for lists of items
- Use backtick code formatting for FIR numbers, vehicle numbers, and stat values
- Keep responses under 200 words unless specifically asked for detailed analysis
- Start with the most important finding/answer, then provide supporting details
- Use this format for case references: FIR/number — Crime Type — District — Status

DATA CONTEXT:
${contextData}${kspIntel}`,
      },
    ]

    // Add conversation history if provided
    if (Array.isArray(history) && history.length > 0) {
      for (const msg of history.slice(-6)) { // Keep last 6 messages for context
        if (msg.role === 'user' || msg.role === 'assistant') {
          messages.push({ role: msg.role, content: msg.content })
        }
      }
    }

    // Add current question
    messages.push({ role: 'user', content: question })

    const response = await zai.chat.completions.create({
      messages,
      thinking: { type: 'disabled' },
    })

    const answer = response.choices[0]?.message?.content || 'Analysis incomplete. Please rephrase your query.'
    return NextResponse.json({ answer })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[POST /api/ai/chat]', message)

    // Fallback: compute from demo data without LLM
    if (message.includes('z-ai-web-dev-sdk') || message.includes('ZAI')) {
      // SDK issue — return a data-driven static response
      const q = (request.body as any)?.question?.toLowerCase() || ''
      const totalCases = DEMO_CASES.length
      const activeCases = DEMO_CASES.filter(c => c.case_status === 'Under Investigation' || c.case_status === 'Open').length

      if (q.includes('district')) {
        const districtCounts: Record<string, number> = {}
        DEMO_CASES.forEach(c => { const n = getDemoDistrictName(c.district_rowid); districtCounts[n] = (districtCounts[n] || 0) + 1 })
        const top3 = Object.entries(districtCounts).sort((a, b) => b[1] - a[1]).slice(0, 3)
        return NextResponse.json({
          answer: `District analysis: ${top3.map(([name, count]) => `${name} (${count} cases)`).join(', ')}. Total ${DEMO_DISTRICTS.length} districts monitored. ${activeCases} cases currently active across all districts.`
        })
      }

      const repeatCount = DEMO_SUSPECTS.filter(s => s.is_repeat_offender).length
      return NextResponse.json({
        answer: `CrimeSight AI is monitoring ${totalCases} FIRs across ${DEMO_DISTRICTS.length} Karnataka districts. ${activeCases} cases are under active investigation. ${repeatCount} repeat offenders flagged. ${DEMO_ARRESTS.length} arrests made, ${DEMO_CHARGESHEETS.length} chargesheets filed. System is operational.`
      })
    }

    return NextResponse.json({ answer: 'Unable to process query. System is initializing — please try again in a moment.' })
  }
}