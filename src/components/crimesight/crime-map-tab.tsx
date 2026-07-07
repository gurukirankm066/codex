'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, Users, Gavel, Shield,
  ChevronRight, Clock, X, Flame,
  FileText, Crosshair, Activity
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  DEMO_DISTRICTS, DEMO_CASES, getDemoDistrictName, getDemoCrimeTypeName,
  type DemoCase
} from '@/lib/demo-data'

/* ═══════════════════════════════════════════════════════════════════════
   Types
   ═══════════════════════════════════════════════════════════════════════ */

interface DistrictMapData {
  rowid: string
  name: string
  code: string
  totalCases: number
  activeCases: number
  criticalCases: number
  byType: Record<string, number>
  recentFirs: DemoCase[]
  x: number
  y: number
}

interface StatCard {
  label: string
  value: number
  icon: React.ReactNode
  color: string
  delta: string
  up: boolean
}

interface TooltipData {
  name: string
  cases: number
  active: number
  x: number
  y: number
}

/* ═══════════════════════════════════════════════════════════════════════
   Projection: lat/lng → SVG coordinates
   Karnataka bounds: Lat 11.5–18.0, Lng 74.0–78.5
   ═══════════════════════════════════════════════════════════════════════ */

const MAP_BOUNDS = { latMin: 11.4, latMax: 18.1, lngMin: 73.8, lngMax: 78.6 }
const SVG_W = 720
const SVG_H = 680

function project(latLng: { latitude: string; longitude: string }): { x: number; y: number } {
  const lat = parseFloat(latLng.latitude) || 14.5
  const lng = parseFloat(latLng.longitude) || 76.0
  const x = ((lng - MAP_BOUNDS.lngMin) / (MAP_BOUNDS.lngMax - MAP_BOUNDS.lngMin)) * SVG_W
  const y = ((MAP_BOUNDS.latMax - lat) / (MAP_BOUNDS.latMax - MAP_BOUNDS.latMin)) * SVG_H
  return { x, y }
}

/* ═══════════════════════════════════════════════════════════════════════
   Helpers
   ═══════════════════════════════════════════════════════════════════════ */

function getDistrictColor(cases: number): string {
  if (cases < 5) return 'rgba(16, 185, 129, 0.6)'    // emerald
  if (cases <= 15) return 'rgba(245, 158, 11, 0.6)'   // amber
  return 'rgba(239, 68, 68, 0.6)'                       // red
}

function getDistrictStroke(cases: number): string {
  if (cases < 5) return 'rgba(16, 185, 129, 0.9)'
  if (cases <= 15) return 'rgba(245, 158, 11, 0.9)'
  return 'rgba(239, 68, 68, 0.9)'
}

function getDistrictGlow(cases: number): string {
  if (cases < 5) return 'rgba(16, 185, 129, 0.15)'
  if (cases <= 15) return 'rgba(245, 158, 11, 0.15)'
  return 'rgba(239, 68, 68, 0.2)'
}

function getPriorityBorderColor(priority: string): string {
  if (priority === 'Critical') return 'border-l-red-500'
  if (priority === 'High') return 'border-l-amber-500'
  if (priority === 'Medium') return 'border-l-yellow-500'
  return 'border-l-slate-500'
}

function getPriorityBadgeVariant(priority: string): 'destructive' | 'secondary' | 'outline' {
  if (priority === 'Critical') return 'destructive'
  if (priority === 'High') return 'destructive'
  return 'secondary'
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 60) return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}

/* ═══════════════════════════════════════════════════════════════════════
   Component
   ═══════════════════════════════════════════════════════════════════════ */

