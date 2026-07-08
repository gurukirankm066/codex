'use client'

import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Search,
  Users,
  Link2,
  MapPin,
  AlertTriangle,
  Network,
} from 'lucide-react'
import {
  forceSimulation,
  forceLink,
  forceManyBody,
  forceCenter,
  forceCollide,
} from 'd3-force'
import type { SimulationNodeDatum, SimulationLinkDatum } from 'd3-force'
import {
  DEMO_SUSPECTS,
  DEMO_CASES,
  DEMO_ARRESTS,
  getDemoDistrictName,
  getDemoCrimeTypeName,
} from '@/lib/demo-data'
import type { DemoSuspect, DemoCase } from '@/lib/demo-data'

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

type SubTab = 'graph' | 'networks' | 'repeaters' | 'linked' | 'cross'

interface CrimeCluster {
  crimeType: string
  crimeTypeRowid: string
  suspectCount: number
  caseCount: number
  topSuspects: string[]
}

interface RepeatOffenderRow {
  suspect: DemoSuspect
  crimeTypes: string[]
  districts: string[]
  repeatCount: number
}

interface LinkedCaseEntry {
  suspectName: string
  cases: DemoCase[]
}

interface CrossDistrictEntry {
  suspectName: string
  districts: string[]
  districtCaseCounts: Record<string, number>
  totalCases: number
}

/* ═══════════════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════════════ */

const ARREST_BADGE: Record<string, string> = {
  'Arrested': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Absconding': 'bg-red-500/15 text-red-400 border-red-500/30',
  'Released on Bail': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'In Custody': 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  'Surrendered': 'bg-sky-500/15 text-sky-400 border-sky-500/30',
}

const CRIME_CLUSTER_COLORS: Record<string, string> = {
  'Theft': 'bg-amber-500/20 text-amber-400',
  'Robbery': 'bg-red-500/20 text-red-400',
  'Assault': 'bg-orange-500/20 text-orange-400',
  'Cyber Crime': 'bg-cyan-500/20 text-cyan-400',
  'Fraud': 'bg-violet-500/20 text-violet-400',
  'Murder': 'bg-rose-600/20 text-rose-500',
  'Kidnapping': 'bg-pink-500/20 text-pink-400',
  'Narcotics': 'bg-green-500/20 text-green-400',
  'Burglary': 'bg-purple-500/20 text-purple-400',
  'Vehicle Theft': 'bg-yellow-500/20 text-yellow-400',
}

const SUBTABS: { key: SubTab; label: string; icon: typeof Users }[] = [
  { key: 'graph', label: 'Network Graph', icon: Network },
  { key: 'networks', label: 'Crime Networks', icon: Users },
  { key: 'repeaters', label: 'Repeat Offenders', icon: AlertTriangle },
  { key: 'linked', label: 'Linked Cases', icon: Link2 },
  { key: 'cross', label: 'Cross-District', icon: MapPin },
]

const FADE_UP = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.25 },
}

/* ═══════════════════════════════════════════════════════════════
   DATA COMPUTATION (CLIENT-SIDE)
   ═══════════════════════════════════════════════════════════════ */

function computeCrimeClusters(): CrimeCluster[] {
  const caseMap = new Map<string, DemoCase>()
  for (const c of DEMO_CASES) caseMap.set(c.ROWID, c)

  const clusterMap = new Map<string, { suspects: Set<string>; cases: Set<string> }>()
  for (const s of DEMO_SUSPECTS) {
    const c = caseMap.get(s.case_rowid)
    if (!c) continue
    const ct = c.crime_type_rowid
    if (!clusterMap.has(ct)) clusterMap.set(ct, { suspects: new Set(), cases: new Set() })
    const entry = clusterMap.get(ct)!
    entry.suspects.add(s.suspect_name)
    entry.cases.add(c.ROWID)
  }

  const clusters: CrimeCluster[] = []
  for (const [ctRowid, data] of clusterMap) {
    clusters.push({
      crimeType: getDemoCrimeTypeName(ctRowid),
      crimeTypeRowid: ctRowid,
      suspectCount: data.suspects.size,
      caseCount: data.cases.size,
      topSuspects: Array.from(data.suspects).slice(0, 3),
    })
  }
  return clusters.sort((a, b) => b.caseCount - a.caseCount)
}

function computeRepeatOffenders(): RepeatOffenderRow[] {
  const caseMap = new Map<string, DemoCase>()
  for (const c of DEMO_CASES) caseMap.set(c.ROWID, c)

  const repeatSuspects = DEMO_SUSPECTS.filter(s => s.is_repeat_offender)

  // Group by suspect name to compute repeat count
  const nameMap = new Map<string, DemoSuspect[]>()
  for (const s of repeatSuspects) {
    if (!nameMap.has(s.suspect_name)) nameMap.set(s.suspect_name, [])
    nameMap.get(s.suspect_name)!.push(s)
  }

  const rows: RepeatOffenderRow[] = []
  for (const [name, suspects] of nameMap) {
    const crimeTypes = new Set<string>()
    const districts = new Set<string>()
    for (const s of suspects) {
      const c = caseMap.get(s.case_rowid)
      if (c) {
        crimeTypes.add(getDemoCrimeTypeName(c.crime_type_rowid))
        districts.add(getDemoDistrictName(c.district_rowid))
      }
    }
    rows.push({
      suspect: suspects[0],
      crimeTypes: Array.from(crimeTypes),
      districts: Array.from(districts),
      repeatCount: suspects.length,
    })
  }
  return rows.sort((a, b) => b.repeatCount - a.repeatCount)
}

