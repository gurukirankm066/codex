'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow
} from '@/components/ui/table'
import {
  Network, Users, Link2, AlertTriangle, FileText, X,
  ZoomIn, ZoomOut, Maximize2, RotateCcw, Target, RefreshCw,
  CircleDot, Lightbulb, Hash
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide,
  type Simulation, type SimulationNodeDatum, type SimulationLinkDatum
} from 'd3-force'

// ── Data Interfaces (unchanged) ──────────────────────────────────────────

interface GraphNode {
  id: string; name: string; type: string; repeat?: boolean
  caseCount?: number; crimeType?: string
  x?: number; y?: number; fx?: number | null; fy?: number | null
}
interface GraphEdge { source: string | GraphNode; target: string | GraphNode }
interface RepeatOffender {
  name: string; age: string; gender: string; occupation: string
  address: string; caseCount: number
  cases: { fir: string; crimeType: string; district: string; status: string }[]
}

interface SimNode extends SimulationNodeDatum, GraphNode { _sim?: boolean }
interface SimLink extends SimulationLinkDatum<SimNode> { _sim?: boolean }

// ── Component ─────────────────────────────────────────────────────────────

export default function NetworkTab() {
  const [nodes, setNodes] = useState<SimNode[]>([])
  const [links, setLinks] = useState<SimLink[]>([])
  const [repeatOffenders, setRepeatOffenders] = useState<RepeatOffender[]>([])
  const [selectedNode, setSelectedNode] = useState<SimNode | null>(null)
  const [hoveredNode, setHoveredNode] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 })

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const simRef = useRef<Simulation<SimNode, SimLink> | null>(null)
  const drawRef = useRef<number>(0)
  const dragRef = useRef<{
    node: SimNode | null; startX: number; startY: number; dragging: boolean
  }>({ node: null, startX: 0, startY: 0, dragging: false })

  // ── Data Fetching & D3 Simulation (preserved) ──────────────────────────

  useEffect(() => {
    Promise.all([
      fetch('/api/network/graph').then(r => r.json()),
      fetch('/api/network/repeat-offenders').then(r => r.json()),
    ]).then(([graph, offenders]) => {
      const safeGraph = graph && Array.isArray(graph.nodes) ? graph : { nodes: [], edges: [] }
      const n: SimNode[] = safeGraph.nodes.map((nd: GraphNode) => ({ ...nd }))
      const l: SimLink[] = safeGraph.edges.map((e: GraphEdge) => ({ ...e }))
      setNodes(n)
      setLinks(l)
      const offenderList = (offenders as any)?.offenders || (Array.isArray(offenders) ? offenders : [])
      setRepeatOffenders(Array.isArray(offenderList) ? offenderList : [])

      const sim = forceSimulation<SimNode>(n)
        .force('link', forceLink<SimNode, SimLink>(l).id(d => d.id).distance(60))
        .force('charge', forceManyBody().strength(-120))
        .force('center', forceCenter(400, 300))
        .force('collide', forceCollide<SimNode>().radius(d => d.type === 'case' ? 10 : d.repeat ? 18 : 12))
        .alphaDecay(0.02)
      simRef.current = sim
      setLoading(false)
    }).catch((err) => {
      console.error('Network graph load error:', err)
      setError('Failed to load network data')
      setLoading(false)
    })

    return () => { simRef.current?.stop(); cancelAnimationFrame(drawRef.current) }
  }, [])

  // ── Canvas Drawing (clean rewrite) ─────────────────────────────────────

  useEffect(() => {
    if (loading || nodes.length === 0) return
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    const draw = () => {
      const dpr = window.devicePixelRatio || 1
      const rect = container.getBoundingClientRect()
      canvas.width = rect.width * dpr
      canvas.height = rect.height * dpr
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.scale(dpr, dpr)
      ctx.clearRect(0, 0, rect.width, rect.height)

      const { x: tx, y: ty, k } = transform
      ctx.save()
      ctx.translate(tx, ty)
      ctx.scale(k, k)

      // Build connected set for hover/selection highlighting
      const connectedIds = new Set<string>()
      const addConnected = (id: string) => {
        connectedIds.add(id)
        links.forEach(l => {
          const s = typeof l.source === 'string' ? l.source : (l.source as SimNode).id
          const t = typeof l.target === 'string' ? l.target : (l.target as SimNode).id
          if (s === id) connectedIds.add(t)
          if (t === id) connectedIds.add(s)
        })
      }
      if (hoveredNode) addConnected(hoveredNode)
      if (selectedNode) addConnected(selectedNode.id)

      const hasHighlight = !!(hoveredNode || selectedNode)

      // ── Draw Edges ─────────────────────────────────────────────────────
      links.forEach(l => {
        const s = l.source as SimNode
        const t = l.target as SimNode
        if (!s.x || !t.x) return
        const isActive = hasHighlight &&
          connectedIds.has(s.id) && connectedIds.has(t.id)
        const dimmed = hasHighlight && !isActive

        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(t.x, t.y)
        if (dimmed) {
          ctx.strokeStyle = 'rgba(16,185,129,0.03)'
          ctx.lineWidth = 0.5
        } else if (isActive) {
          ctx.strokeStyle = 'rgba(16,185,129,0.6)'
          ctx.lineWidth = 1
        } else {
          ctx.strokeStyle = 'rgba(16,185,129,0.15)'
          ctx.lineWidth = 0.5
        }
        ctx.setLineDash([])
        ctx.stroke()
      })

      // ── Draw Nodes ─────────────────────────────────────────────────────
      nodes.forEach(n => {
        if (!n.x || !n.y) return
        const isHovered = hoveredNode === n.id
        const isSelected = selectedNode?.id === n.id
        const dimmed = hasHighlight && !connectedIds.has(n.id)

        if (n.type === 'suspect') {
          const isRepeat = !!n.repeat
          const r = isRepeat ? 10 : 7

          if (dimmed) {
            // Dimmed: very faint
            ctx.beginPath()
            ctx.arc(n.x, n.y, r, 0, Math.PI * 2)
            ctx.fillStyle = isRepeat ? 'rgba(245,158,11,0.06)' : 'rgba(34,211,238,0.06)'
            ctx.fill()
            return
          }

          // Repeat offender glow ring (single static ring, NOT pulsing)
          if (isRepeat) {
            ctx.beginPath()
            ctx.arc(n.x, n.y, r + 4, 0, Math.PI * 2)
            ctx.strokeStyle = 'rgba(245,158,11,0.25)'
            ctx.lineWidth = 1.5
            ctx.stroke()
          }

          // Selected ring
          if (isSelected) {
            ctx.beginPath()
            ctx.arc(n.x, n.y, r + 3, 0, Math.PI * 2)
            ctx.strokeStyle = isRepeat ? 'rgba(245,158,11,0.7)' : 'rgba(34,211,238,0.7)'
            ctx.lineWidth = 1.5
            ctx.stroke()
          }

          // Hover ring
          if (isHovered && !isSelected) {
            ctx.beginPath()
            ctx.arc(n.x, n.y, r + 2, 0, Math.PI * 2)
            ctx.strokeStyle = isRepeat ? 'rgba(245,158,11,0.5)' : 'rgba(34,211,238,0.5)'
            ctx.lineWidth = 1
            ctx.stroke()
          }

          // Main circle
          ctx.beginPath()
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2)
          ctx.fillStyle = isRepeat ? 'rgba(245,158,11,0.7)' : 'rgba(34,211,238,0.5)'
          ctx.fill()
          ctx.strokeStyle = isRepeat ? 'rgba(245,158,11,0.9)' : 'rgba(255,255,255,0.6)'
          ctx.lineWidth = isRepeat ? 1.5 : 1
          ctx.stroke()

        } else if (n.type === 'case') {
          const s = 5
          if (dimmed) {
            ctx.save()
            ctx.translate(n.x, n.y)
            ctx.fillStyle = 'rgba(16,185,129,0.05)'
            if (ctx.roundRect) {
              ctx.beginPath()
              ctx.roundRect(-s, -s, s * 2, s * 2, 2)
              ctx.fill()
            } else {
              ctx.fillRect(-s, -s, s * 2, s * 2)
            }
            ctx.restore()
            return
          }

          ctx.save()
          ctx.translate(n.x, n.y)
          ctx.fillStyle = 'rgba(16,185,129,0.45)'

          if (ctx.roundRect) {
            ctx.beginPath()
            ctx.roundRect(-s, -s, s * 2, s * 2, 2)
            ctx.fill()
            ctx.strokeStyle = 'rgba(16,185,129,0.8)'
            ctx.lineWidth = 0.8
            ctx.stroke()
          } else {
            ctx.fillRect(-s, -s, s * 2, s * 2)
            ctx.strokeStyle = 'rgba(16,185,129,0.8)'
            ctx.lineWidth = 0.8
            ctx.strokeRect(-s, -s, s * 2, s * 2)
          }

          if (isSelected) {
            ctx.strokeStyle = 'rgba(16,185,129,0.7)'
            ctx.lineWidth = 1.5
            if (ctx.roundRect) {
              ctx.beginPath()
              ctx.roundRect(-s - 2, -s - 2, (s + 2) * 2, (s + 2) * 2, 3)
              ctx.stroke()
            }
          }
          ctx.restore()
        }

        // ── Labels ───────────────────────────────────────────────────────
        if (dimmed) return

        // Always show label for repeat offenders
        // Show on hover/select for others
        const showLabel = n.repeat || isHovered || isSelected
        if (!showLabel) return

        ctx.font = `${n.repeat ? '11' : '10'}px ui-sans-serif, system-ui, sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = n.repeat ? 'rgba(245,158,11,0.9)' : 'rgba(255,255,255,0.85)'

        const label = n.name.length > 20 ? n.name.slice(0, 18) + '…' : n.name
        const labelY = n.y + (n.type === 'suspect' ? (n.repeat ? 18 : 14) : 12)
        ctx.fillText(label, n.x, labelY)
      })

      ctx.restore()
      drawRef.current = requestAnimationFrame(draw)
    }
    drawRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(drawRef.current)
  }, [nodes, links, hoveredNode, selectedNode, transform, loading])

  // ── Mouse Interactions (preserved) ─────────────────────────────────────

  const screenToGraph = useCallback((clientX: number, clientY: number) => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    return {
      x: (clientX - rect.left - transform.x) / transform.k,
      y: (clientY - rect.top - transform.y) / transform.k,
    }
  }, [transform])

  const findNode = useCallback((gx: number, gy: number) => {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i]
      if (!n.x || !n.y) continue
      const r = n.type === 'suspect' ? (n.repeat ? 15 : 12) : 9
      if (Math.hypot(gx - n.x, gy - n.y) < r) return n
    }
    return null
  }, [nodes])

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const { x: gx, y: gy } = screenToGraph(e.clientX, e.clientY)
    const node = findNode(gx, gy)
    dragRef.current = { node, startX: e.clientX, startY: e.clientY, dragging: false }
    if (node) {
      node.fx = node.x
      node.fy = node.y
    }
  }, [screenToGraph, findNode])

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const { x: gx, y: gy } = screenToGraph(e.clientX, e.clientY)
    const { node, startX, startY } = dragRef.current

    if (node) {
      const dist = Math.hypot(e.clientX - startX, e.clientY - startY)
      if (dist > 3) dragRef.current.dragging = true
      if (dragRef.current.dragging) {
        node.fx = gx
        node.fy = gy
        simRef.current?.alpha(0.3).restart()
      }
    } else {
      const dx = e.clientX - startX
      const dy = e.clientY - startY
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        setTransform(t => ({ x: t.x + dx, y: t.y + dy, k: t.k }))
        dragRef.current.startX = e.clientX
        dragRef.current.startY = e.clientY
        dragRef.current.dragging = true
      }
    }

    const hNode = findNode(gx, gy)
    setHoveredNode(hNode?.id ?? null)
    const canvas = canvasRef.current
    if (canvas) canvas.style.cursor = hNode ? 'pointer' : 'grab'
  }, [screenToGraph, findNode])

  const handleMouseUp = useCallback(() => {
    const { node, dragging } = dragRef.current
    if (node && !dragging) {
      setSelectedNode(selectedNode?.id === node.id ? null : node)
    }
    if (node) {
      node.fx = null
      node.fy = null
      simRef.current?.alpha(0.3).restart()
    }
    dragRef.current = { node: null, startX: 0, startY: 0, dragging: false }
  }, [selectedNode])

  // Zoom via scroll wheel
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const handler = (e: WheelEvent) => {
      e.preventDefault()
      const factor = e.deltaY < 0 ? 1.12 : 0.89
      setTransform(t => {
        const newK = Math.max(0.2, Math.min(5, t.k * factor))
        const rect = canvas.getBoundingClientRect()
        const mx = e.clientX - rect.left
        const my = e.clientY - rect.top
        return {
          x: mx - (mx - t.x) * (newK / t.k),
          y: my - (my - t.y) * (newK / t.k),
          k: newK,
        }
      })
    }
    canvas.addEventListener('wheel', handler, { passive: false })
    return () => canvas.removeEventListener('wheel', handler)
  }, [])

  // Double-click to zoom into a node
  const handleDblClick = useCallback((e: React.MouseEvent) => {
    const { x: gx, y: gy } = screenToGraph(e.clientX, e.clientY)
    const node = findNode(gx, gy)
    if (node && node.x && node.y) {
      const container = containerRef.current
      if (!container) return
      const w = container.clientWidth, h = container.clientHeight
      setTransform({
        x: w / 2 - node.x * 1.8,
        y: h / 2 - node.y * 1.8,
        k: 1.8,
      })
      setSelectedNode(node)
    }
  }, [screenToGraph, findNode])

  // ── View Controls ──────────────────────────────────────────────────────

  const resetView = () => setTransform({ x: 0, y: 0, k: 1 })
  const zoomIn = () => setTransform(t => ({ ...t, k: Math.min(5, t.k * 1.3) }))
  const zoomOut = () => setTransform(t => ({ ...t, k: Math.max(0.2, t.k / 1.3) }))
  const fitView = () => {
    if (!nodes.length) return
    const xs = nodes.map(n => n.x ?? 0)
    const ys = nodes.map(n => n.y ?? 0)
    const minX = Math.min(...xs), maxX = Math.max(...xs)
    const minY = Math.min(...ys), maxY = Math.max(...ys)
    const container = containerRef.current
    if (!container) return
    const w = container.clientWidth, h = container.clientHeight
    const rangeX = maxX - minX || 1, rangeY = maxY - minY || 1
    const k = Math.min(w / (rangeX + 120), h / (rangeY + 120))
    setTransform({
      x: w / 2 - ((minX + maxX) / 2) * k,
      y: h / 2 - ((minY + maxY) / 2) * k,
      k: Math.max(0.2, Math.min(3, k)),
    })
  }

  const focusRepeat = () => {
    const repeatNodes = nodes.filter(n => n.repeat && n.x && n.y)
    if (!repeatNodes.length) return
    const xs = repeatNodes.map(n => n.x!)
    const ys = repeatNodes.map(n => n.y!)
    const container = containerRef.current
    if (!container) return
    const w = container.clientWidth, h = container.clientHeight
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2
    setTransform({ x: w / 2 - cx * 2, y: h / 2 - cy * 2, k: 2 })
  }

  // Focus on a specific offender node from the table
  const focusOnOffender = (offenderName: string) => {
    const n = nodes.find(nd => nd.name === offenderName && nd.repeat)
    if (n) {
      setSelectedNode(n)
      if (n.x && n.y) {
        const container = containerRef.current
        if (container) {
          setTransform({
            x: container.clientWidth / 2 - n.x * 1.5,
            y: container.clientHeight / 2 - n.y * 1.5,
            k: 1.5,
          })
        }
      }
    }
  }

  // ── Computed Stats ─────────────────────────────────────────────────────

  const totalRepeat = nodes.filter(n => n.repeat).length
  const totalSuspects = nodes.filter(n => n.type === 'suspect').length
  const totalCases = nodes.filter(n => n.type === 'case').length
  const avgConnections = nodes.length > 0 ? (links.length * 2 / nodes.length).toFixed(1) : '0'

  const mostConnected = nodes.reduce((best, n) => {
    const count = links.filter(l => {
      const s = typeof l.source === 'string' ? l.source : (l.source as SimNode).id
      const t = typeof l.target === 'string' ? l.target : (l.target as SimNode).id
      return s === n.id || t === n.id
    }).length
    return count > (best.count || 0) ? { name: n.name, count } : best
  }, { name: '-', count: 0 })

  // Count isolated suspects (nodes with only 1 link)
  const connectionCountMap = new Map<string, number>()
  nodes.forEach(n => connectionCountMap.set(n.id, 0))
  links.forEach(l => {
    const s = typeof l.source === 'string' ? l.source : (l.source as SimNode).id
    const t = typeof l.target === 'string' ? l.target : (l.target as SimNode).id
    connectionCountMap.set(s, (connectionCountMap.get(s) || 0) + 1)
    connectionCountMap.set(t, (connectionCountMap.get(t) || 0) + 1)
  })
  const isolatedSuspects = nodes.filter(n => n.type === 'suspect' && (connectionCountMap.get(n.id) || 0) <= 1).length

  // Count unique cases repeat offenders span
  const repeatCaseIds = new Set<string>()
  nodes.filter(n => n.repeat).forEach(n => {
    links.forEach(l => {
      const s = typeof l.source === 'string' ? l.source : (l.source as SimNode).id
      const t = typeof l.target === 'string' ? l.target : (l.target as SimNode).id
      if (s === n.id && nodes.find(nd => nd.id === t)?.type === 'case') repeatCaseIds.add(t)
      if (t === n.id && nodes.find(nd => nd.id === s)?.type === 'case') repeatCaseIds.add(s)
    })
  })

  // ── Stat Cards Data ────────────────────────────────────────────────────

  const statCards = [
    { label: 'Total Nodes', value: nodes.length, icon: CircleDot, color: 'text-emerald-400', bgColor: 'bg-emerald-500/10' },
    { label: 'Links', value: links.length, icon: Link2, color: 'text-emerald-400', bgColor: 'bg-emerald-500/10' },
    { label: 'Repeat Offenders', value: totalRepeat, icon: AlertTriangle, color: 'text-amber-400', bgColor: 'bg-amber-500/10' },
    { label: 'Cases', value: totalCases, icon: FileText, color: 'text-emerald-400', bgColor: 'bg-emerald-500/10' },
  ]

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col gap-4">
      {/* ─── Header Row ─────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <Network className="size-5 text-emerald-400" />
            Network Intelligence
          </h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Visualize suspect-case relationships and identify repeat offenders
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={zoomIn}
            className="size-8 text-slate-400 hover:text-emerald-400 hover:bg-white/[0.04] h-8 w-8"
            title="Zoom In"><ZoomIn className="size-4" /></Button>
          <Button variant="ghost" size="icon" onClick={zoomOut}
            className="size-8 text-slate-400 hover:text-emerald-400 hover:bg-white/[0.04] h-8 w-8"
            title="Zoom Out"><ZoomOut className="size-4" /></Button>
          <Button variant="ghost" size="icon" onClick={focusRepeat}
            className="size-8 text-slate-400 hover:text-amber-400 hover:bg-white/[0.04] h-8 w-8"
            title="Focus Repeat Offenders"><Target className="size-4" /></Button>
          <Button variant="ghost" size="icon" onClick={fitView}
            className="size-8 text-slate-400 hover:text-emerald-400 hover:bg-white/[0.04] h-8 w-8"
            title="Fit View"><Maximize2 className="size-4" /></Button>
          <Button variant="ghost" size="icon" onClick={resetView}
            className="size-8 text-slate-400 hover:text-emerald-400 hover:bg-white/[0.04] h-8 w-8"
            title="Reset View"><RotateCcw className="size-4" /></Button>
        </div>
      </div>

      {/* ─── Graph Canvas ───────────────────────────────────────────────── */}
      <div
        ref={containerRef}
        className="relative rounded-xl overflow-hidden border border-white/[0.06] h-[400px] lg:h-[480px]"
        style={{ background: '#050a12' }}
      >
        {/* Error state */}
        {error && !loading && nodes.length === 0 && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20 gap-3">
            <Network className="size-8 text-slate-600" />
            <span className="text-slate-500 text-sm">{error}</span>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}
              className="text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/10 text-sm">
              <RefreshCw className="size-3.5 mr-1.5" /> Retry
            </Button>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-20 bg-[#050a12]">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-emerald-500/20 border-t-emerald-400 rounded-full animate-spin" />
              <span className="text-sm text-slate-500">Loading network data...</span>
            </div>
          </div>
        )}

        {/* Legend */}
        <div className="absolute bottom-3 left-4 z-10 flex items-center gap-5 pointer-events-none">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-cyan-400/80 border border-white/40" />
            <span className="text-xs text-slate-400">Suspect</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded-full bg-amber-400/80 border border-amber-400/40 ring-2 ring-amber-400/20" />
            <span className="text-xs text-slate-400">Repeat Offender</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-sm bg-emerald-400/70" />
            <span className="text-xs text-slate-400">Case</span>
          </div>
        </div>

        {/* Selected Node Info Overlay (top-right of canvas) */}
        <AnimatePresence>
          {selectedNode && (
            <motion.div
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
              className="absolute top-3 right-3 z-10 w-64 rounded-lg border border-white/[0.06] bg-[#0a0f1a]/95 backdrop-blur-sm overflow-hidden"
            >
              <div className={`flex items-center justify-between px-3 py-2 border-b border-white/[0.06] ${
                selectedNode.repeat ? 'bg-amber-500/10' :
                selectedNode.type === 'suspect' ? 'bg-cyan-500/10' : 'bg-emerald-500/10'
              }`}>
                <div className="flex items-center gap-2 min-w-0">
                  {selectedNode.repeat && (
                    <Badge className="text-[10px] bg-amber-500/20 text-amber-400 border-amber-500/30 shrink-0">
                      ⚠ REPEAT OFFENDER
                    </Badge>
                  )}
                  {!selectedNode.repeat && selectedNode.type === 'suspect' && (
                    <Badge className="text-[10px] bg-cyan-500/15 text-cyan-400 border-cyan-500/25 shrink-0">
                      Suspect
                    </Badge>
                  )}
                  {selectedNode.type === 'case' && (
                    <Badge className="text-[10px] bg-emerald-500/15 text-emerald-400 border-emerald-500/25 shrink-0">
                      Case
                    </Badge>
                  )}
                </div>
                <button
                  onClick={() => setSelectedNode(null)}
                  className="text-slate-500 hover:text-white transition-colors ml-2 shrink-0"
                >
                  <X className="size-3.5" />
                </button>
              </div>
              <div className="p-3 space-y-2">
                <p className="text-sm font-semibold text-white truncate">{selectedNode.name}</p>
                <div className="flex items-center gap-4 text-xs">
                  {selectedNode.caseCount != null && (
                    <div className="flex items-center gap-1.5">
                      <FileText className="size-3 text-slate-500" />
                      <span className="text-slate-400">Cases:</span>
                      <span className="font-semibold text-white">{selectedNode.caseCount}</span>
                    </div>
                  )}
                  {selectedNode.crimeType && (
                    <div className="flex items-center gap-1.5 min-w-0">
                      <AlertTriangle className="size-3 text-slate-500 shrink-0" />
                      <span className="text-slate-400 truncate">{selectedNode.crimeType}</span>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Canvas */}
        <canvas
          ref={canvasRef}
          className="w-full h-full"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onDoubleClick={handleDblClick}
        />
      </div>

      {/* ─── Intelligence Stats Row ─────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {statCards.map((s, i) => (
          <motion.div
            key={s.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: loading ? 0 : 0.1 + i * 0.05, duration: 0.3 }}
            className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">{s.label}</span>
              <div className={`p-1.5 rounded-md ${s.bgColor}`}>
                <s.icon className={`size-3.5 ${s.color}`} />
              </div>
            </div>
            <p className={`text-2xl font-bold mt-2 tabular-nums ${s.color}`}>
              {loading ? '—' : s.value}
            </p>
          </motion.div>
        ))}
      </div>

      {/* ─── Bottom Row: Insights + Repeat Offenders ────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Network Insights */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: loading ? 0 : 0.3, duration: 0.3 }}
          className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 lg:col-span-1"
        >
          <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-4">
            <Lightbulb className="size-4 text-emerald-400" />
            Network Insights
          </h3>
          <ul className="space-y-3">
            <li className="flex items-start gap-2.5 text-sm">
              <div className="w-1 h-1 rounded-full bg-emerald-400 mt-2 shrink-0" />
              <span className="text-slate-300">
                Most connected: <span className="text-white font-medium">{mostConnected.name}</span>{' '}
                <span className="text-slate-500">({mostConnected.count} links)</span>
              </span>
            </li>
            <li className="flex items-start gap-2.5 text-sm">
              <div className="w-1 h-1 rounded-full bg-amber-400 mt-2 shrink-0" />
              <span className="text-slate-300">
                <span className="text-white font-medium">{totalRepeat}</span> repeat offenders detected
                across <span className="text-white font-medium">{repeatCaseIds.size}</span> cases
              </span>
            </li>
            <li className="flex items-start gap-2.5 text-sm">
              <div className="w-1 h-1 rounded-full bg-emerald-400 mt-2 shrink-0" />
              <span className="text-slate-300">
                Average connections per node:{' '}
                <span className="text-white font-medium">{avgConnections}</span>
              </span>
            </li>
            <li className="flex items-start gap-2.5 text-sm">
              <div className="w-1 h-1 rounded-full bg-slate-500 mt-2 shrink-0" />
              <span className="text-slate-300">
                <span className="text-white font-medium">{isolatedSuspects}</span> isolated suspects (single case)
              </span>
            </li>
          </ul>
        </motion.div>

        {/* Repeat Offenders Table */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: loading ? 0 : 0.35, duration: 0.3 }}
          className="rounded-lg border border-white/[0.06] bg-white/[0.02] overflow-hidden lg:col-span-2"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-400" />
              Repeat Offenders
            </h3>
            <Badge variant="outline" className="text-xs text-amber-400 border-amber-500/30 bg-amber-500/10">
              {repeatOffenders.length}
            </Badge>
          </div>
          <div className="max-h-64 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-white/[0.04] hover:bg-transparent">
                  <TableHead className="text-slate-500 text-xs font-medium w-8">#</TableHead>
                  <TableHead className="text-slate-500 text-xs font-medium">Name</TableHead>
                  <TableHead className="text-slate-500 text-xs font-medium text-center">Cases</TableHead>
                  <TableHead className="text-slate-500 text-xs font-medium hidden sm:table-cell">Crime Types</TableHead>
                  <TableHead className="text-slate-500 text-xs font-medium text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {repeatOffenders.map((offender, i) => {
                  const uniqueCrimes = [...new Set(offender.cases?.map(c => c.crimeType).filter(Boolean) || [])]
                  const latestStatus = offender.cases?.[0]?.status || 'Unknown'
                  const isActive = latestStatus === 'Active' || latestStatus === 'Open'
                  return (
                    <TableRow
                      key={offender.name + i}
                      className="border-white/[0.04] cursor-pointer hover:bg-white/[0.03] transition-colors"
                      onClick={() => focusOnOffender(offender.name)}
                    >
                      <TableCell className="text-slate-600 text-xs tabular-nums">
                        {i + 1}
                      </TableCell>
                      <TableCell className="text-white text-xs font-medium">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="size-3 text-amber-400/60 shrink-0" />
                          <span className="truncate">{offender.name}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className="text-amber-400 text-xs font-bold tabular-nums">
                          {offender.caseCount}
                        </span>
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {uniqueCrimes.slice(0, 2).map(ct => (
                            <Badge
                              key={ct}
                              variant="outline"
                              className="text-[10px] text-slate-400 border-white/[0.06] bg-white/[0.02] px-1.5"
                            >
                              {ct}
                            </Badge>
                          ))}
                          {uniqueCrimes.length > 2 && (
                            <span className="text-[10px] text-slate-600 self-center">
                              +{uniqueCrimes.length - 2}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge
                          className={`text-[10px] px-2 ${
                            isActive
                              ? 'bg-red-500/15 text-red-400 border-red-500/25'
                              : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/25'
                          }`}
                          variant="outline"
                        >
                          {latestStatus}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </motion.div>
      </div>
    </div>
  )
}