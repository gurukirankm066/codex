'use client'

import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { geoMercator, geoPath, geoCentroid } from 'd3-geo'
import { interpolateRgbBasis } from 'd3-interpolate'
import { motion, AnimatePresence } from 'framer-motion'
import { MapPin, AlertTriangle, Radio, Users, Gavel, Shield } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { FeatureCollection, GeoJsonProperties } from 'geojson'

/* ─── Types ─── */
interface DistrictData {
  id: string
  name: string
  totalCases: number
  activeCases: number
  criticalCases: number
  byType: Record<string, number>
  latitude: string
  longitude: string
}

interface AlertData {
  id: string
  fir: string
  district: string
  crimeType: string
  priority: string
  status: string
  date: string
}

interface DashboardStats {
  totalCases: number
  activeInvestigations: number
  arrests: number
  chargesheets: number
  districts: number
  officers: number
}

/* ─── GeoJSON name → DB name mapping ─── */
const GEOJSON_TO_DB: Record<string, string> = {
  'Bagalkot': 'Bagalkote',
  'Bangalore Rural': 'Bengaluru Rural',
  'Bangalore Urban': 'Bengaluru Urban',
  'Belgaum': 'Belagavi',
  'Bellary': 'Ballari',
  'Bijapur': 'Vijayapura',
  'Chamrajnagar': 'Chamarajanagar',
  'Chikmagalur': 'Chikkamagaluru',
  'Dakshin Kannad': 'Dakshina Kannada',
  'Gulbarga': 'Kalaburagi',
  'Mysore': 'Mysuru',
  'Shimoga': 'Shivamogga',
  'Tumkur': 'Tumakuru',
  'Uttar Kannand': 'Uttara Kannada',
}

/* ─── Color interpolation ─── */
const colorInterpolator = interpolateRgbBasis(['#1e3a3a', '#854d0e', '#991b1b'])

function getDistrictFill(totalCases: number, maxCases: number): string {
  if (maxCases === 0) return '#1e3a3a'
  const ratio = Math.min(totalCases / maxCases, 1)
  return colorInterpolator(ratio)
}

function getDistrictFillHover(totalCases: number, maxCases: number): string {
  if (maxCases === 0) return '#2a5050'
  const ratio = Math.min(totalCases / maxCases, 1)
  const base = colorInterpolator(ratio)
  // Lighten by blending with a light color
  return base
    .replace(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/, (_, r, g, b) => {
      const lr = Math.min(255, parseInt(r) + 45)
      const lg = Math.min(255, parseInt(g) + 45)
      const lb = Math.min(255, parseInt(b) + 45)
      return `rgb(${lr}, ${lg}, ${lb})`
    })
}