function computeLinkedCases(): LinkedCaseEntry[] {
  const caseMap = new Map<string, DemoCase>()
  for (const c of DEMO_CASES) caseMap.set(c.ROWID, c)

  const nameCasesMap = new Map<string, DemoCase[]>()
  for (const s of DEMO_SUSPECTS) {
    const c = caseMap.get(s.case_rowid)
    if (!c) continue
    if (!nameCasesMap.has(s.suspect_name)) nameCasesMap.set(s.suspect_name, [])
    nameCasesMap.get(s.suspect_name)!.push(c)
  }

  const entries: LinkedCaseEntry[] = []
  for (const [name, cases] of nameCasesMap) {
    if (cases.length < 2) continue
    // Deduplicate by case ROWID
    const uniqueCases = new Map<string, DemoCase>()
    for (const c of cases) uniqueCases.set(c.ROWID, c)
    const deduped = Array.from(uniqueCases.values())
    if (deduped.length < 2) continue
    entries.push({ suspectName: name, cases: deduped })
  }
  return entries.sort((a, b) => b.cases.length - a.cases.length)
}

function computeCrossDistrict(): CrossDistrictEntry[] {
  const caseMap = new Map<string, DemoCase>()
  for (const c of DEMO_CASES) caseMap.set(c.ROWID, c)

  const nameDistrictMap = new Map<string, Map<string, number>>()
  for (const s of DEMO_SUSPECTS) {
    const c = caseMap.get(s.case_rowid)
    if (!c) continue
    const distName = getDemoDistrictName(c.district_rowid)
    if (!nameDistrictMap.has(s.suspect_name)) nameDistrictMap.set(s.suspect_name, new Map())
    const dm = nameDistrictMap.get(s.suspect_name)!
    dm.set(distName, (dm.get(distName) ?? 0) + 1)
  }

  const entries: CrossDistrictEntry[] = []
  for (const [name, distMap] of nameDistrictMap) {
    if (distMap.size < 2) continue
    const districts = Array.from(distMap.keys())
    const districtCaseCounts: Record<string, number> = {}
    let totalCases = 0
    for (const [d, count] of distMap) {
      districtCaseCounts[d] = count
      totalCases += count
    }
    entries.push({ suspectName: name, districts, districtCaseCounts, totalCases })
  }
  return entries.sort((a, b) => b.districts.length - a.districts.length)
}

/* ═══════════════════════════════════════════════════════════════
   NETWORK GRAPH — Force-Directed SVG Visualisation
   ═══════════════════════════════════════════════════════════════ */

type NodeType = 'suspect' | 'crimeType' | 'district'

type LinkType = 'suspect-crime' | 'suspect-district' | 'shared-case'

interface GraphNode extends SimulationNodeDatum {
  id: string
  type: NodeType
  label: string
  color: string
  size: number
  arrestStatus?: string
  crimeTypes?: string[]
  district?: string
  linkedCases?: number
}

interface GraphLink extends SimulationLinkDatum<GraphNode> {
  source: GraphNode | string
  target: GraphNode | string
  type: LinkType
}

const ARREST_NODE_COLORS: Record<string, string> = {
  'Absconding': '#ef4444',
  'Arrested': '#10b981',
  'Released on Bail': '#f59e0b',
  'In Custody': '#3b82f6',
  'Surrendered': '#64748b',
}

const SEVERITY_COLORS: Record<string, string> = {
  'Murder': '#dc2626',
  'Attempt to Murder': '#dc2626',
  'Rape': '#e11d48',
  'Dowry Death': '#e11d48',
  'Human Trafficking': '#be185d',
  'Kidnapping': '#f97316',
  'Robbery': '#f97316',
  'Narcotics': '#8b5cf6',
  'Arms Act': '#a855f7',
  'Rioting': '#ea580c',
  'Assault': '#d97706',
  'Cyber Crime': '#06b6d4',
  'Fraud': '#7c3aed',
  'Cheating': '#a78bfa',
  'Theft': '#eab308',
  'Burglary': '#ca8a04',
  'Vehicle Theft': '#eab308',
  'Chain Snatching': '#f59e0b',
  'Excise': '#78716c',
  'Road Accident': '#6b7280',
  'Others': '#9ca3af',
}

function getSeverityColor(crimeType: string): string {
  return SEVERITY_COLORS[crimeType] ?? '#9ca3af'
}

const DISTRICT_NODE_COLOR = '#38bdf8'

