import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const suspects = await db.suspect.findMany({ select: { ROWID: true, suspect_name: true, case_rowid: true, is_repeat_offender: true } })
    const cases = await db.caseMaster.findMany({ select: { ROWID: true, fir_number: true, crime_type_rowid: true, district_rowid: true } })
    const crimeTypes = await db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } })
    const ctMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))

    // Group suspects by name (same person in multiple cases)
    const byName: Record<string, typeof suspects> = {}
    suspects.forEach(s => { (byName[s.suspect_name] = byName[s.suspect_name] || []).push(s) })

    const nodes: any[] = []
    const edges: any[] = []
    const addedCases = new Set<string>()

    // Multi-case suspects (repeat offenders / connected)
    Object.entries(byName).forEach(([name, sList]) => {
      if (sList.length < 2) return
      const nodeId = `suspect-${sList[0].ROWID}`
      nodes.push({ id: nodeId, name, type: 'suspect', repeat: true, caseCount: sList.length })
      sList.forEach(s => {
        const caseNodeId = `case-${s.case_rowid}`
        if (!addedCases.has(caseNodeId)) {
          const c = cases.find(x => x.ROWID === s.case_rowid)
          addedCases.add(caseNodeId)
          nodes.push({ id: caseNodeId, name: c?.fir_number || s.case_rowid, type: 'case', crimeType: ctMap[c?.crime_type_rowid || ''] })
        }
        edges.push({ source: nodeId, target: caseNodeId })
      })
    })

    // Add some single-case suspects with connections for visual density
    const singleSuspects = suspects.filter(s => !byName[s.suspect_name] || byName[s.suspect_name].length === 1).slice(0, 50)
    singleSuspects.forEach(s => {
      nodes.push({ id: `suspect-${s.ROWID}`, name: s.suspect_name, type: 'suspect', repeat: s.is_repeat_offender })
      edges.push({ source: `suspect-${s.ROWID}`, target: `case-${s.case_rowid}` })
      if (!addedCases.has(`case-${s.case_rowid}`)) {
        const c = cases.find(x => x.ROWID === s.case_rowid)
        addedCases.add(`case-${s.case_rowid}`)
        nodes.push({ id: `case-${s.case_rowid}`, name: c?.fir_number || s.case_rowid, type: 'case', crimeType: ctMap[c?.crime_type_rowid || ''] })
      }
    })

    return NextResponse.json({ nodes, edges, totalNodes: nodes.length, totalEdges: edges.length })
  } catch (error: any) {
    console.error('[GET /api/network/graph]', error)
    return NextResponse.json({ nodes: [], edges: [], totalNodes: 0, totalEdges: 0 })
  }
}