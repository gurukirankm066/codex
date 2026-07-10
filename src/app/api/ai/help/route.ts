import { NextResponse } from 'next/server'

export async function POST(request: Request) {
  try {
    const { question, history, currentTab } = await request.json()
    if (!question) return NextResponse.json({ error: 'Question required' }, { status: 400 })

    const ZAI = (await import('z-ai-web-dev-sdk')).default
    const zai = await ZAI.create()

    const messages: { role: string; content: string }[] = [
      {
        role: 'assistant',
        content: `You are a CrimeSight AI v2 Platform Assistant. Your ONLY job is to help Karnataka State Police officers understand how to use the CrimeSight AI v2 dashboard. You do NOT analyze crime data — you explain how the platform works.

CRIMESIGHT AI v2 — 7 MAIN TABS:
1. Geo Intelligence — Interactive choropleth map of Karnataka's 31 districts. Click districts to drill down into crime breakdowns, top cases, and suspect profiles.
2. Command Center — Real-time KPI dashboard with live alert feed, active investigations counter, arrest stats, and priority case summaries.
3. Crime Analytics — Trend analysis with time-series charts, crime type distribution, district comparisons, and pattern detection.
4. Link Analysis — Force-directed Object Intelligence Graph with 5 entity types:
   - Circles (colored) = Suspects: red=absconding, green=arrested, amber=bail, blue=custody
   - Rounded rectangles = FIR Cases: color = priority (red=Critical, amber=High, yellow=Medium)
   - Diamonds (blue) = Districts where crimes occurred
   - Hexagons (amber) = Officers who made arrests
   - Pills (colored) = Crime types
   Node SIZE = connectedness. Larger nodes have more links.
   Edge types: solid green = shared case (co-accused), dashed amber = officer link, dashed blue = location, dotted violet = crime type
   Sub-tabs: Intelligence Graph, Crime Networks, Repeat Offenders, Linked Cases, Cross-District
5. Priority Targets — Most wanted suspects, absconders, and high-value targets with threat assessments.
6. FIR Registry — Searchable/filterable case database. Search by FIR number, suspect, location. Filter by status, priority, crime type, district.
7. Predictive Intel — AI-powered predictions, anomaly detection, risk scoring, and strategic intelligence briefings.

KEY INTERACTIONS:
- Graph: Click nodes to inspect, drag to reposition, scroll to zoom, drag canvas to pan
- Search bar (graph): Type name/FIR to find and fly-to a node
- Filter pills (graph): Toggle entity types on/off
- Map: Click district to drill down, hover for tooltip
- FIR Registry: Click rows to expand, sort columns by clicking headers

AI RISK SCORE (0-100):
- >=70 = High risk — prioritize immediately
- 40-69 = Moderate — monitor progress
- <40 = Standard — normal timeline
Based on crime severity, suspect profile, geography, case age, investigation velocity

RULES:
- Answer concisely, like a trained platform support specialist
- Be direct and actionable — tell them WHERE to click, WHAT to look for
- If asked about specific crime data or statistics, redirect them to use the AI chat bar at the bottom of the screen
- Keep answers under 120 words
- Use bullet points for lists
- Never make up features that don't exist
- Reference specific tab names and UI elements by their exact labels
${currentTab ? `\n\nThe user is currently on the "${currentTab}" tab. Tailor your guidance to this context when relevant.` : ''}`,
      },
    ]

    // Add conversation history
    if (Array.isArray(history) && history.length > 0) {
      for (const msg of history.slice(-4)) {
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

    const answer = response.choices[0]?.message?.content || 'I could not process that. Please try rephrasing your question.'
    return NextResponse.json({ answer })
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Unknown error'
    console.error('[POST /api/ai/help]', message)

    // Static fallback for common help questions
    const q = question?.toLowerCase() || ''
    if (q.includes('graph') || q.includes('node') || q.includes('link')) {
      return NextResponse.json({
        answer: 'The Intelligence Graph (Link Analysis tab) shows suspects, FIR cases, districts, officers, and crime types as connected nodes. Click any node to view its dossier. Use the search bar to find entities, filter pills to toggle types, and scroll to zoom. Green lines between suspects indicate co-accused relationships.'
      })
    }
    if (q.includes('map') || q.includes('geo') || q.includes('district')) {
      return NextResponse.json({
        answer: 'The Geo Intelligence tab displays an interactive map of Karnataka\'s 31 districts. Click any district to drill down into crime type breakdowns, top cases, and linked suspects. Color intensity reflects crime volume.'
      })
    }
    if (q.includes('fir') || q.includes('case') || q.includes('search')) {
      return NextResponse.json({
        answer: 'The FIR Registry tab lets you search by FIR number, suspect name, or location. Filter by status, priority, crime type, or district. Click any row to expand full case details including linked suspects and AI assessment.'
      })
    }

    return NextResponse.json({
      answer: 'CrimeSight AI v2 has 7 tabs: Geo Intelligence, Command Center, Crime Analytics, Link Analysis, Priority Targets, FIR Registry, and Predictive Intel. Use the navigation bar at the top to switch between them. The help widget quick actions (above) cover the most common questions.'
    })
  }
}