function computeGraphData(): { nodes: GraphNode[]; links: GraphLink[] } {
  const caseMap = new Map<string, DemoCase>()
  for (const c of DEMO_CASES) caseMap.set(c.ROWID, c)

  // Build suspect → unique crime types and districts
  const suspectCrimes = new Map<string, Set<string>>()
  const suspectDistricts = new Map<string, Set<string>>()
  const suspectCaseCount = new Map<string, number>()
  const suspectArrestStatus = new Map<string, string>()

  for (const s of DEMO_SUSPECTS) {
    const c = caseMap.get(s.case_rowid)
    if (!c) continue
    const ctName = getDemoCrimeTypeName(c.crime_type_rowid)
    const distName = getDemoDistrictName(c.district_rowid)

    if (!suspectCrimes.has(s.suspect_name)) suspectCrimes.set(s.suspect_name, new Set())
    suspectCrimes.get(s.suspect_name)!.add(ctName)

    if (!suspectDistricts.has(s.suspect_name)) suspectDistricts.set(s.suspect_name, new Set())
    suspectDistricts.get(s.suspect_name)!.add(distName)

    suspectCaseCount.set(s.suspect_name, (suspectCaseCount.get(s.suspect_name) ?? 0) + 1)
    suspectArrestStatus.set(s.suspect_name, s.arrest_status)
  }

  // Collect unique crime types and districts
  const allCrimeTypes = new Set<string>()
  const allDistricts = new Set<string>()
  for (const cts of suspectCrimes.values()) for (const ct of cts) allCrimeTypes.add(ct)
  for (const ds of suspectDistricts.values()) for (const d of ds) allDistricts.add(d)

  const nodes: GraphNode[] = []
  const links: GraphLink[] = []
  const nodeMap = new Map<string, GraphNode>()

  const getOrAddNode = (id: string, type: NodeType, label: string, color: string, size: number, extra?: Partial<GraphNode>): GraphNode => {
    if (nodeMap.has(id)) return nodeMap.get(id)!
    const node: GraphNode = {
      id,
      type,
      label,
      color,
      size,
      x: undefined as unknown as number,
      y: undefined as unknown as number,
      fx: undefined as unknown as number,
      fy: undefined as unknown as number,
      vx: 0,
      vy: 0,
      index: nodes.length,
      ...extra,
    }
    nodes.push(node)
    nodeMap.set(id, node)
    return node
  }

  // Add crime type nodes
  for (const ct of allCrimeTypes) {
    getOrAddNode(`ct-${ct}`, 'crimeType', ct, getSeverityColor(ct), 8)
  }

  // Add district nodes
  for (const d of allDistricts) {
    getOrAddNode(`dist-${d}`, 'district', d, DISTRICT_NODE_COLOR, 10)
  }

  // Add suspect nodes and their links
  for (const [name, crimeTypes] of suspectCrimes) {
    const caseCount = suspectCaseCount.get(name) ?? 1
    const arrestStatus = suspectArrestStatus.get(name) ?? 'Unknown'
    const nodeColor = ARREST_NODE_COLORS[arrestStatus] ?? '#64748b'
    const size = Math.max(6, Math.min(20, 6 + caseCount * 2.5))
    const districts = suspectDistricts.get(name)

    const suspectNode = getOrAddNode(`s-${name}`, 'suspect', name, nodeColor, size, {
      arrestStatus,
      crimeTypes: Array.from(crimeTypes),
      district: districts ? Array.from(districts)[0] : undefined,
      linkedCases: caseCount,
    })

    // Suspect → Crime type links
    for (const ct of crimeTypes) {
      links.push({
        source: suspectNode.id,
        target: `ct-${ct}`,
        type: 'suspect-crime',
      })
    }

    // Suspect → District links
    if (districts) {
      for (const d of districts) {
        links.push({
          source: suspectNode.id,
          target: `dist-${d}`,
          type: 'suspect-district',
        })
      }
    }
  }

  // Shared case links: suspects who share the same case
  const caseSuspects = new Map<string, string[]>()
  for (const s of DEMO_SUSPECTS) {
    if (!caseSuspects.has(s.case_rowid)) caseSuspects.set(s.case_rowid, [])
    const arr = caseSuspects.get(s.case_rowid)!
    if (!arr.includes(s.suspect_name)) arr.push(s.suspect_name)
  }

  const sharedCasePairs = new Set<string>()
  for (const [, names] of caseSuspects) {
    for (let i = 0; i < names.length; i++) {
      for (let j = i + 1; j < names.length; j++) {
        const a = names[i]
        const b = names[j]
        const pairKey = [a, b].sort().join('|||')
        if (!sharedCasePairs.has(pairKey)) {
          sharedCasePairs.add(pairKey)
          links.push({
            source: `s-${a}`,
            target: `s-${b}`,
            type: 'shared-case',
          })
        }
      }
    }
  }

  return { nodes, links }
}