/* ─── Component ─── */
export default function CrimeMapTab() {
  const [geojson, setGeojson] = useState<FeatureCollection | null>(null)
  const [mapStats, setMapStats] = useState<DistrictData[]>([])
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null)
  const [alerts, setAlerts] = useState<AlertData[]>([])
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictData | null>(null)
  const [hoveredDistrict, setHoveredDistrict] = useState<string | null>(null)
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number; name: string } | null>(null)
  const [svgDimensions, setSvgDimensions] = useState({ width: 800, height: 600 })

  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  /* ─── Build a lookup: DB name → DistrictData ─── */
  const districtDataMap = useMemo(() => {
    const map: Record<string, DistrictData> = {}
    mapStats.forEach(d => { map[d.name] = d })
    return map
  }, [mapStats])

  /* ─── Max cases for color scale ─── */
  const maxCases = useMemo(() => {
    return Math.max(1, ...mapStats.map(d => d.totalCases))
  }, [mapStats])

  /* ─── Fetch GeoJSON ─── */
  useEffect(() => {
    fetch('/karnataka.geojson')
      .then(res => res.json())
      .then(data => setGeojson(data))
      .catch(() => {})
  }, [])

  /* ─── Fetch API data ─── */
  useEffect(() => {
    Promise.all([
      fetch('/api/map/stats').then(r => r.json()),
      fetch('/api/dashboard').then(r => r.json()),
    ]).then(([statsRes, dashRes]) => {
      setMapStats(Array.isArray(statsRes) ? statsRes : [])
      if (dashRes?.stats) setDashboardStats(dashRes.stats)
      if (dashRes?.alerts) setAlerts(dashRes.alerts)
    }).catch(() => {})
  }, [])

  /* ─── Resize observer ─── */
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const ro = new ResizeObserver(entries => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect
        if (width > 0 && height > 0) {
          setSvgDimensions({ width: Math.floor(width), height: Math.floor(height) })
        }
      }
    })
    ro.observe(container)
    return () => ro.disconnect()
  }, [])

  /* ─── D3 projection + path generator ─── */
  const { projection, pathGenerator } = useMemo(() => {
    if (!geojson) return { projection: null, pathGenerator: null }
    const proj = geoMercator().fitSize([svgDimensions.width, svgDimensions.height], geojson)
    const pathGen = geoPath().projection(proj)
    return { projection: proj, pathGenerator: pathGen }
  }, [geojson, svgDimensions])

  /* ─── Tooltip handler ─── */
  const handleMouseMove = useCallback((e: React.MouseEvent<SVGPathElement>, name: string) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, name })
  }, [])

  const handleMouseLeave = useCallback(() => {
    setTooltipPos(null)
    setHoveredDistrict(null)
  }, [])

  /* ─── Stat cards data ─── */
  const statCards = useMemo(() => {
    if (!dashboardStats) return []
    return [
      { label: 'Total Cases', value: dashboardStats.totalCases, icon: Gavel, color: 'text-red-400' },
      { label: 'Active Investigations', value: dashboardStats.activeInvestigations, icon: Radio, color: 'text-amber-400' },
      { label: 'Arrests', value: dashboardStats.arrests, icon: Shield, color: 'text-emerald-400' },
      { label: 'Chargesheets', value: dashboardStats.chargesheets, icon: Users, color: 'text-blue-400' },
      { label: 'Districts', value: dashboardStats.districts, icon: MapPin, color: 'text-slate-300' },
    ]
  }, [dashboardStats])

  /* ─── Render ─── */
  return (
    <div className="flex flex-col gap-4 h-full">
      {/* ── Stat cards row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {statCards.map(card => (
          <div key={card.label} className="stat-card bg-[#111118] border border-white/[0.06] rounded-xl p-4 flex items-center gap-3">
            <div className={`${card.color} opacity-80`}>
              <card.icon className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500 uppercase tracking-wider">{card.label}</p>
              <p className="text-xl font-bold text-white">{card.value?.toLocaleString()}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Main content: Map + Side panel ── */}
      <div className="flex flex-col lg:flex-row gap-4 flex-1 min-h-0">
        {/* ── Map card ── */}
        <div className="glow-card bg-[#111118] border border-white/[0.06] rounded-xl flex-1 min-h-[350px] lg:min-h-0 relative overflow-hidden">
          <div className="absolute top-3 left-4 z-10 flex items-center gap-2">
            <MapPin className="w-4 h-4 text-emerald-500" />
            <span className="text-sm font-medium text-white">Karnataka Crime Map</span>
          </div>

          {/* Legend */}
          <div className="absolute top-3 right-4 z-10 flex items-center gap-2">
            <span className="text-[10px] text-slate-500 uppercase tracking-wider">Low</span>
            <div className="flex h-2.5 w-24 rounded-full overflow-hidden">
              <div className="flex-1" style={{ background: '#1e3a3a' }} />
              <div className="flex-1" style={{ background: '#854d0e' }} />
              <div className="flex-1" style={{ background: '#991b1b' }} />
            </div>
            <span className="text-[10px] text-slate-500 uppercase tracking-wider">High</span>
          </div>

          <div ref={containerRef} className="w-full h-full pt-8">
            <svg
              ref={svgRef}
              width={svgDimensions.width}
              height={svgDimensions.height}
              viewBox={`0 0 ${svgDimensions.width} ${svgDimensions.height}`}
              className="w-full h-full"
            >
              {geojson && pathGenerator && projection && geojson.features.map((feature, i) => {
                const geoName = (feature.properties as GeoJsonProperties)?.NAME_2 as string
                const dbName = GEOJSON_TO_DB[geoName] || geoName
                const data = districtDataMap[dbName]
                const cases = data?.totalCases ?? 0
                const isHovered = hoveredDistrict === geoName
                const isSelected = selectedDistrict?.name === dbName
                const fill = isHovered
                  ? getDistrictFillHover(cases, maxCases)
                  : getDistrictFill(cases, maxCases)

                const centroid = geoCentroid(feature)
                const [cx, cy] = projection(centroid) ?? [0, 0]

                return (
                  <g key={`${geoName}-${i}`}>
                    <path
                      d={pathGenerator(feature) || ''}
                      fill={fill}
                      stroke={isSelected ? 'rgba(52, 211, 153, 0.6)' : 'rgba(255, 255, 255, 0.15)'}
                      strokeWidth={isSelected ? 1.5 : 0.5}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={() => setHoveredDistrict(geoName)}
                      onMouseMove={(e) => handleMouseMove(e, dbName)}
                      onMouseLeave={handleMouseLeave}
                      onClick={() => setSelectedDistrict(data ?? { id: geoName, name: dbName, totalCases: 0, activeCases: 0, criticalCases: 0, byType: {}, latitude: '', longitude: '' })}
                    />
                    {/* District label */}
                    <text
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="pointer-events-none select-none"
                      fill="rgba(255,255,255,0.7)"
                      fontSize={9}
                      fontWeight={500}
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.8)' }}
                    >
                      {dbName}
                    </text>
                  </g>
                )
              })}

              {/* Tooltip */}
              {tooltipPos && (
                <g className="pointer-events-none">
                  <rect
                    x={tooltipPos.x + 12}
                    y={tooltipPos.y - 10}
                    width={tooltipPos.name.length * 7 + 16}
                    height={24}
                    rx={4}
                    fill="rgba(17, 17, 24, 0.95)"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth={0.5}
                  />
                  <text
                    x={tooltipPos.x + 20}
                    y={tooltipPos.y + 5}
                    fill="white"
                    fontSize={11}
                    fontWeight={500}
                  >
                    {tooltipPos.name}
                  </text>
                </g>
              )}
            </svg>
          </div>
        </div>

        {/* ── Right panel ── */}
        <div className="w-full lg:w-80 xl:w-96 flex flex-col gap-4 lg:max-h-[calc(100vh-220px)]">
          {/* Selected district details */}
          <div className="glow-card bg-[#111118] border border-white/[0.06] rounded-xl p-4">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-500" />
              District Details
            </h3>

            <AnimatePresence mode="wait">
              {selectedDistrict ? (
                <motion.div
                  key={selectedDistrict.name}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                >
                  <h4 className="text-lg font-bold text-white">{selectedDistrict.name}</h4>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <div className="bg-white/[0.03] rounded-lg p-3">
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">Total Cases</p>
                      <p className="text-lg font-bold text-white">{selectedDistrict.totalCases}</p>
                    </div>
                    <div className="bg-white/[0.03] rounded-lg p-3">
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">Active</p>
                      <p className="text-lg font-bold text-amber-400">{selectedDistrict.activeCases}</p>
                    </div>
                    <div className="bg-white/[0.03] rounded-lg p-3">
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">Critical</p>
                      <p className="text-lg font-bold text-red-400">{selectedDistrict.criticalCases}</p>
                    </div>
                    <div className="bg-white/[0.03] rounded-lg p-3">
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider">Resolved</p>
                      <p className="text-lg font-bold text-emerald-400">
                        {selectedDistrict.totalCases - selectedDistrict.activeCases}
                      </p>
                    </div>
                  </div>

                  {/* Crime type breakdown */}
                  {selectedDistrict.byType && Object.keys(selectedDistrict.byType).length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Crime Type Breakdown</p>
                      <div className="space-y-2 max-h-40 overflow-y-auto custom-scrollbar pr-1">
                        {Object.entries(selectedDistrict.byType)
                          .sort(([, a], [, b]) => b - a)
                          .map(([type, count]) => {
                            const pct = selectedDistrict.totalCases > 0
                              ? (count / selectedDistrict.totalCases) * 100
                              : 0
                            return (
                              <div key={type}>
                                <div className="flex justify-between text-xs mb-0.5">
                                  <span className="text-slate-300 truncate mr-2">{type}</span>
                                  <span className="text-slate-400 shrink-0">{count}</span>
                                </div>
                                <div className="h-1.5 bg-white/[0.05] rounded-full overflow-hidden">
                                  <motion.div
                                    className="h-full rounded-full"
                                    style={{ background: pct > 30 ? '#991b1b' : pct > 15 ? '#854d0e' : '#1e3a3a' }}
                                    initial={{ width: 0 }}
                                    animate={{ width: `${pct}%` }}
                                    transition={{ duration: 0.4, ease: 'easeOut' }}
                                  />
                                </div>
                              </div>
                            )
                          })}
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="text-sm text-slate-500 py-8 text-center"
                >
                  Click a district on the map to view details
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Threat alerts */}
          <div className="glow-card bg-[#111118] border border-white/[0.06] rounded-xl p-4 flex-1 min-h-0 flex flex-col">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              Threat Alerts
              <Badge variant="destructive" className="ml-auto text-[10px] px-1.5 py-0">
                {alerts.length}
              </Badge>
            </h3>

            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 min-h-0">
              {alerts.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">No active alerts</p>
              ) : (
                alerts.map(alert => (
                  <div
                    key={alert.id}
                    className="bg-white/[0.03] border border-white/[0.04] rounded-lg p-3 hover:bg-white/[0.05] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-white truncate">{alert.fir}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          {alert.district} &middot; {alert.crimeType}
                        </p>
                      </div>
                      <Badge
                        variant={alert.priority === 'Critical' ? 'destructive' : 'secondary'}
                        className="text-[10px] px-1.5 py-0 shrink-0"
                      >
                        {alert.priority}
                      </Badge>
                    </div>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] text-slate-500">{alert.date}</span>
                      <span className={`text-[10px] ${alert.status === 'Under Investigation' ? 'text-amber-500' : 'text-slate-500'}`}>
                        {alert.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}