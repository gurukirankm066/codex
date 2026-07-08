'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, Users, Gavel, Shield,
  ChevronRight, Clock, Flame,
  FileText, Crosshair, Activity, AlertTriangle
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  DEMO_DISTRICTS, DEMO_CASES, getDemoDistrictName, getDemoCrimeTypeName,
  type DemoCase
} from '@/lib/demo-data'
import karnatakaGeo from '@/data/karnataka-districts.json'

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

interface GeoDistrict {
  name: string
  type: string
  coordinates: number[][][] | number[][][][]
}

/* ═══════════════════════════════════════════════════════════════════════
   Projection: lat/lng → SVG coordinates
   Karnataka bounds from actual GeoJSON data
   ═══════════════════════════════════════════════════════════════════════ */

const MAP_BOUNDS = { latMin: 11.4, latMax: 18.6, lngMin: 73.8, lngMax: 78.8 }
const PADDING = 20
const SVG_W = 800
const SVG_H = 860

function projectLng(lng: number): number {
  return PADDING + ((lng - MAP_BOUNDS.lngMin) / (MAP_BOUNDS.lngMax - MAP_BOUNDS.lngMin)) * (SVG_W - 2 * PADDING)
}

function projectLat(lat: number): number {
  return PADDING + ((MAP_BOUNDS.latMax - lat) / (MAP_BOUNDS.latMax - MAP_BOUNDS.latMin)) * (SVG_H - 2 * PADDING)
}

/* ═══════════════════════════════════════════════════════════════════════
   GeoJSON → SVG path conversion
   ═══════════════════════════════════════════════════════════════════════ */

function ringToPath(ring: number[][]): string {
  return ring
    .map((coord, i) => {
      const x = projectLng(coord[0]).toFixed(2)
      const y = projectLat(coord[1]).toFixed(2)
      return `${i === 0 ? 'M' : 'L'}${x},${y}`
    })
    .join(' ') + ' Z'
}

function districtToPath(district: GeoDistrict): string {
  if (district.type === 'Polygon') {
    return ringToPath((district.coordinates as number[][][])[0])
  }
  // MultiPolygon
  return (district.coordinates as number[][][][])
    .map(rings => ringToPath(rings[0]))
    .join(' ')
}

function getCentroid(district: GeoDistrict): { x: number; y: number } {
  const rings = district.type === 'Polygon'
    ? [(district.coordinates as number[][][])[0]]
    : (district.coordinates as number[][][][]).map(r => r[0])

  let sumX = 0, sumY = 0, count = 0
  for (const ring of rings) {
    for (const coord of ring) {
      sumX += projectLng(coord[0])
      sumY += projectLat(coord[1])
      count++
    }
  }
  return { x: sumX / count, y: sumY / count }
}

/* ═══════════════════════════════════════════════════════════════════════
   Helpers — severity-based coloring (Low 0-2, Moderate 3-5, High 6+)
   ═══════════════════════════════════════════════════════════════════════ */

function getDistrictFill(cases: number, hovered: boolean, selected: boolean): string {
  if (selected) return 'rgba(16, 185, 129, 0.45)'
  if (hovered) {
    if (cases <= 2) return 'rgba(16, 185, 129, 0.5)'
    if (cases <= 5) return 'rgba(245, 158, 11, 0.5)'
    return 'rgba(239, 68, 68, 0.5)'
  }
  if (cases === 0) return 'rgba(30, 41, 59, 0.4)'
  if (cases <= 2) return 'rgba(16, 185, 129, 0.3)'
  if (cases <= 5) return 'rgba(245, 158, 11, 0.3)'
  return 'rgba(239, 68, 68, 0.35)'
}