function NetworkGraphPanel() {
  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const nodesRef = useRef<GraphNode[]>([])
  const linksRef = useRef<GraphLink[]>([])
  const simRef = useRef<ReturnType<typeof forceSimulation<GraphNode>> | null>(null)
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 })
  const transformRef = useRef({ x: 0, y: 0, k: 1 })
  const [tick, setTick] = useState(0)
  const [hoveredNode, setHoveredNode] = useState<GraphNode | null>(null)
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 })
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null)
  const dragRef = useRef<{ nodeId: string | null; startX: number; startY: number; moved: boolean }>({
    nodeId: null,
    startX: 0,
    startY: 0,
    moved: false,
  })

  const { nodes, links } = useMemo(() => computeGraphData(), [])

  useEffect(() => {
    nodesRef.current = nodes
    linksRef.current = links

    const sim = forceSimulation<GraphNode>(nodes)
      .force(
        'link',
        forceLink<GraphNode, GraphLink>(links)
          .id(d => d.id)
          .distance(d => {
            if (d.type === 'shared-case') return 60
            return 120
          })
          .strength(d => {
            if (d.type === 'shared-case') return 0.6
            if (d.type === 'suspect-district') return 0.1
            return 0.3
          })
      )
      .force('charge', forceManyBody().strength(-200))
      .force('center', forceCenter(500, 250))
      .force('collide', forceCollide<GraphNode>().radius(d => d.size + 4))
      .alphaDecay(0.02)

    sim.on('tick', () => setTick(t => t + 1))

    simRef.current = sim

    return () => {
      sim.stop()
    }
  }, [nodes, links])

  const updateTransform = useCallback((next: { x: number; y: number; k: number }) => {
    transformRef.current = next
    setTransform(next)
  }, [])

  // Zoom & pan handlers
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault()
    const t = transformRef.current
    const scale = e.deltaY > 0 ? 0.9 : 1.1
    const newK = Math.max(0.2, Math.min(4, t.k * scale))
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
    const mx = e.clientX - rect.left
    const my = e.clientY - rect.top
    updateTransform({
      x: mx - (mx - t.x) * (newK / t.k),
      y: my - (my - t.y) * (newK / t.k),
      k: newK,
    })
  }, [updateTransform])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if ((e.target as Element).closest('.graph-node')) return
    setSelectedNode(null)
    dragRef.current = { nodeId: '__pan__', startX: e.clientX, startY: e.clientY, moved: false }
    const onMove = (ev: MouseEvent) => {
      dragRef.current.moved = true
      const dx = ev.clientX - dragRef.current.startX
      const dy = ev.clientY - dragRef.current.startY
      const cur = transformRef.current
      updateTransform({ x: cur.x + dx, y: cur.y + dy, k: cur.k })
      dragRef.current.startX = ev.clientX
      dragRef.current.startY = ev.clientY
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [])

  // Drag node handler
  const handleNodeMouseDown = useCallback((nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    dragRef.current = { nodeId, startX: e.clientX, startY: e.clientY, moved: false }
    const sim = simRef.current
    const node = nodesRef.current.find(n => n.id === nodeId)
    if (sim && node) {
      node.fx = node.x
      node.fy = node.y
      sim.alphaTarget(0.3).restart()
    }
    const onMove = (ev: MouseEvent) => {
      dragRef.current.moved = true
      const dx = (ev.clientX - dragRef.current.startX) / transformRef.current.k
      const dy = (ev.clientY - dragRef.current.startY) / transformRef.current.k
      if (node) {
        node.fx = (node.fx ?? node.x) + dx
        node.fy = (node.fy ?? node.y) + dy
      }
      dragRef.current.startX = ev.clientX
      dragRef.current.startY = ev.clientY
      sim?.alpha(0.3).restart()
    }
    const onUp = () => {
      if (node) {
        node.fx = undefined as unknown as number
        node.fy = undefined as unknown as number
      }
      sim?.alphaTarget(0)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [])

  const handleNodeClick = useCallback((node: GraphNode) => {
    if (dragRef.current.moved) return
    if (selectedNode?.id === node.id) {
      setSelectedNode(null)
    } else {
      setSelectedNode(node)
    }
  }, [selectedNode])

  // Determine highlighted set
  const highlightedIds = useMemo(() => {
    if (!selectedNode) return null
    const ids = new Set<string>([selectedNode.id])
    for (const l of links) {
      const sId = (typeof l.source === 'string' ? l.source : (l.source as GraphNode).id)
      const tId = (typeof l.target === 'string' ? l.target : (l.target as GraphNode).id)
      if (sId === selectedNode.id) ids.add(tId)
      if (tId === selectedNode.id) ids.add(sId)
    }
    return ids
  }, [selectedNode, links])

  const dimmed = selectedNode !== null

  const tooltipStyle: React.CSSProperties = {
    position: 'absolute',
    pointerEvents: 'none',
    zIndex: 50,
    transition: 'opacity 0.15s',
    opacity: hoveredNode ? 1 : 0,
    left: mousePos.x + 14,
    top: mousePos.y + 14,
  }

  return (
    <div>
      <div className="section-header flex items-center gap-2">
        <Network className="w-3.5 h-3.5 text-emerald-500" />
        Force-Directed Network Graph
      </div>
      <div ref={containerRef} className="glass-card p-4 relative" style={{ height: 540 }}>
        <svg
          ref={svgRef}
          className="w-full h-full cursor-grab active:cursor-grabbing"
          viewBox="0 0 1000 500"
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={e => {
            const rect = e.currentTarget.getBoundingClientRect()
            setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top })
          }}
          style={{ background: '#0a0f1a', borderRadius: 8 }}
        >
          <defs>
            <filter id="glow">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g transform={`translate(${transform.x},${transform.y}) scale(${transform.k})`}>
            {/* Edges */}
            {links.map((link, i) => {
              const s = link.source as GraphNode
              const tgt = link.target as GraphNode
              const isHighlighted = selectedNode && (
                (s.id === selectedNode.id || tgt.id === selectedNode.id) &&
                link.type === 'shared-case'
              )
              const isNormalHighlighted = selectedNode && (
                s.id === selectedNode.id || tgt.id === selectedNode.id
              )
              const isDimmed = dimmed && !isNormalHighlighted

              let stroke = 'rgba(255,255,255,0.1)'
              let strokeWidth = 1
              let strokeDasharray = 'none'
              let opacity = isDimmed ? 0.03 : 1

              if (link.type === 'shared-case') {
                stroke = isHighlighted ? 'rgba(16,185,129,0.7)' : 'rgba(16,185,129,0.12)'
                strokeWidth = isHighlighted ? 2.5 : 1.5
              } else if (link.type === 'suspect-district') {
                stroke = 'rgba(255,255,255,0.08)'
                strokeDasharray = '4 3'
                strokeWidth = 0.8
              } else {
                if (isNormalHighlighted) {
                  stroke = 'rgba(255,255,255,0.4)'
                  strokeWidth = 1.2
                }
              }

              return (
                <line
                  key={`link-${i}`}
                  x1={s.x ?? 0}
                  y1={s.y ?? 0}
                  x2={tgt.x ?? 0}
                  y2={tgt.y ?? 0}
                  stroke={stroke}
                  strokeWidth={strokeWidth / transform.k}
                  strokeDasharray={strokeDasharray !== 'none' ? `${4 / transform.k} ${3 / transform.k}` : 'none'}
                  opacity={opacity}
                />
              )
            })}

            {/* Nodes */}
            {nodes.map(node => {
              const isSelected = selectedNode?.id === node.id
              const isHovered = hoveredNode?.id === node.id
              const isRelated = highlightedIds?.has(node.id)
              const isDimmed = dimmed && !isRelated
              const opacity = isDimmed ? 0.12 : 1
              const glowOpacity = isHovered || isSelected ? 0.6 : 0.3

              if (node.type === 'suspect') {
                return (
                  <g
                    key={node.id}
                    className="graph-node"
                    transform={`translate(${node.x ?? 0},${node.y ?? 0})`}
                    opacity={opacity}
                    onMouseDown={e => handleNodeMouseDown(node.id, e)}
                    onMouseEnter={() => setHoveredNode(node)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onClick={() => handleNodeClick(node)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      r={node.size}
                      fill={node.color}
                      fillOpacity={isSelected ? 0.9 : 0.7}
                      stroke={isSelected ? '#fff' : node.color}
                      strokeWidth={isSelected ? 2.5 / transform.k : 1 / transform.k}
                      filter={isSelected || isHovered ? 'url(#glow)' : undefined}
                    />
                    <text
                      y={node.size + 12}
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize={9 / transform.k}
                      fontFamily="system-ui, sans-serif"
                      style={{ pointerEvents: 'none' }}
                    >
                      {node.label.length > 18 ? node.label.slice(0, 16) + '…' : node.label}
                    </text>
                  </g>
                )
              }

              if (node.type === 'crimeType') {
                const w = Math.max(40, node.label.length * 7 + 16)
                const h = 22
                return (
                  <g
                    key={node.id}
                    className="graph-node"
                    transform={`translate(${node.x ?? 0},${node.y ?? 0})`}
                    opacity={opacity}
                    onMouseDown={e => handleNodeMouseDown(node.id, e)}
                    onMouseEnter={() => setHoveredNode(node)}
                    onMouseLeave={() => setHoveredNode(null)}
                    onClick={() => handleNodeClick(node)}
                    style={{ cursor: 'pointer' }}
                  >
                    <rect
                      x={-w / 2}
                      y={-h / 2}
                      width={w}
                      height={h}
                      rx={6}
                      ry={6}
                      fill={node.color}
                      fillOpacity={isSelected ? 0.35 : 0.2}
                      stroke={node.color}
                      strokeWidth={isSelected ? 2 / transform.k : 0.8 / transform.k}
                      strokeOpacity={isSelected ? 1 : 0.6}
                    />
                    <text
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={node.color}
                      fontSize={9 / transform.k}
                      fontFamily="system-ui, sans-serif"
                      fontWeight={600}
                      style={{ pointerEvents: 'none' }}
                    >
                      {node.label}
                    </text>
                  </g>
                )
              }

              // District node — diamond shape
              const r = node.size
              return (
                <g
                  key={node.id}
                  className="graph-node"
                  transform={`translate(${node.x ?? 0},${node.y ?? 0})`}
                  opacity={opacity}
                  onMouseDown={e => handleNodeMouseDown(node.id, e)}
                  onMouseEnter={() => setHoveredNode(node)}
                  onMouseLeave={() => setHoveredNode(null)}
                  onClick={() => handleNodeClick(node)}
                  style={{ cursor: 'pointer' }}
                >
                  <polygon
                    points={`0,${-r} ${r},0 0,${r} ${-r},0`}
                    fill={node.color}
                    fillOpacity={isSelected ? 0.35 : 0.2}
                    stroke={node.color}
                    strokeWidth={isSelected ? 2 / transform.k : 0.8 / transform.k}
                    strokeOpacity={isSelected ? 1 : 0.5}
                  />
                  <text
                    y={r + 11}
                    textAnchor="middle"
                    fill={node.color}
                    fontSize={8 / transform.k}
                    fontFamily="system-ui, sans-serif"
                    fontWeight={500}
                    style={{ pointerEvents: 'none' }}
                  >
                    {node.label.length > 14 ? node.label.slice(0, 12) + '…' : node.label}
                  </text>
                </g>
              )
            })}
          </g>
        </svg>

        {/* Tooltip */}
        <div
          style={tooltipStyle}
          className="glass-card p-3 text-xs space-y-1.5"
        >
          {hoveredNode && (
            <>
              <div className="flex items-center gap-2">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full flex-shrink-0"
                  style={{ backgroundColor: hoveredNode.color }}
                />
                <span className="font-semibold text-foreground">{hoveredNode.label}</span>
              </div>
              {hoveredNode.type === 'suspect' && (
                <>
                  <div className="text-muted-foreground">
                    Status:{' '}
                    <span style={{ color: hoveredNode.color }} className="font-medium">
                      {hoveredNode.arrestStatus}
                    </span>
                  </div>
                  <div className="text-muted-foreground">
                    Linked cases: <span className="text-foreground font-medium tabular-nums">{hoveredNode.linkedCases}</span>
                  </div>
                  {hoveredNode.crimeTypes && hoveredNode.crimeTypes.length > 0 && (
                    <div className="text-muted-foreground">
                      Crime types: <span className="text-foreground">{hoveredNode.crimeTypes.join(', ')}</span>
                    </div>
                  )}
                  {hoveredNode.district && (
                    <div className="text-muted-foreground">
                      District: <span className="text-foreground">{hoveredNode.district}</span>
                    </div>
                  )}
                </>
              )}
              {hoveredNode.type === 'crimeType' && (
                <div className="text-muted-foreground">Crime Type Node</div>
              )}
              {hoveredNode.type === 'district' && (
                <div className="text-muted-foreground">District Node</div>
              )}
            </>
          )}
        </div>

        {/* Legend */}
        <div className="absolute bottom-6 left-6 glass-card p-3 text-[10px] space-y-2 pointer-events-none">
          <div className="font-semibold text-foreground text-[11px] uppercase tracking-wider mb-1">Legend</div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <span className="inline-block w-3 h-3 rounded-full" style={{ backgroundColor: '#94a3b8' }} />
              <span className="text-muted-foreground">Suspect (by arrest status)</span>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 ml-5">
              {Object.entries(ARREST_NODE_COLORS).map(([status, color]) => (
                <div key={status} className="flex items-center gap-1">
                  <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-muted-foreground/70">{status}</span>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-4 h-2.5 rounded" style={{ backgroundColor: '#a855f7', opacity: 0.5 }} />
              <span className="text-muted-foreground">Crime Type (by severity)</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="inline-block w-3 h-3 rotate-45" style={{ backgroundColor: DISTRICT_NODE_COLOR, opacity: 0.5, borderRadius: 1 }} />
              <span className="text-muted-foreground">District</span>
            </div>
            <div className="border-t border-white/[0.06] pt-1.5 mt-1 flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="inline-block w-5 h-px bg-white/20" />
                <span className="text-muted-foreground">Suspect → Crime Type</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-5 h-px bg-white/10" style={{ borderTop: '1px dashed rgba(255,255,255,0.3)' }} />
                <span className="text-muted-foreground">Suspect → District</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block w-5 h-0.5 bg-emerald-500/50" />
                <span className="text-muted-foreground">Shared Case Link</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   SUB-TAB COMPONENTS
   ═══════════════════════════════════════════════════════════════ */

// ── 1. Crime Networks ────────────────────────────────────────────────────────

function CrimeNetworksPanel({ clusters }: { clusters: CrimeCluster[] }) {
  const maxCases = Math.max(...clusters.map(c => c.caseCount), 1)

  return (
    <div>
      <div className="section-header flex items-center gap-2">
        <Users className="w-3.5 h-3.5 text-emerald-500" />
        Crime Type Clusters
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto custom-scrollbar pr-1">
        {clusters.map((cluster, i) => {
          const pct = Math.round((cluster.caseCount / maxCases) * 100)
          const colorClass = CRIME_CLUSTER_COLORS[cluster.crimeType] ?? 'bg-slate-500/20 text-slate-400'

          return (
            <motion.div
              key={cluster.crimeTypeRowid}
              {...FADE_UP}
              transition={{ duration: 0.25, delay: i * 0.04 }}
              className="glass-card p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <Badge variant="outline" className={colorClass}>
                  {cluster.crimeType}
                </Badge>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                  {cluster.caseCount} {cluster.caseCount === 1 ? 'case' : 'cases'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-2xl font-bold text-foreground tabular-nums">
                  {cluster.suspectCount}
                </span>
                <span className="text-xs text-muted-foreground">suspects linked</span>
              </div>
              {/* Progress bar */}
              <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mb-3">
                <motion.div
                  className="h-full rounded-full bg-emerald-500/60"
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.6, delay: i * 0.04 + 0.15 }}
                />
              </div>
              {/* Top suspects */}
              {cluster.topSuspects.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {cluster.topSuspects.map(name => (
                    <span key={name} className="text-[11px] text-muted-foreground bg-white/[0.03] px-1.5 py-0.5 rounded">
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          )
        })}
      </div>
      {clusters.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-8">No cluster data available.</p>
      )}
    </div>
  )
}

// ── 2. Repeat Offenders ──────────────────────────────────────────────────────

function RepeatOffendersPanel({ offenders }: { offenders: RepeatOffenderRow[] }) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return offenders
    return offenders.filter(o =>
      o.suspect.suspect_name.toLowerCase().includes(q) ||
      o.crimeTypes.some(ct => ct.toLowerCase().includes(q)) ||
      o.districts.some(d => d.toLowerCase().includes(q))
    )
  }, [offenders, search])

  return (
    <div>
      <div className="section-header flex items-center gap-2">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
        Flagged Repeat Offenders
      </div>

      {/* Search */}
      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, crime type, or district..."
          className="pl-9 h-9 bg-white/[0.03] border-white/[0.06] text-sm placeholder:text-muted-foreground/60"
        />
      </div>

      {/* Table */}
      <div className="max-h-96 overflow-y-auto custom-scrollbar">
        <table className="table-dossier w-full">
          <thead className="sticky top-0 z-10">
            <tr className="bg-[#0a0f1a]">
              <th className="text-left rounded-tl-lg">Suspect</th>
              <th className="text-left">Crime Types</th>
              <th className="text-left">Districts</th>
              <th className="text-center">Status</th>
              <th className="text-center rounded-tr-lg">Repeat</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => (
              <motion.tr
                key={row.suspect.ROWID}
                {...FADE_UP}
                transition={{ duration: 0.2, delay: i * 0.03 }}
                className="cursor-default"
              >
                <td>
                  <div className="font-medium text-foreground text-sm">{row.suspect.suspect_name}</div>
                  <div className="text-[11px] text-muted-foreground">{row.suspect.age}y · {row.suspect.gender}</div>
                </td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    {row.crimeTypes.slice(0, 3).map(ct => (
                      <Badge key={ct} variant="outline" className="text-[11px] px-1.5 py-0 bg-white/[0.03] border-white/[0.06] text-slate-300">
                        {ct}
                      </Badge>
                    ))}
                    {row.crimeTypes.length > 3 && (
                      <span className="text-[11px] text-muted-foreground self-center">+{row.crimeTypes.length - 3}</span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    {row.districts.slice(0, 2).map(d => (
                      <span key={d} className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                        <MapPin className="w-2.5 h-2.5" />{d}
                      </span>
                    ))}
                    {row.districts.length > 2 && (
                      <span className="text-[11px] text-muted-foreground">+{row.districts.length - 2}</span>
                    )}
                  </div>
                </td>
                <td className="text-center">
                  <Badge variant="outline" className={`text-[11px] ${ARREST_BADGE[row.suspect.arrest_status] ?? 'bg-slate-500/15 text-slate-400 border-slate-500/30'}`}>
                    {row.suspect.arrest_status}
                  </Badge>
                </td>
                <td className="text-center">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-500/15 text-red-400 text-xs font-bold tabular-nums">
                    {row.repeatCount}
                  </span>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No repeat offenders match your search.</p>
        )}
      </div>
    </div>
  )
}

// ── 3. Linked Cases ──────────────────────────────────────────────────────────

function LinkedCasesPanel({ entries }: { entries: LinkedCaseEntry[] }) {
  return (
    <div>
      <div className="section-header flex items-center gap-2">
        <Link2 className="w-3.5 h-3.5 text-cyan-500" />
        Suspects Connecting Multiple Cases
      </div>
      <div className="max-h-96 overflow-y-auto custom-scrollbar pr-1 space-y-3">
        {entries.map((entry, i) => (
          <motion.div
            key={entry.suspectName}
            {...FADE_UP}
            transition={{ duration: 0.25, delay: i * 0.04 }}
            className="glass-card p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-cyan-500/15 flex items-center justify-center flex-shrink-0">
                  <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{entry.suspectName}</p>
                  <p className="text-[11px] text-muted-foreground">{entry.cases.length} cases linked</p>
                </div>
              </div>
            </div>

            {/* Visual link indicator */}
            <div className="flex items-center gap-1.5 mb-3">
              {entry.cases.map((c, ci) => (
                <div key={c.ROWID} className="flex items-center gap-1.5">
                  {ci > 0 && (
                    <div className="w-4 h-px bg-emerald-500/40 flex-shrink-0" />
                  )}
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 rounded bg-white/[0.04] flex items-center justify-center">
                      <span className="text-[10px] font-mono text-muted-foreground">{ci + 1}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* FIR badges */}
            <div className="flex flex-wrap gap-1.5">
              {entry.cases.map(c => (
                <Badge
                  key={c.ROWID}
                  variant="outline"
                  className="text-[11px] font-mono px-2 py-0.5 bg-white/[0.03] border-white/[0.06] text-slate-300"
                >
                  {c.fir_number}
                  <span className="ml-1.5 text-muted-foreground/60">
                    {getDemoCrimeTypeName(c.crime_type_rowid)}
                  </span>
                </Badge>
              ))}
            </div>
          </motion.div>
        ))}
        {entries.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No linked case data available.</p>
        )}
      </div>
    </div>
  )
}

// ── 4. Cross-District ────────────────────────────────────────────────────────

function CrossDistrictPanel({ entries }: { entries: CrossDistrictEntry[] }) {
  return (
    <div>
      <div className="section-header flex items-center gap-2">
        <MapPin className="w-3.5 h-3.5 text-rose-500" />
        Suspects Operating Across Multiple Districts
      </div>
      <div className="max-h-96 overflow-y-auto custom-scrollbar pr-1 space-y-3">
        {entries.map((entry, i) => (
          <motion.div
            key={entry.suspectName}
            {...FADE_UP}
            transition={{ duration: 0.25, delay: i * 0.04 }}
            className="glass-card p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-rose-500/15 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{entry.suspectName}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {entry.districts.length} districts · {entry.totalCases} {entry.totalCases === 1 ? 'case' : 'cases'}
                  </p>
                </div>
              </div>
              <Badge variant="outline" className="text-[11px] bg-rose-500/10 text-rose-400 border-rose-500/20">
                {entry.districts.length} districts
              </Badge>
            </div>

            {/* District connection visual */}
            <div className="flex items-center gap-1 mb-3 overflow-x-auto pb-1">
              {entry.districts.map((district, di) => (
                <div key={district} className="flex items-center gap-1">
                  {di > 0 && (
                    <svg width="20" height="12" viewBox="0 0 20 12" className="flex-shrink-0 text-emerald-500/40">
                      <line x1="0" y1="6" x2="14" y2="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" />
                      <polygon points="14,3 20,6 14,9" fill="currentColor" />
                    </svg>
                  )}
                  <div className="flex flex-col items-center bg-white/[0.03] rounded-lg px-2.5 py-1.5 min-w-0">
                    <MapPin className="w-3 h-3 text-emerald-500/60 mb-0.5" />
                    <span className="text-[11px] text-foreground whitespace-nowrap">{district}</span>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {entry.districtCaseCounts[district]} {entry.districtCaseCounts[district] === 1 ? 'case' : 'cases'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
        {entries.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No cross-district suspects found.</p>
        )}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function NetworkTab() {
  const [activeTab, setActiveTab] = useState<SubTab>('graph')

  // Compute all data once
  const clusters = useMemo(() => computeCrimeClusters(), [])
  const repeatOffenders = useMemo(() => computeRepeatOffenders(), [])
  const linkedCases = useMemo(() => computeLinkedCases(), [])
  const crossDistrict = useMemo(() => computeCrossDistrict(), [])

  // Summary stats for the header
  const stats = useMemo(() => ({
    totalClusters: clusters.length,
    repeatCount: repeatOffenders.length,
    linkedCount: linkedCases.length,
    crossDistrictCount: crossDistrict.length,
  }), [clusters, repeatOffenders, linkedCases, crossDistrict])

  return (
    <div className="space-y-5">
      {/* Summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Crime Clusters', value: stats.totalClusters, color: 'text-emerald-400' },
          { label: 'Repeat Offenders', value: stats.repeatCount, color: 'text-amber-400' },
          { label: 'Linked Suspects', value: stats.linkedCount, color: 'text-cyan-400' },
          { label: 'Cross-District', value: stats.crossDistrictCount, color: 'text-rose-400' },
        ].map(s => (
          <div key={s.label} className="glass-card p-3 text-center">
            <p className={`text-xl font-bold tabular-nums ${s.color}`}>{s.value}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Sub-tab button group */}
      <div className="flex flex-wrap gap-1.5 bg-white/[0.02] border border-white/[0.06] rounded-lg p-1.5">
        {SUBTABS.map(tab => {
          const Icon = tab.icon
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`
                flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium transition-all duration-150
                ${isActive
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm shadow-emerald-500/5'
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/[0.03] border border-transparent'
                }
              `}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {activeTab === 'graph' && <NetworkGraphPanel />}
        {activeTab === 'networks' && <CrimeNetworksPanel clusters={clusters} />}
        {activeTab === 'repeaters' && <RepeatOffendersPanel offenders={repeatOffenders} />}
        {activeTab === 'linked' && <LinkedCasesPanel entries={linkedCases} />}
        {activeTab === 'cross' && <CrossDistrictPanel entries={crossDistrict} />}
      </motion.div>
    </div>
  )
}