export default function CrimeMapTab() {
  const [districts, setDistricts] = useState<DistrictMapData[]>([])
  const [stats, setStats] = useState<StatCard[]>([])
  const [alerts, setAlerts] = useState<DemoCase[]>([])
  const [selected, setSelected] = useState<DistrictMapData | null>(null)
  const [tooltip, setTooltip] = useState<TooltipData | null>(null)
  const [loaded, setLoaded] = useState(false)

  /* ─── Aggregate demo data into district-level view ─── */
  const demoDistricts = useMemo(() => {
    const map = new Map<string, DistrictMapData>()

    // Initialize all districts
    for (const d of DEMO_DISTRICTS) {
      const pos = project(d)
      map.set(d.ROWID, {
        rowid: d.ROWID,
        name: d.district_name,
        code: d.district_code,
        totalCases: 0,
        activeCases: 0,
        criticalCases: 0,
        byType: {},
        recentFirs: [],
        x: pos.x,
        y: pos.y,
      })
    }

    // Aggregate cases
    for (const c of DEMO_CASES) {
      const dist = map.get(c.district_rowid)
      if (!dist) continue
      dist.totalCases++
      if (c.case_status === 'Under Investigation' || c.case_status === 'Open') dist.activeCases++
      if (c.case_priority === 'Critical') dist.criticalCases++
      const ctName = getDemoCrimeTypeName(c.crime_type_rowid)
      dist.byType[ctName] = (dist.byType[ctName] || 0) + 1
      dist.recentFirs.push(c)
    }

    // Sort recent FIRs by date descending, keep top 5
    for (const d of map.values()) {
      d.recentFirs.sort((a, b) =>
        new Date(b.complaint_datetime).getTime() - new Date(a.complaint_datetime).getTime()
      )
      d.recentFirs = d.recentFirs.slice(0, 5)
    }

    return Array.from(map.values())
  }, [])

  /* ─── Compute stats from demo data ─── */
  const demoStats = useMemo((): StatCard[] => {
    const total = DEMO_CASES.length
    const active = DEMO_CASES.filter(c =>
      c.case_status === 'Under Investigation' || c.case_status === 'Open'
    ).length
    const arrests = Math.floor(total * 0.27) // ~27% arrest rate
    const chargesheets = DEMO_CASES.filter(c => c.case_status === 'Charge Sheet Filed').length
    return [
      { label: 'Total Cases', value: total, icon: <FileText className="size-3.5" />, color: 'text-white', delta: '+12.4%', up: true },
      { label: 'Active', value: active, icon: <Activity className="size-3.5" />, color: 'text-amber-400', delta: '-3.1%', up: false },
      { label: 'Arrests', value: arrests, icon: <Users className="size-3.5" />, color: 'text-emerald-400', delta: '+8.7%', up: true },
      { label: 'Chargesheets', value: chargesheets, icon: <Gavel className="size-3.5" />, color: 'text-cyan-400', delta: '+5.2%', up: true },
    ]
  }, [])

  /* ─── Latest 15 alerts sorted by complaint_datetime desc ─── */
  const demoAlerts = useMemo(() => {
    return [...DEMO_CASES]
      .sort((a, b) => new Date(b.complaint_datetime).getTime() - new Date(a.complaint_datetime).getTime())
      .slice(0, 15)
  }, [])

  /* ─── Fetch API data with demo fallback ─── */
  useEffect(() => {
    Promise.all([
      fetch('/api/map/stats').then(r => r.json()).catch(() => null),
      fetch('/api/dashboard').then(r => r.json()).catch(() => null),
    ]).then(([mapRes, dashRes]) => {
      const apiStats = dashRes?.stats
      if (apiStats && typeof apiStats.totalCases === 'number') {
        setStats([
          { label: 'Total Cases', value: apiStats.totalCases, icon: <FileText className="size-3.5" />, color: 'text-white', delta: '+12.4%', up: true },
          { label: 'Active', value: apiStats.activeInvestigations ?? 0, icon: <Activity className="size-3.5" />, color: 'text-amber-400', delta: '-3.1%', up: false },
          { label: 'Arrests', value: apiStats.arrests ?? 0, icon: <Users className="size-3.5" />, color: 'text-emerald-400', delta: '+8.7%', up: true },
          { label: 'Chargesheets', value: apiStats.chargesheets ?? 0, icon: <Gavel className="size-3.5" />, color: 'text-cyan-400', delta: '+5.2%', up: true },
        ])
      } else {
        setStats(demoStats)
      }

      // Use demo districts regardless (we need the SVG positions)
      setDistricts(demoDistricts)
      setAlerts(demoAlerts)
      setLoaded(true)
    })
  }, [])

  /* ─── Determine top 5 districts for pulsing ─── */
  const topDistricts = useMemo(() => {
    return [...districts]
      .sort((a, b) => b.totalCases - a.totalCases)
      .slice(0, 5)
      .map(d => d.rowid)
  }, [districts])

  /* ─── Bubble radius based on case count ─── */
  const getRadius = useCallback((cases: number) => {
    if (cases === 0) return 8
    return Math.max(10, Math.min(38, 10 + Math.sqrt(cases) * 6))
  }, [])

  /* ─── Max cases for progress bar scaling ─── */
  const maxTypeCount = useMemo(() => {
    if (!selected) return 1
    return Math.max(1, ...Object.values(selected.byType))
  }, [selected])

  return (
    <div className="flex h-full min-h-[calc(100vh-9rem)]">
      {/* ═══ Left Sidebar: Live Incidents ═══ */}
      <aside className="w-72 shrink-0 border-r border-white/[0.06] flex flex-col bg-[#060a12]/40">
        <div className="px-4 pt-4 pb-2">
          <div className="section-header">Live Incidents</div>
          <div className="flex items-center gap-2 mt-2 mb-3">
            <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">
              Real-time feed • Last 15 cases
            </span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pb-4 space-y-1.5">
          <AnimatePresence>
            {alerts.map((c, i) => (
              <motion.div
                key={c.ROWID}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.04, duration: 0.25 }}
                className={`glass-card p-2.5 border-l-2 ${getPriorityBorderColor(c.case_priority)} cursor-pointer hover:bg-white/[0.03] transition-colors`}
                onClick={() => {
                  const d = districts.find(dd => dd.rowid === c.district_rowid)
                  if (d) setSelected(d)
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono text-slate-400 truncate">
                      {c.fir_number}
                    </p>
                    <p className="text-[12px] text-white font-medium mt-0.5 truncate">
                      {getDemoCrimeTypeName(c.crime_type_rowid)}
                    </p>
                    <div className="flex items-center gap-1 mt-1">
                      <MapPin className="size-2.5 text-slate-600 shrink-0" />
                      <span className="text-[10px] text-slate-500 truncate">
                        {getDemoDistrictName(c.district_rowid)}
                      </span>
                    </div>
                  </div>
                  <Badge
                    variant={getPriorityBadgeVariant(c.case_priority)}
                    className="shrink-0 h-5 px-1.5 text-[9px] font-bold tracking-wider"
                  >
                    {c.case_priority}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 mt-1.5 text-slate-600">
                  <Clock className="size-2.5" />
                  <span className="text-[10px]">{timeAgo(c.complaint_datetime)}</span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </aside>

      {/* ═══ Main Area ═══ */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        {/* ─── Top Stats Bar ─── */}
        <div className="shrink-0 px-4 pt-3 pb-2">
          <div className="flex items-center gap-2 mb-2.5">
            <Crosshair className="size-3.5 text-emerald-400" />
            <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">
              Karnataka District Crime Density Map
            </span>
            <div className="flex-1" />
            <div className="flex items-center gap-3 text-[9px] text-slate-600">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-emerald-500/60" />
                <span>&lt; 5 cases</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-amber-500/60" />
                <span>5–15 cases</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-red-500/60" />
                <span>&gt; 15 cases</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {stats.map((s, i) => (
              <motion.div
                key={s.label}
                initial={{ opacity: 0, y: 8 }}
                animate={loaded ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: i * 0.08, duration: 0.3 }}
                className="glass-card px-3 py-2 flex items-center gap-2.5"
              >
                <div className={`${s.color} opacity-60`}>{s.icon}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-[9px] text-slate-600 uppercase tracking-wider font-medium leading-none">{s.label}</p>
                  <div className="flex items-baseline gap-1.5 mt-0.5">
                    <span className={`stat-value text-base ${s.color}`}>
                      {s.value.toLocaleString()}
                    </span>
                    <span className={`text-[9px] font-medium ${s.up ? 'text-emerald-400' : 'text-red-400'}`}>
                      {s.delta}
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* ─── Map + Detail Panel ─── */}
        <div className="flex-1 relative min-h-0">
          {/* SVG Map */}
          <div className="absolute inset-0 p-4 pt-0">
            <svg
              viewBox={`0 0 ${SVG_W} ${SVG_H}`}
              className="w-full h-full"
              style={{ filter: 'drop-shadow(0 0 40px rgba(16, 185, 129, 0.03))' }}
            >
              <defs>
                {/* Glow filters for each severity */}
                <filter id="glow-emerald" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="8" result="blur" />
                  <feFlood floodColor="rgba(16,185,129,0.3)" result="color" />
                  <feComposite in="color" in2="blur" operator="in" result="glow" />
                  <feMerge><feMergeNode in="glow" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                <filter id="glow-amber" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="8" result="blur" />
                  <feFlood floodColor="rgba(245,158,11,0.3)" result="color" />
                  <feComposite in="color" in2="blur" operator="in" result="glow" />
                  <feMerge><feMergeNode in="glow" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                <filter id="glow-red" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="10" result="blur" />
                  <feFlood floodColor="rgba(239,68,68,0.35)" result="color" />
                  <feComposite in="color" in2="blur" operator="in" result="glow" />
                  <feMerge><feMergeNode in="glow" /><feMergeNode in="SourceGraphic" /></feMerge>
                </filter>
                {/* Grid pattern */}
                <pattern id="map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.015)" strokeWidth="0.5" />
                </pattern>
              </defs>

              {/* Background grid */}
              <rect width={SVG_W} height={SVG_H} fill="url(#map-grid)" rx="12" />

              {/* Karnataka outline hint - subtle border */}
              <rect x="20" y="10" width={SVG_W - 40} height={SVG_H - 20} rx="12"
                fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="1" />

              {/* Connection lines between nearby districts (subtle network effect) */}
              {districts.length > 0 && districts.map((d, i) => {
                const nearby = districts
                  .filter((d2, j) => j !== i)
                  .map(d2 => ({
                    rowid: d2.rowid,
                    dist: Math.hypot(d2.x - d.x, d2.y - d.y)
                  }))
                  .filter(n => n.dist < 100 && n.dist > 0)
                  .sort((a, b) => a.dist - b.dist)
                  .slice(0, 2)

                return nearby.map(n => {
                  const d2 = districts.find(dd => dd.rowid === n.rowid)
                  if (!d2) return null
                  const key = [d.rowid, d2.rowid].sort().join('-')
                  return (
                    <line
                      key={`line-${key}`}
                      x1={d.x} y1={d.y}
                      x2={d2.x} y2={d2.y}
                      stroke="rgba(255,255,255,0.025)"
                      strokeWidth="0.5"
                    />
                  )
                })
              })}

              {/* District bubbles */}
              {districts.map(d => {
                const r = getRadius(d.totalCases)
                const isTop = topDistricts.includes(d.rowid)
                const isPulsing = d.totalCases > 15
                const glowFilter = d.totalCases < 5 ? 'url(#glow-emerald)'
                  : d.totalCases <= 15 ? 'url(#glow-amber)'
                  : 'url(#glow-red)'
                const isSelected = selected?.rowid === d.rowid
                const isHovered = tooltip?.name === d.name

                return (
                  <g
                    key={d.rowid}
                    className="cursor-pointer"
                    onMouseEnter={(e) => {
                      const rect = (e.currentTarget as SVGElement).closest('svg')?.getBoundingClientRect()
                      if (!rect) return
                      const svgEl = (e.currentTarget as SVGElement).closest('svg') as SVGSVGElement
                      const pt = svgEl.createSVGPoint()
                      pt.x = e.clientX - rect.left
                      pt.y = e.clientY - rect.top
                      setTooltip({
                        name: d.name,
                        cases: d.totalCases,
                        active: d.activeCases,
                        x: pt.x,
                        y: pt.y,
                      })
                    }}
                    onMouseLeave={() => setTooltip(null)}
                    onClick={() => setSelected(d)}
                  >
                    {/* Pulsing ring for high-crime districts */}
                    {isPulsing && (
                      <circle
                        cx={d.x} cy={d.y} r={r + 6}
                        fill="none"
                        stroke={getDistrictStroke(d.totalCases)}
                        strokeWidth="1"
                        style={{ transformOrigin: `${d.x}px ${d.y}px`, animation: 'svg-ping 2.5s ease-in-out infinite' }}
                      />
                    )}

                    {/* Glow circle */}
                    {isTop && (
                      <circle
                        cx={d.x} cy={d.y} r={r + 12}
                        fill={getDistrictGlow(d.totalCases)}
                        style={{ transformOrigin: `${d.x}px ${d.y}px`, animation: 'svg-glow-pulse 3s ease-in-out infinite' }}
                      />
                    )}

                    {/* Main bubble */}
                    <circle
                      cx={d.x} cy={d.y} r={r}
                      fill={getDistrictColor(d.totalCases)}
                      stroke={isSelected ? '#ffffff' : getDistrictStroke(d.totalCases)}
                      strokeWidth={isSelected ? 2 : 1}
                      filter={isTop ? glowFilter : undefined}
                      style={{ transition: 'all 0.2s ease' }}
                      opacity={isHovered ? 1 : 0.85}
                    />

                    {/* Case count inside bubble */}
                    {d.totalCases > 0 && r > 14 && (
                      <text
                        x={d.x} y={d.y + 1}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="white"
                        fontSize={r > 25 ? 13 : 10}
                        fontWeight="700"
                        fontFamily="var(--font-mono), monospace"
                        style={{ pointerEvents: 'none' }}
                      >
                        {d.totalCases}
                      </text>
                    )}

                    {/* District label */}
                    <text
                      x={d.x} y={d.y + r + 13}
                      textAnchor="middle"
                      fill={isSelected ? '#e2e8f0' : 'rgba(148,163,184,0.7)'}
                      fontSize="8.5"
                      fontWeight="500"
                      fontFamily="system-ui, sans-serif"
                      style={{ pointerEvents: 'none', transition: 'fill 0.2s' }}
                    >
                      {d.name.length > 12 ? d.name.split(' ')[0] : d.name}
                    </text>
                  </g>
                )
              })}

              {/* Floating Tooltip */}
              {tooltip && (
                <g style={{ pointerEvents: 'none' }}>
                  <rect
                    x={Math.min(tooltip.x + 12, SVG_W - 170)}
                    y={tooltip.y - 40}
                    width="158"
                    height="52"
                    rx="6"
                    fill="rgba(17,24,39,0.95)"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth="1"
                  />
                  <text
                    x={Math.min(tooltip.x + 22, SVG_W - 160)}
                    y={tooltip.y - 22}
                    fill="#e2e8f0"
                    fontSize="11"
                    fontWeight="600"
                    fontFamily="system-ui, sans-serif"
                  >
                    {tooltip.name}
                  </text>
                  <text
                    x={Math.min(tooltip.x + 22, SVG_W - 160)}
                    y={tooltip.y - 7}
                    fill="#94a3b8"
                    fontSize="9.5"
                    fontFamily="var(--font-mono), monospace"
                  >
                    {tooltip.cases} cases • {tooltip.active} active
                  </text>
                </g>
              )}
            </svg>
          </div>

          {/* ─── District Detail Panel (slide-in from right) ─── */}
          <AnimatePresence>
            {selected && (
              <motion.div
                initial={{ x: 360, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 360, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="absolute right-3 top-3 bottom-3 w-80 z-20 glass-card overflow-hidden flex flex-col"
                style={{ background: 'rgba(10, 15, 26, 0.95)', borderColor: 'rgba(16, 185, 129, 0.15)' }}
              >
                {/* Header */}
                <div className="shrink-0 px-4 py-3 border-b border-white/[0.06] flex items-center justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <MapPin className="size-3.5 text-emerald-400 shrink-0" />
                      <h3 className="text-sm font-bold text-white truncate">{selected.name}</h3>
                      <Badge variant="outline" className="shrink-0 h-4 px-1.5 text-[9px] font-bold tracking-wider text-slate-400 border-slate-700">
                        {selected.code}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-3 mt-1.5 text-[10px] text-slate-500">
                      <span className="flex items-center gap-1">
                        <FileText className="size-2.5" />
                        {selected.totalCases} cases
                      </span>
                      <span className="flex items-center gap-1">
                        <Activity className="size-2.5" />
                        {selected.activeCases} active
                      </span>
                      {selected.criticalCases > 0 && (
                        <span className="flex items-center gap-1 text-red-400">
                          <Flame className="size-2.5" />
                          {selected.criticalCases} critical
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    onClick={() => setSelected(null)}
                    className="p-1 rounded hover:bg-white/[0.05] transition-colors"
                  >
                    <X className="size-4 text-slate-500" />
                  </button>
                </div>

                {/* Crime Type Breakdown */}
                <div className="shrink-0 px-4 py-3 border-b border-white/[0.06]">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-2">
                    Crime Type Breakdown
                  </p>
                  <div className="space-y-2 max-h-36 overflow-y-auto custom-scrollbar">
                    {Object.entries(selected.byType)
                      .sort((a, b) => b[1] - a[1])
                      .map(([type, count]) => (
                        <div key={type} className="flex items-center gap-2">
                          <span className="text-[10px] text-slate-400 w-28 truncate shrink-0">{type}</span>
                          <div className="flex-1 min-w-0">
                            <div className="threat-bar">
                              <div
                                className="threat-bar-fill"
                                style={{
                                  width: `${(count / maxTypeCount) * 100}%`,
                                  background: count > 3
                                    ? 'linear-gradient(90deg, #ef4444, #f97316)'
                                    : count > 1
                                      ? 'linear-gradient(90deg, #f59e0b, #eab308)'
                                      : 'linear-gradient(90deg, #10b981, #22d3ee)',
                                }}
                              />
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 w-5 text-right shrink-0">{count}</span>
                        </div>
                      ))}
                  </div>
                </div>

                {/* Recent FIRs */}
                <div className="flex-1 overflow-y-auto custom-scrollbar px-4 py-3">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-2">
                    Recent FIRs
                  </p>
                  <div className="space-y-1.5">
                    {selected.recentFirs.length === 0 ? (
                      <p className="text-[11px] text-slate-600 italic">No cases recorded</p>
                    ) : (
                      selected.recentFirs.map(fir => (
                        <div
                          key={fir.ROWID}
                          className={`p-2 rounded-md border-l-2 ${getPriorityBorderColor(fir.case_priority)} bg-white/[0.015]`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono text-slate-400">{fir.fir_number}</span>
                            <Badge
                              variant={getPriorityBadgeVariant(fir.case_priority)}
                              className="h-3.5 px-1 text-[8px] font-bold tracking-wider"
                            >
                              {fir.case_priority}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-white font-medium mt-0.5">
                            {getDemoCrimeTypeName(fir.crime_type_rowid)}
                          </p>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-[9px] text-slate-600 truncate max-w-[140px]">
                              {fir.place_of_occurrence}
                            </span>
                            <span className="text-[9px] text-slate-600 shrink-0">
                              {timeAgo(fir.complaint_datetime)}
                            </span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Footer action */}
                <div className="shrink-0 px-4 py-2.5 border-t border-white/[0.06]">
                  <button
                    className="w-full flex items-center justify-center gap-2 h-8 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] font-medium hover:bg-emerald-500/15 transition-colors"
                    onClick={() => setSelected(null)}
                  >
                    <Shield className="size-3" />
                    View Full District Report
                    <ChevronRight className="size-3" />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}