function getDistrictStroke(cases: number, hovered: boolean, selected: boolean): string {
  if (selected) return 'rgba(16, 185, 129, 1)'
  if (hovered) return 'rgba(255, 255, 255, 0.5)'
  if (cases === 0) return 'rgba(255, 255, 255, 0.08)'
  if (cases <= 2) return 'rgba(16, 185, 129, 0.6)'
  if (cases <= 5) return 'rgba(245, 158, 11, 0.6)'
  return 'rgba(239, 68, 68, 0.7)'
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

function getSeverityBadgeClass(priority: string): string {
  if (priority === 'Critical') return 'bg-red-500/15 text-red-400 border-red-500/30 border'
  if (priority === 'High') return 'bg-red-500/15 text-red-400 border-red-500/30 border'
  if (priority === 'Medium') return 'bg-amber-500/15 text-amber-400 border-amber-500/30 border'
  return 'bg-slate-500/15 text-slate-400 border-slate-500/30 border'
}

function getStatusBadgeClass(status: string): string {
  if (status === 'Open' || status === 'Under Investigation') return 'bg-blue-500/15 text-blue-400 border-blue-500/30 border'
  if (status === 'Closed') return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 border'
  if (status === 'Charge Sheet Filed') return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30 border'
  return 'bg-slate-500/15 text-slate-400 border-slate-500/30 border'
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
   Precompute SVG paths and centroids for each district
   ═══════════════════════════════════════════════════════════════════════ */

interface PrecomputedDistrict {
  name: string
  path: string
  cx: number
  cy: number
  labelDy: number
}

const geoDistricts = karnatakaGeo as GeoDistrict[]

const precomputed: PrecomputedDistrict[] = (() => {
  const result: PrecomputedDistrict[] = []
  for (const d of geoDistricts) {
    const path = districtToPath(d)
    const centroid = getCentroid(d)
    result.push({
      name: d.name,
      path,
      cx: centroid.x,
      cy: centroid.y,
      labelDy: centroid.y < SVG_H / 2 ? -8 : 12,
    })
  }
  return result
})()

// Build lookup: geoName → district data (static computation)
const districtDataMap: Map<string, DistrictMapData> = (() => {
  const map = new Map<string, DistrictMapData>()
  for (const d of DEMO_DISTRICTS) {
    map.set(d.district_name, {
      rowid: d.ROWID,
      name: d.district_name,
      code: d.district_code,
      totalCases: 0,
      activeCases: 0,
      criticalCases: 0,
      byType: {},
      recentFirs: [],
    })
  }
  for (const c of DEMO_CASES) {
    const distName = getDemoDistrictName(c.district_rowid)
    const dist = map.get(distName)
    if (!dist) continue
    dist.totalCases++
    if (c.case_status === 'Under Investigation' || c.case_status === 'Open') dist.activeCases++
    if (c.case_priority === 'Critical') dist.criticalCases++
    const ctName = getDemoCrimeTypeName(c.crime_type_rowid)
    dist.byType[ctName] = (dist.byType[ctName] || 0) + 1
    dist.recentFirs.push(c)
  }
  for (const d of map.values()) {
    d.recentFirs.sort((a, b) =>
      new Date(b.complaint_datetime).getTime() - new Date(a.complaint_datetime).getTime()
    )
    d.recentFirs = d.recentFirs.slice(0, 5)
  }
  return map
})()

/* ═══════════════════════════════════════════════════════════════════════
   Component
   ═══════════════════════════════════════════════════════════════════════ */

export default function CrimeMapTab() {
  const [stats, setStats] = useState<StatCard[]>([])
  const [alerts, setAlerts] = useState<DemoCase[]>([])
  const [selected, setSelected] = useState<DistrictMapData | null>(null)
  const [selectedName, setSelectedName] = useState<string | null>(null)
  const [hoveredName, setHoveredName] = useState<string | null>(null)
  const [tooltip, setTooltip] = useState<TooltipData | null>(null)
  const [loaded, setLoaded] = useState(false)

  /* ─── Compute stats from demo data ─── */
  const demoStats = useMemo((): StatCard[] => {
    const total = DEMO_CASES.length
    const active = DEMO_CASES.filter(c =>
      c.case_status === 'Under Investigation' || c.case_status === 'Open'
    ).length
    const arrests = Math.floor(total * 0.27)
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
      setAlerts(demoAlerts)
      setLoaded(true)
    })
  }, [])

  /* ─── Get district data by name ─── */
  const getDistrictData = useCallback((name: string): DistrictMapData | undefined => {
    return districtDataMap.get(name)
  }, [])

  /* ─── Handle district click ─── */
  const handleDistrictClick = useCallback((name: string) => {
    const data = getDistrictData(name)
    if (data) {
      setSelected(data)
      setSelectedName(name)
    }
  }, [getDistrictData])

  /* ─── Handle SVG mouse move for tooltip ─── */
  const handleMouseEnter = useCallback((e: React.MouseEvent<SVGPathElement>, name: string) => {
    const svgEl = (e.currentTarget as SVGPathElement).closest('svg') as SVGSVGElement
    if (!svgEl) return
    const rect = svgEl.getBoundingClientRect()
    const pt = svgEl.createSVGPoint()
    pt.x = e.clientX - rect.left
    pt.y = e.clientY - rect.top
    const data = getDistrictData(name)
    setTooltip({
      name,
      cases: data?.totalCases ?? 0,
      active: data?.activeCases ?? 0,
      x: pt.x,
      y: pt.y,
    })
    setHoveredName(name)
  }, [getDistrictData])

  /* ─── Max cases for progress bar scaling ─── */
  const maxTypeCount = useMemo(() => {
    if (!selected) return 1
    return Math.max(1, ...Object.values(selected.byType))
  }, [selected])

  return (
    <div className="flex h-full min-h-[calc(100vh-9rem)]">
      {/* ═══ Main Area: Stats + Map ═══ */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* ─── Stats Bar with KPI Cards + Legend ─── */}
        <div className="shrink-0 px-4 pt-3 pb-2">
          <div className="flex items-center gap-2 mb-2.5">
            <Crosshair className="size-3.5 text-emerald-400" />
            <span className="text-[11px] text-slate-400 font-medium uppercase tracking-wider">
              Karnataka District Crime Density Map — 31 Districts
            </span>
            <div className="flex-1" />
            <div className="flex items-center gap-3 text-[9px] text-slate-600">
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 rounded-sm bg-emerald-500/40 border border-emerald-500/60" />
                <span>Low</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 rounded-sm bg-amber-500/40 border border-amber-500/60" />
                <span>Moderate</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 rounded-sm bg-red-500/40 border border-red-500/60" />
                <span>High</span>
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

        {/* ─── SVG Choropleth Map ─── */}
        <div className="flex-1 relative min-h-0 p-4 pt-0">
          <motion.svg
            viewBox={`0 0 ${SVG_W} ${SVG_H}`}
            className="w-full h-full"
            style={{ filter: 'drop-shadow(0 0 60px rgba(16, 185, 129, 0.04))' }}
            initial={{ opacity: 0 }}
            animate={loaded ? { opacity: 1 } : {}}
            transition={{ duration: 0.8 }}
          >
            <defs>
              {/* Glow filter for selected district */}
              <filter id="district-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feFlood floodColor="rgba(16,185,129,0.4)" result="color" />
                <feComposite in="color" in2="blur" operator="in" result="glow" />
                <feMerge>
                  <feMergeNode in="glow" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Glow for high severity */}
              <filter id="danger-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feFlood floodColor="rgba(239,68,68,0.3)" result="color" />
                <feComposite in="color" in2="blur" operator="in" result="glow" />
                <feMerge>
                  <feMergeNode in="glow" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Grid pattern */}
              <pattern id="map-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.012)" strokeWidth="0.5" />
              </pattern>

              {/* Scanline effect */}
              <linearGradient id="scanline" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="transparent" />
                <stop offset="50%" stopColor="rgba(16,185,129,0.015)" />
                <stop offset="100%" stopColor="transparent" />
              </linearGradient>
            </defs>

            {/* Background grid */}
            <rect width={SVG_W} height={SVG_H} fill="url(#map-grid)" rx="12" />

            {/* Render district polygons */}
            {precomputed.map((pd) => {
              const data = getDistrictData(pd.name)
              const cases = data?.totalCases ?? 0
              const isHovered = hoveredName === pd.name
              const isSelected = selectedName === pd.name
              const isHighSeverity = cases > 6

              return (
                <g key={pd.name}>
                  {/* District polygon */}
                  <path
                    d={pd.path}
                    fill={getDistrictFill(cases, isHovered, isSelected)}
                    stroke={getDistrictStroke(cases, isHovered, isSelected)}
                    strokeWidth={isSelected ? 2.5 : isHovered ? 1.5 : 0.8}
                    className="cursor-pointer transition-all duration-200"
                    style={{
                      filter: isSelected ? 'url(#district-glow)' : isHighSeverity ? 'url(#danger-glow)' : undefined,
                    }}
                    onMouseEnter={(e) => handleMouseEnter(e as unknown as React.MouseEvent<SVGPathElement>, pd.name)}
                    onMouseLeave={() => {
                      setTooltip(null)
                      setHoveredName(null)
                    }}
                    onClick={() => handleDistrictClick(pd.name)}
                  />

                  {/* District label */}
                  <text
                    x={pd.cx}
                    y={pd.cy}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isSelected ? '#ffffff' : isHovered ? '#e2e8f0' : cases > 0 ? 'rgba(226,232,240,0.65)' : 'rgba(148,163,184,0.35)'}
                    fontSize={isSelected || isHovered ? '9.5' : '8'}
                    fontWeight={isSelected || isHovered ? '700' : '500'}
                    fontFamily="system-ui, sans-serif"
                    style={{ pointerEvents: 'none', transition: 'all 0.2s' }}
                  >
                    {/* Split long names for readability */}
                    {pd.name.includes(' ')
                      ? pd.name.split(' ').map((part, i, arr) => (
                          <tspan key={i} x={pd.cx} dy={i === 0 ? '-0.4em' : '1.1em'}>
                            {part}
                          </tspan>
                        ))
                      : pd.name}
                  </text>

                  {/* Case count badge inside district */}
                  {cases > 0 && (
                    <g style={{ pointerEvents: 'none' }}>
                      <rect
                        x={pd.cx - 10}
                        y={pd.cy + (pd.name.includes(' ') ? 12 : 8)}
                        width={cases > 9 ? 22 : 18}
                        height={13}
                        rx={3}
                        fill="rgba(0,0,0,0.6)"
                        stroke={cases <= 2 ? 'rgba(16,185,129,0.5)' : cases <= 5 ? 'rgba(245,158,11,0.5)' : 'rgba(239,68,68,0.5)'}
                        strokeWidth={0.5}
                      />
                      <text
                        x={pd.cx}
                        y={pd.cy + (pd.name.includes(' ') ? 19.5 : 15.5)}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="white"
                        fontSize="8"
                        fontWeight="700"
                        fontFamily="var(--font-mono), monospace"
                      >
                        {cases}
                      </text>
                    </g>
                  )}

                  {/* Pulsing ring for high severity districts */}
                  {isHighSeverity && !isSelected && (
                    <circle
                      cx={pd.cx}
                      cy={pd.cy}
                      r={4}
                      fill="none"
                      stroke="rgba(239,68,68,0.6)"
                      strokeWidth="1"
                      style={{
                        transformOrigin: `${pd.cx}px ${pd.cy}px`,
                        animation: 'svg-ping 2.5s ease-in-out infinite',
                      }}
                    />
                  )}
                </g>
              )
            })}

            {/* Floating Tooltip */}
            {tooltip && (
              <g style={{ pointerEvents: 'none' }}>
                <rect
                  x={Math.min(Math.max(tooltip.x - 70, 5), SVG_W - 165)}
                  y={tooltip.y - 62}
                  width="160"
                  height="56"
                  rx="6"
                  fill="rgba(10, 15, 26, 0.95)"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth="1"
                />
                {/* Accent line */}
                <rect
                  x={Math.min(Math.max(tooltip.x - 70, 5), SVG_W - 165)}
                  y={tooltip.y - 62}
                  width="3"
                  height="56"
                  rx="1"
                  fill={tooltip.cases > 5 ? '#ef4444' : tooltip.cases > 2 ? '#f59e0b' : '#10b981'}
                />
                <text
                  x={Math.min(Math.max(tooltip.x - 58, 18), SVG_W - 148)}
                  y={tooltip.y - 44}
                  fill="#e2e8f0"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="system-ui, sans-serif"
                >
                  {tooltip.name}
                </text>
                <text
                  x={Math.min(Math.max(tooltip.x - 58, 18), SVG_W - 148)}
                  y={tooltip.y - 28}
                  fill="#94a3b8"
                  fontSize="9.5"
                  fontFamily="var(--font-mono), monospace"
                >
                  {tooltip.cases} cases  •  {tooltip.active} active
                </text>
                <text
                  x={Math.min(Math.max(tooltip.x - 58, 18), SVG_W - 148)}
                  y={tooltip.y - 15}
                  fill={tooltip.cases > 5 ? '#f87171' : tooltip.cases > 2 ? '#fbbf24' : '#34d399'}
                  fontSize="9"
                  fontWeight="600"
                  fontFamily="system-ui, sans-serif"
                >
                  {tooltip.cases > 5 ? '▲ HIGH SEVERITY' : tooltip.cases > 2 ? '◆ MODERATE' : tooltip.cases > 0 ? '● LOW' : '— NO DATA'}
                </text>
              </g>
            )}

            {/* Scanline overlay */}
            <rect width={SVG_W} height={SVG_H} fill="url(#scanline)" rx="12" opacity="0.5" style={{ pointerEvents: 'none' }} />
          </motion.svg>
        </div>
      </div>

      {/* ═══ Right Sidebar: District Overview + Threat Alerts ═══ */}
      <aside className="w-80 shrink-0 border-l border-white/[0.06] flex flex-col bg-[#060a12]/40">
        {/* ─── Panel 1: District Overview ─── */}
        <div className="shrink-0 border-b border-white/[0.06]">
          <div className="section-header px-4 pt-3 pb-1">District Overview</div>

          <AnimatePresence mode="wait">
            {!selected ? (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="px-4 py-8 flex flex-col items-center justify-center text-center"
              >
                <MapPin className="size-6 text-slate-700 mb-2" />
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Click a district on the map to explore
                </p>
              </motion.div>
            ) : (
              <motion.div
                key={selected.rowid}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="px-4 pb-3"
              >
                {/* District name + code */}
                <div className="flex items-center gap-2 mt-1 mb-2">
                  <MapPin className="size-3.5 text-emerald-400 shrink-0" />
                  <h3 className="text-sm font-bold text-white truncate">{selected.name}</h3>
                  <Badge variant="outline" className="shrink-0 h-4 px-1.5 text-[9px] font-bold tracking-wider text-slate-400 border-slate-700">
                    {selected.code}
                  </Badge>
                </div>

                {/* 3 mini stats: Total, Active, Critical */}
                <div className="grid grid-cols-3 gap-1.5 mb-3">
                  <div className="glass-card px-2 py-1.5 text-center">
                    <p className="text-[8px] text-slate-600 uppercase tracking-wider font-medium">Total</p>
                    <p className="stat-value text-sm text-white">{selected.totalCases}</p>
                  </div>
                  <div className="glass-card px-2 py-1.5 text-center">
                    <p className="text-[8px] text-slate-600 uppercase tracking-wider font-medium">Active</p>
                    <p className="stat-value text-sm text-amber-400">{selected.activeCases}</p>
                  </div>
                  <div className="glass-card px-2 py-1.5 text-center">
                    <p className="text-[8px] text-slate-600 uppercase tracking-wider font-medium">Critical</p>
                    <p className="stat-value text-sm text-red-400">{selected.criticalCases}</p>
                  </div>
                </div>

                {/* Crime Type Breakdown */}
                <p className="text-[9px] text-slate-500 uppercase tracking-wider font-semibold mb-1.5">
                  Crime Type Breakdown
                </p>
                <div className="space-y-1.5 max-h-28 overflow-y-auto custom-scrollbar">
                  {Object.entries(selected.byType)
                    .sort((a, b) => b[1] - a[1])
                    .map(([type, count]) => (
                      <div key={type} className="flex items-center gap-2">
                        <span className="text-[9px] text-slate-400 w-24 truncate shrink-0">{type}</span>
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
                        <span className="text-[9px] font-mono text-slate-400 w-4 text-right shrink-0">{count}</span>
                      </div>
                    ))}
                </div>

                {/* Recent FIRs */}
                <p className="text-[9px] text-slate-500 uppercase tracking-wider font-semibold mb-1.5 mt-3">
                  Recent FIRs
                </p>
                <div className="space-y-1 max-h-28 overflow-y-auto custom-scrollbar">
                  {selected.recentFirs.length === 0 ? (
                    <p className="text-[10px] text-slate-600 italic">No cases recorded</p>
                  ) : (
                    selected.recentFirs.map(fir => (
                      <div
                        key={fir.ROWID}
                        className={`p-1.5 rounded-md border-l-2 ${getPriorityBorderColor(fir.case_priority)} bg-white/[0.015]`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-mono text-slate-400">{fir.fir_number}</span>
                          <Badge
                            variant={getPriorityBadgeVariant(fir.case_priority)}
                            className="h-3 px-1 text-[7px] font-bold tracking-wider"
                          >
                            {fir.case_priority}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between mt-0.5">
                          <p className="text-[10px] text-white font-medium truncate max-w-[160px]">
                            {getDemoCrimeTypeName(fir.crime_type_rowid)}
                          </p>
                          <span className="text-[8px] text-slate-600 shrink-0">
                            {timeAgo(fir.complaint_datetime)}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ─── Panel 2: Threat Alerts ─── */}
        <div className="flex-1 flex flex-col min-h-0">
          <div className="shrink-0 px-4 pt-3 pb-2 flex items-center gap-2">
            <AlertTriangle className="size-3.5 text-red-400" />
            <span className="text-[11px] text-slate-300 font-semibold uppercase tracking-wider">
              Threat Alerts
            </span>
            <Badge className="shrink-0 h-4 px-1.5 text-[9px] font-bold bg-red-500/15 text-red-400 border-red-500/30 border ml-auto">
              {alerts.length}
            </Badge>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar px-3 pb-3 space-y-1.5">
            <AnimatePresence>
              {alerts.map((c, i) => (
                <motion.div
                  key={c.ROWID}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03, duration: 0.2 }}
                  className="p-3 rounded-md border-l-2 border-l-red-500/60 bg-white/[0.015] hover:bg-white/[0.03] cursor-pointer"
                  onClick={() => {
                    const name = getDemoDistrictName(c.district_rowid)
                    handleDistrictClick(name)
                  }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-mono text-slate-400">{c.fir_number}</span>
                    <Badge className={`h-4 px-1.5 text-[9px] font-bold border ${getSeverityBadgeClass(c.case_priority)}`}>
                      {c.case_priority}
                    </Badge>
                  </div>
                  <p className="text-[12px] text-white font-medium">
                    {getDemoDistrictName(c.district_rowid)} - {getDemoCrimeTypeName(c.crime_type_rowid)}
                  </p>
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-[10px] text-slate-500">
                      {c.complaint_datetime.split('T')[0]}
                    </span>
                    <Badge className={`h-4 px-1.5 text-[9px] border ${getStatusBadgeClass(c.case_status)}`}>
                      {c.case_status === 'Under Investigation' ? 'Open' : c.case_status === 'Charge Sheet Filed' ? 'Chargesheet' : c.case_status}
                    </Badge>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </aside>
    </div>
  )
}