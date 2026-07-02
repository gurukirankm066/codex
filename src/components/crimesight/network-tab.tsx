'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Network, Users, Link2, AlertTriangle, User, FileText, X, ZoomIn, ZoomOut, Maximize2, RotateCcw, Crosshair, Activity, Shield, Radio, Target, RefreshCw } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide, type Simulation, type SimulationNodeDatum, type SimulationLinkDatum } from 'd3-force'

interface GraphNode {
  id: string; name: string; type: string; repeat?: boolean
  caseCount?: number; crimeType?: string
  x?: number; y?: number; fx?: number | null; fy?: number | null
}
interface GraphEdge { source: string | GraphNode; target: string | GraphNode }
interface RepeatOffender {
  name: string; age: string; gender: string; occupation: string
  address: string; caseCount: number; cases: { fir: string; crimeType: string; district: string; status: string }[]
}

interface SimNode extends SimulationNodeDatum, GraphNode {
  _sim?: boolean
}
interface SimLink extends SimulationLinkDatum<SimNode> {
  _sim?: boolean
}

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
  const dragRef = useRef<{ node: SimNode | null; startX: number; startY: number; dragging: boolean }>({ node: null, startX: 0, startY: 0, dragging: false })
  const timeRef = useRef(0)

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

  // Drawing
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
      timeRef.current = Date.now() / 1000

      const { x: tx, y: ty, k } = transform
      ctx.save()
      ctx.translate(tx, ty)
      ctx.scale(k, k)

      // Hex dot grid background
      const gridSize = 30
      const hexH = gridSize * Math.sqrt(3)
      for (let row = -1; row < rect.height / hexH + 2; row++) {
        for (let col = -1; col < rect.width / gridSize + 2; col++) {
          const offsetX = row % 2 === 0 ? 0 : gridSize / 2
          const gx = col * gridSize + offsetX - (tx % gridSize)
          const gy = row * hexH - (ty % hexH)
          ctx.beginPath()
          ctx.arc(gx / k, gy / k, 0.4, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(16,185,129,0.04)'
          ctx.fill()
        }
      }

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

      const time = timeRef.current

      // Edges
      links.forEach(l => {
        const s = l.source as SimNode
        const t = l.target as SimNode
        if (!s.x || !t.x) return
        const isActive = (hoveredNode || selectedNode) &&
          (connectedIds.has(s.id) && connectedIds.has(t.id))
        const dimmed = (hoveredNode || selectedNode) && !isActive

        ctx.beginPath()
        ctx.moveTo(s.x, s.y)
        ctx.lineTo(t.x, t.y)
        if (dimmed) {
          ctx.strokeStyle = 'rgba(255,255,255,0.015)'
          ctx.lineWidth = 0.3
          ctx.setLineDash([])
        } else if (isActive) {
          ctx.strokeStyle = 'rgba(16,185,129,0.5)'
          ctx.lineWidth = 1.5
          ctx.setLineDash([])
          // Glow behind edge
          ctx.shadowColor = 'rgba(16,185,129,0.3)'
          ctx.shadowBlur = 6
        } else {
          ctx.strokeStyle = 'rgba(16,185,129,0.06)'
          ctx.lineWidth = 0.5
          ctx.setLineDash([4, 4])
        }
        ctx.stroke()
        ctx.shadowBlur = 0
        ctx.setLineDash([])

        // Data flow particles on active edges
        if (isActive) {
          for (let i = 0; i < 3; i++) {
            const pt = ((time * 0.4 + i * 0.33) % 1)
            const px = s.x + (t.x - s.x) * pt
            const py = s.y + (t.y - s.y) * pt
            const pAlpha = Math.sin(pt * Math.PI) * 0.9
            ctx.beginPath()
            ctx.arc(px, py, 1.8, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(16,185,129,${pAlpha})`
            ctx.shadowColor = 'rgba(16,185,129,0.6)'
            ctx.shadowBlur = 4
            ctx.fill()
            ctx.shadowBlur = 0
          }
        }
      })

      // Nodes
      nodes.forEach(n => {
        if (!n.x || !n.y) return
        const isHovered = hoveredNode === n.id
        const isSelected = selectedNode?.id === n.id
        const dimmed = (hoveredNode || selectedNode) && !connectedIds.has(n.id)
        const alpha = dimmed ? 0.05 : 1

        if (n.type === 'suspect') {
          const r = n.repeat ? 12 : 6

          // Repeat offender: pulsing sonar rings
          if (n.repeat && !dimmed) {
            for (let ring = 0; ring < 3; ring++) {
              const phase = ((time * 0.6 + ring * 0.33) % 1)
              const ringR = r + phase * 20
              const ringAlpha = (1 - phase) * 0.25
              ctx.beginPath()
              ctx.arc(n.x, n.y, ringR, 0, Math.PI * 2)
              ctx.strokeStyle = `rgba(245,158,11,${ringAlpha})`
              ctx.lineWidth = 1.2
              ctx.stroke()
            }
            // Threat score arc
            const maxCases = Math.max(...nodes.filter(nd => nd.repeat).map(nd => nd.caseCount || 0), 1)
            const arcAngle = ((n.caseCount || 0) / maxCases) * Math.PI * 1.5
            ctx.beginPath()
            ctx.arc(n.x, n.y, r + 4, -Math.PI / 2, -Math.PI / 2 + arcAngle)
            ctx.strokeStyle = 'rgba(239,68,68,0.6)'
            ctx.lineWidth = 2
            ctx.lineCap = 'round'
            ctx.stroke()
            ctx.lineCap = 'butt'
          }

          // Selection: rotating dashed ring
          if (isSelected && !dimmed) {
            ctx.save()
            ctx.translate(n.x, n.y)
            ctx.rotate(time * 0.8)
            ctx.beginPath()
            ctx.arc(0, 0, r + 6, 0, Math.PI * 2)
            ctx.strokeStyle = n.repeat ? 'rgba(245,158,11,0.7)' : 'rgba(34,211,238,0.7)'
            ctx.lineWidth = 1.5
            ctx.setLineDash([6, 4])
            ctx.stroke()
            ctx.setLineDash([])
            ctx.restore()

            // Crosshair targeting reticle
            const chLen = r + 18
            ctx.strokeStyle = `${n.repeat ? 'rgba(245,158,11,0.2)' : 'rgba(34,211,238,0.2)'}`
            ctx.lineWidth = 0.5
            // Horizontal
            ctx.beginPath(); ctx.moveTo(n.x - chLen, n.y); ctx.lineTo(n.x - r - 8, n.y); ctx.stroke()
            ctx.beginPath(); ctx.moveTo(n.x + r + 8, n.y); ctx.lineTo(n.x + chLen, n.y); ctx.stroke()
            // Vertical
            ctx.beginPath(); ctx.moveTo(n.x, n.y - chLen); ctx.lineTo(n.x, n.y - r - 8); ctx.stroke()
            ctx.beginPath(); ctx.moveTo(n.x, n.y + r + 8); ctx.lineTo(n.x, n.y + chLen); ctx.stroke()
          }

          // Hover ring
          if (isHovered && !dimmed) {
            ctx.beginPath()
            ctx.arc(n.x, n.y, r + 4, 0, Math.PI * 2)
            ctx.strokeStyle = n.repeat ? 'rgba(245,158,11,0.6)' : 'rgba(34,211,238,0.6)'
            ctx.lineWidth = 1.2
            ctx.shadowColor = n.repeat ? 'rgba(245,158,11,0.4)' : 'rgba(34,211,238,0.4)'
            ctx.shadowBlur = 8
            ctx.stroke()
            ctx.shadowBlur = 0
          }

          // Main circle
          ctx.beginPath()
          ctx.arc(n.x, n.y, r, 0, Math.PI * 2)
          if (n.repeat) {
            const grad = ctx.createRadialGradient(n.x - 2, n.y - 2, 0, n.x, n.y, r)
            grad.addColorStop(0, dimmed ? `rgba(245,158,11,${0.06})` : 'rgba(251,191,36,0.9)')
            grad.addColorStop(1, dimmed ? `rgba(245,158,11,${0.03})` : 'rgba(245,158,11,0.6)')
            ctx.fillStyle = grad
          } else {
            ctx.fillStyle = dimmed ? `rgba(34,211,238,${0.05})` : 'rgba(34,211,238,0.55)'
          }
          ctx.fill()
          ctx.strokeStyle = dimmed ? 'transparent' : n.repeat ? 'rgba(245,158,11,0.9)' : 'rgba(34,211,238,0.75)'
          ctx.lineWidth = n.repeat ? 2 : 1
          ctx.stroke()

          // Inner bright core for repeat
          if (n.repeat && !dimmed) {
            ctx.beginPath()
            ctx.arc(n.x, n.y, 3, 0, Math.PI * 2)
            ctx.fillStyle = 'rgba(255,255,255,0.8)'
            ctx.fill()
          }

          // Repeat label
          if (n.repeat && !dimmed && !isHovered && !isSelected) {
            ctx.font = '6px monospace'
            ctx.fillStyle = 'rgba(245,158,11,0.6)'
            ctx.textAlign = 'center'
            ctx.fillText('REPEAT', n.x, n.y + r + 10)
          }

        } else if (n.type === 'case') {
          const s = 5
          ctx.save()
          ctx.translate(n.x, n.y)
          ctx.rotate(Math.PI / 4)
          if (dimmed) {
            ctx.fillStyle = 'rgba(16,185,129,0.04)'
          } else {
            const grad = ctx.createLinearGradient(-s, -s, s, s)
            grad.addColorStop(0, 'rgba(16,185,129,0.6)')
            grad.addColorStop(1, 'rgba(16,185,129,0.3)')
            ctx.fillStyle = grad
          }
          ctx.fillRect(-s, -s, s * 2, s * 2)
          if (!dimmed) {
            ctx.strokeStyle = 'rgba(16,185,129,0.8)'
            ctx.lineWidth = 0.8
            ctx.strokeRect(-s, -s, s * 2, s * 2)
          }
          ctx.restore()
        }

        // Labels
        if ((isHovered || isSelected || (n.repeat && !dimmed)) && !dimmed) {
          ctx.font = '9px monospace'
          const label = n.name.length > 22 ? n.name.slice(0, 20) + '…' : n.name
          const metrics = ctx.measureText(label)
          const lw = metrics.width + 12
          const lh = 32
          const ly = n.y - (n.type === 'suspect' ? (n.repeat ? 20 : 14) : 12) - lh - 4
          const lx = n.x - lw / 2

          // Glassmorphism tooltip
          ctx.fillStyle = 'rgba(3,7,18,0.92)'
          ctx.beginPath()
          if (ctx.roundRect) {
            ctx.roundRect(lx, ly, lw, lh, 3)
          } else {
            ctx.rect(lx, ly, lw, lh)
          }
          ctx.fill()
          ctx.strokeStyle = n.repeat ? 'rgba(245,158,11,0.25)' : 'rgba(16,185,129,0.25)'
          ctx.lineWidth = 0.8
          ctx.stroke()

          // Top accent line
          ctx.fillStyle = n.repeat ? 'rgba(245,158,11,0.6)' : 'rgba(16,185,129,0.6)'
          ctx.fillRect(lx, ly, lw, 1.5)

          ctx.fillStyle = n.repeat ? 'rgba(245,158,11,0.95)' : 'rgba(255,255,255,0.9)'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillText(label, n.x, ly + 10)

          // Sub info
          if (n.caseCount) {
            ctx.font = '7px monospace'
            ctx.fillStyle = 'rgba(148,163,184,0.5)'
            ctx.fillText(`${n.caseCount} cases`, n.x, ly + 22)
          }
        }
      })

      ctx.restore()
      drawRef.current = requestAnimationFrame(draw)
    }
    drawRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(drawRef.current)
  }, [nodes, links, hoveredNode, selectedNode, transform, loading])

  // Mouse interactions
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
      const r = n.type === 'suspect' ? (n.repeat ? 15 : 10) : 8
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

  return (
    <div className="flex flex-col lg:flex-row gap-3">
      {/* ─── GRAPH CANVAS ─── */}
      <div className="flex-1 min-w-0">
        <div
          ref={containerRef}
          className="glow-card hud-corners rounded-xl overflow-hidden relative h-[400px] lg:h-[500px]"
          style={{ background: '#050a12' }}
        >
          {/* Error state */}
          {error && !loading && nodes.length === 0 && (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-20 gap-3">
              <Network className="size-8 text-slate-600" />
              <span className="text-slate-500 text-xs">{error}</span>
              <Button variant="ghost" size="sm" onClick={() => window.location.reload()}
                className="text-emerald-400 text-[10px] hover:bg-emerald-500/10">
                <RefreshCw className="size-3 mr-1" /> Retry
              </Button>
            </div>
          )}
          {/* Loading state */}
          {loading && !error && (
            <div className="absolute inset-0 flex items-center justify-center z-20">
              <div className="flex items-center gap-2 text-slate-500 text-xs">
                <div className="w-3 h-3 border-2 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
                Loading network graph...
              </div>
            </div>
          )}
          {/* HUD Overlays */}
          <div className="absolute top-3 left-4 z-10 pointer-events-none">
            <span className="text-[9px] font-semibold tracking-[0.3em] text-emerald-400/40 uppercase">Network Intelligence</span>
          </div>
          <div className="absolute top-3 right-4 z-10 pointer-events-none font-mono text-[9px] tracking-wider text-slate-600">
            NODES: {nodes.length} &nbsp;|&nbsp; LINKS: {links.length} &nbsp;|&nbsp; REPEAT: {totalRepeat}
          </div>

          {/* Legend */}
          <div className="absolute bottom-3 left-4 z-10 flex items-center gap-5 pointer-events-none">
            <div className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-400/70" />
              <span className="text-[8px] tracking-wider text-slate-500">SUSPECT</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-amber-400 ring-2 ring-amber-400/20 relative">
                <div className="absolute inset-0 rounded-full bg-amber-400/20 animate-ping" />
              </div>
              <span className="text-[8px] tracking-wider text-slate-500">REPEAT OFFENDER</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-sm bg-emerald-400/70 rotate-45" />
              <span className="text-[8px] tracking-wider text-slate-500">CASE</span>
            </div>
          </div>

          {/* Controls */}
          <div className="absolute top-3 right-56 z-10 flex items-center gap-1">
            <button onClick={zoomIn} className="w-7 h-7 rounded-md bg-black/60 border border-white/[0.06] flex items-center justify-center text-slate-500 hover:text-emerald-400 hover:border-emerald-500/20 transition-colors backdrop-blur-sm" title="Zoom In"><ZoomIn className="size-3" /></button>
            <button onClick={zoomOut} className="w-7 h-7 rounded-md bg-black/60 border border-white/[0.06] flex items-center justify-center text-slate-500 hover:text-emerald-400 hover:border-emerald-500/20 transition-colors backdrop-blur-sm" title="Zoom Out"><ZoomOut className="size-3" /></button>
            <button onClick={focusRepeat} className="w-7 h-7 rounded-md bg-black/60 border border-white/[0.06] flex items-center justify-center text-slate-500 hover:text-emerald-400 hover:border-emerald-500/20 transition-colors backdrop-blur-sm" title="Focus Repeat"><Target className="size-3" /></button>
            <button onClick={resetView} className="w-7 h-7 rounded-md bg-black/60 border border-white/[0.06] flex items-center justify-center text-slate-500 hover:text-emerald-400 hover:border-emerald-500/20 transition-colors backdrop-blur-sm" title="Reset"><RotateCcw className="size-3" /></button>
            <button onClick={fitView} className="w-7 h-7 rounded-md bg-black/60 border border-white/[0.06] flex items-center justify-center text-slate-500 hover:text-emerald-400 hover:border-emerald-500/20 transition-colors backdrop-blur-sm" title="Fit"><Maximize2 className="size-3" /></button>
          </div>

          {/* Canvas */}
          <canvas
            ref={canvasRef}
            className="w-full h-full"
            style={{ background: 'radial-gradient(ellipse at center, rgba(16,185,129,0.015) 0%, transparent 70%)' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onDoubleClick={handleDblClick}
          />

          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#050a12]/90">
              <div className="flex flex-col items-center gap-4">
                <div className="relative">
                  <div className="w-14 h-14 rounded-full border-2 border-emerald-500/20 border-t-emerald-400 animate-spin" />
                  <div className="absolute inset-3 rounded-full border border-emerald-500/10 border-b-cyan-400/40 animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
                  <Network className="size-4 text-emerald-400 absolute inset-0 m-auto" />
                </div>
                <span className="text-[10px] tracking-[0.25em] text-slate-500 uppercase font-semibold">Mapping network topology...</span>
                <div className="flex gap-1 mt-1">
                  {[0.4, 0.7, 1, 0.7, 0.4].map((w, i) => (
                    <motion.div
                      key={i}
                      className="h-4 bg-emerald-500/20 rounded-sm"
                      animate={{ width: [4, w * 24, 4] }}
                      transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.12 }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ─── RIGHT PANEL ─── */}
      <div className="w-full lg:w-80 xl:w-[340px] shrink-0 flex flex-col gap-3">
        {/* Network Overview */}
        <div className="glow-card rounded-xl p-4">
          <h3 className="text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase mb-3 flex items-center gap-2">
            <Activity className="size-3.5 text-emerald-400" />
            Target Analysis
          </h3>
          <div className="space-y-2">
            {[
              { label: 'Suspects', value: totalSuspects, icon: Users, color: 'text-cyan-400', border: 'border-l-cyan-500/40' },
              { label: 'Connections', value: links.length, icon: Link2, color: 'text-emerald-400', border: 'border-l-emerald-500/40' },
              { label: 'Repeat Off.', value: totalRepeat, icon: AlertTriangle, color: 'text-amber-400', border: 'border-l-amber-500/40' },
              { label: 'Case Files', value: totalCases, icon: FileText, color: 'text-emerald-300', border: 'border-l-emerald-300/40' },
            ].map(s => (
              <div key={s.label} className={`flex items-center gap-3 px-3 py-2 rounded-md bg-white/[0.02] border-l-2 ${s.border} transition-colors hover:bg-white/[0.04]`}>
                <s.icon className={`size-3.5 ${s.color}`} />
                <span className="text-[10px] tracking-wider text-slate-500 flex-1">{s.label}</span>
                <span className={`text-sm font-bold tabular-nums ${s.color} counter-glow`}>{s.value}</span>
              </div>
            ))}
          </div>

          {/* Network Stats */}
          <div className="mt-3 pt-3 border-t border-white/[0.04] grid grid-cols-2 gap-2">
            {[
              { label: 'AVG LINKS', value: avgConnections },
              { label: 'TOP NODE', value: mostConnected.name.length > 12 ? mostConnected.name.slice(0, 10) + '…' : mostConnected.name },
            ].map(s => (
              <div key={s.label} className="px-2 py-1.5 rounded bg-white/[0.015]">
                <p className="text-[8px] tracking-[0.15em] text-slate-600 font-semibold">{s.label}</p>
                <p className="text-[11px] font-mono text-slate-400 mt-0.5 truncate">{s.value}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Selected Target Dossier */}
        <AnimatePresence>
          {selectedNode && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="glow-card hud-corners rounded-xl overflow-hidden"
            >
              <div className={`flex items-center justify-between px-4 py-2.5 border-b border-white/[0.04] ${selectedNode.repeat ? 'bg-amber-500/5' : selectedNode.type === 'suspect' ? 'bg-cyan-500/5' : 'bg-emerald-500/5'}`}>
                <div className="flex items-center gap-2">
                  {selectedNode.type === 'suspect'
                    ? <User className={`size-3 ${selectedNode.repeat ? 'text-amber-400' : 'text-cyan-400'}`} />
                    : <FileText className="size-3 text-emerald-400" />
                  }
                  <span className="text-[9px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                    {selectedNode.repeat ? '⚠ REPEAT OFFENDER' : selectedNode.type === 'suspect' ? 'SUSPECT DOSSIER' : 'CASE FILE'}
                  </span>
                </div>
                <button onClick={() => setSelectedNode(null)} className="text-slate-600 hover:text-white transition-colors"><X className="size-3" /></button>
              </div>
              <div className="p-4 space-y-3">
                <div>
                  <p className="text-sm font-bold text-white leading-tight">{selectedNode.name}</p>
                  <div className="h-px mt-2 bg-gradient-to-r from-emerald-500/30 via-emerald-500/10 to-transparent" />
                </div>
                <div className="space-y-2 text-[10px]">
                  {selectedNode.repeat && (
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 w-16 tracking-wider">THREAT</span>
                      <Badge className="text-[8px] bg-red-500/15 text-red-400 border-red-500/30 px-1.5 shadow-[0_0_8px_rgba(239,68,68,0.15)]">
                        HIGH — REPEAT
                      </Badge>
                    </div>
                  )}
                  {selectedNode.caseCount && (
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 w-16 tracking-wider">CASES</span>
                      <span className="font-mono text-emerald-400 font-bold text-sm">{selectedNode.caseCount}</span>
                    </div>
                  )}
                  {selectedNode.crimeType && (
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500 w-16 tracking-wider">TYPE</span>
                      <Badge className="text-[8px] bg-cyan-500/10 text-cyan-400 border-cyan-500/20 px-1.5">{selectedNode.crimeType}</Badge>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <span className="text-slate-500 w-16 tracking-wider">NODE ID</span>
                    <span className="font-mono text-slate-600 text-[9px]">{selectedNode.id.slice(-10)}</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Repeat Offenders List */}
        <div className="glow-card rounded-xl overflow-hidden flex flex-col max-h-[400px]">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.04] shrink-0">
            <div className="relative">
              <div className="w-2 h-2 rounded-full bg-amber-400" />
              <div className="absolute inset-0 w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            </div>
            <span className="text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">Repeat Offenders</span>
            <Badge className="ml-auto text-[9px] bg-amber-500/10 text-amber-400 border-amber-500/20 px-1.5">{repeatOffenders.length}</Badge>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-2.5 space-y-1.5">
            {repeatOffenders.slice(0, 12).map((offender, i) => {
              const maxCount = Math.max(...repeatOffenders.map(o => o.caseCount), 1)
              const threatPct = (offender.caseCount / maxCount) * 100
              return (
                <motion.div
                  key={offender.name + i}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04, duration: 0.3 }}
                  className="rounded-lg p-2.5 cursor-pointer border-l-2 border-l-amber-500/40 bg-white/[0.01] hover:bg-white/[0.03] transition-all group"
                  onClick={() => {
                    const n = nodes.find(nd => nd.name === offender.name && nd.repeat)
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
                  }}
                >
                  <div className="flex items-start justify-between mb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <AlertTriangle className="size-3 text-amber-400/60 shrink-0" />
                      <span className="text-[11px] font-semibold text-white truncate">{offender.name}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <span className="text-sm font-bold tabular-nums text-amber-400 counter-glow">{offender.caseCount}</span>
                      <span className="text-[8px] text-slate-600">cases</span>
                    </div>
                  </div>
                  {/* Mini progress bar */}
                  <div className="h-1 rounded-full bg-white/[0.03] overflow-hidden mb-1.5">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-500/60 to-red-500/40"
                      style={{ width: `${threatPct}%`, transition: 'width 0.6s ease' }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] text-slate-600">
                      {offender.age}{offender.gender ? `, ${offender.gender}` : ''}{offender.occupation ? ` · ${offender.occupation}` : ''}
                    </span>
                    {offender.cases?.[0]?.status && (
                      <Badge className={`text-[7px] px-1 py-0 ${offender.cases[0].status === 'Arrested' || offender.cases[0].status === 'Closed' ? 'bg-emerald-500/10 text-emerald-400/70 border-emerald-500/15' : 'bg-red-500/10 text-red-400/70 border-red-500/15'}`}>
                        {offender.cases[0].status}
                      </Badge>
                    )}
                  </div>
                  {offender.cases?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {[...new Set(offender.cases.map(c => c.crimeType).filter(Boolean))].slice(0, 3).map(ct => (
                        <span key={ct} className="text-[7px] px-1.5 py-0.5 rounded bg-red-500/8 text-red-400/60 border border-red-500/10">{ct}</span>
                      ))}
                    </div>
                  )}
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}