'use client'

import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { geoMercator, geoPath, geoCentroid, geoBounds } from 'd3-geo'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, AlertTriangle, Radio, Users, Gavel, Shield,
  ChevronLeft, Building2, Navigation, MapPinned, Flame
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import type { FeatureCollection, GeoJsonProperties, Feature } from 'geojson'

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

interface CaseLocation {
  fir: string
  place: string
  latitude: string
  longitude: string
  crimeType: string
  priority: string
  status: string
  date: string
}

interface PoliceStation {
  name: string
  type: string
  address: string
  latitude: string
  longitude: string
}

interface LocationCluster {
  area: string
  caseCount: number
  lat: string
  lng: string
  cases: string[]
}

interface DistrictDetail {
  district: string
  totalCases: number
  cases: CaseLocation[]
  policeStations: PoliceStation[]
  locationClusters: LocationCluster[]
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
  'Chikkaballapur': 'Chikkaballapur',
  'Ramanagara': 'Ramanagara',
  'Yadgir': 'Yadgir',
  'Vijayanagara': 'Vijayanagara',
}

/* ─── Color helpers: Green → Yellow → Red ─── */
function getCaseColor(totalCases: number, p33: number, p66: number): string {
  if (totalCases <= p33) return '#22c55e'   // green - low
  if (totalCases <= p66) return '#eab308'   // yellow - moderate
  return '#ef4444'                           // red - high
}

function getCaseColorHover(totalCases: number, p33: number, p66: number): string {
  if (totalCases <= p33) return '#4ade80'   // lighter green
  if (totalCases <= p66) return '#facc15'   // lighter yellow
  return '#f87171'                           // lighter red
}

function getPriorityColor(priority: string): string {
  if (priority === 'Critical') return '#ef4444'
  if (priority === 'High') return '#f97316'
  if (priority === 'Medium') return '#eab308'
  return '#22c55e'
}

function getPriorityBadge(priority: string): 'destructive' | 'secondary' | 'outline' {
  if (priority === 'Critical' || priority === 'High') return 'destructive'
  return 'secondary'
}

/* ─── Component ─── */
export default function CrimeMapTab() {
  const [geojson, setGeojson] = useState<FeatureCollection | null>(null)
  const [mapStats, setMapStats] = useState<DistrictData[]>([])
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null)
  const [alerts, setAlerts] = useState<AlertData[]>([])
  const [selectedDistrict, setSelectedDistrict] = useState<DistrictData | null>(null)
  const [hoveredDistrict, setHoveredDistrict] = useState<string | null>(null)
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number; name: string; cases: number } | null>(null)
  const [svgDimensions, setSvgDimensions] = useState({ width: 800, height: 600 })

  // Drill-down state
  const [drillDown, setDrillDown] = useState<DistrictDetail | null>(null)
  const [drillLoading, setDrillLoading] = useState(false)
  const [selectedFeature, setSelectedFeature] = useState<Feature | null>(null)
  const [activeCluster, setActiveCluster] = useState<LocationCluster | null>(null)

  const svgRef = useRef<SVGSVGElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  /* ─── Build a lookup: DB name → DistrictData ─── */
  const districtDataMap = useMemo(() => {
    const map: Record<string, DistrictData> = {}
    mapStats.forEach(d => { map[d.name] = d })
    return map
  }, [mapStats])

  /* ─── Percentile thresholds for color ─── */
  const { p33, p66 } = useMemo(() => {
    const sorted = mapStats.map(d => d.totalCases).sort((a, b) => a - b)
    const idx33 = Math.floor(sorted.length * 0.33)
    const idx66 = Math.floor(sorted.length * 0.66)
    return {
      p33: sorted[idx33] ?? 0,
      p66: sorted[idx66] ?? 1,
    }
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

    let fitTarget: FeatureCollection

    if (drillDown && selectedFeature) {
      // Zoom into the selected district
      fitTarget = {
        type: 'FeatureCollection',
        features: [selectedFeature],
      }
    } else {
      fitTarget = geojson
    }

    const padding = drillDown ? 40 : 20
    const proj = geoMercator()
      .fitExtent(
        [[padding, padding], [svgDimensions.width - padding, svgDimensions.height - padding]],
        fitTarget
      )
    const pathGen = geoPath().projection(proj)
    return { projection: proj, pathGenerator: pathGen }
  }, [geojson, svgDimensions, drillDown, selectedFeature])

  /* ─── Handle district click ─── */
  const handleDistrictClick = useCallback(async (geoName: string, feature: Feature) => {
    const dbName = GEOJSON_TO_DB[geoName] || geoName
    const data = districtDataMap[dbName]

    setSelectedDistrict(data ?? {
      id: geoName, name: dbName, totalCases: 0, activeCases: 0,
      criticalCases: 0, byType: {}, latitude: '', longitude: ''
    })
    setSelectedFeature(feature)
    setActiveCluster(null)

    // Fetch drill-down data
    setDrillLoading(true)
    try {
      const res = await fetch(`/api/map/district-detail?district=${encodeURIComponent(dbName)}`)
      if (res.ok) {
        const detail: DistrictDetail = await res.json()
        setDrillDown(detail)
      }
    } catch {
      setDrillDown(null)
    } finally {
      setDrillLoading(false)
    }
  }, [districtDataMap])

  /* ─── Back to full map ─── */
  const handleBackToMap = useCallback(() => {
    setDrillDown(null)
    setSelectedFeature(null)
    setActiveCluster(null)
  }, [])

  /* ─── Tooltip handler ─── */
  const handleMouseMove = useCallback((e: React.MouseEvent<SVGPathElement>, name: string, cases: number) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    setTooltipPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, name, cases })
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
    <div className="flex flex-col gap-4 min-h-[400px]">
      {/* ── Stat cards row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {statCards.map(card => (
          <div key={card.label} className="bg-[#111118] border border-white/[0.06] rounded-xl p-4 flex items-center gap-3">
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
        <div className="bg-[#111118] border border-white/[0.06] rounded-xl flex-1 min-h-[400px] lg:min-h-[500px] relative overflow-hidden">
          {/* Header bar */}
          <div className="absolute top-0 left-0 right-0 z-10 flex items-center justify-between px-4 py-2.5 bg-gradient-to-b from-[#111118] via-[#111118]/90 to-transparent">
            <div className="flex items-center gap-2">
              {drillDown && (
                <button
                  onClick={handleBackToMap}
                  className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Back
                </button>
              )}
              <MapPin className="w-4 h-4 text-emerald-500" />
              <span className="text-sm font-medium text-white">
                {drillDown ? drillDown.district + ' — Crime Locations' : 'Karnataka Crime Map'}
              </span>
              {drillDown && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-2">
                  {drillDown.totalCases} cases
                </Badge>
              )}
            </div>

            {/* Legend */}
            {!drillDown && (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ background: '#22c55e' }} />
                  <span className="text-[10px] text-slate-500">Low</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ background: '#eab308' }} />
                  <span className="text-[10px] text-slate-500">Moderate</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-sm" style={{ background: '#ef4444' }} />
                  <span className="text-[10px] text-slate-500">High</span>
                </div>
              </div>
            )}

            {/* Drill-down legend */}
            {drillDown && (
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <Flame className="w-3 h-3 text-red-400" />
                  <span className="text-[10px] text-slate-500">Case</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3 h-3 text-blue-400" />
                  <span className="text-[10px] text-slate-500">Station</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-full border-2 border-amber-400 bg-amber-400/20" />
                  <span className="text-[10px] text-slate-500">Cluster</span>
                </div>
              </div>
            )}
          </div>

          <div ref={containerRef} className="w-full h-full">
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

                // In drill-down mode, dim non-selected districts
                const isDimmed = drillDown && selectedFeature && !isSelected

                const fill = isDimmed
                  ? 'rgba(17,17,24,0.85)'
                  : isHovered
                    ? getCaseColorHover(cases, p33, p66)
                    : getCaseColor(cases, p33, p66)

                const strokeColor = isSelected
                  ? 'rgba(52, 211, 153, 0.8)'
                  : drillDown && !isDimmed
                    ? 'rgba(255, 255, 255, 0.4)'
                    : 'rgba(255, 255, 255, 0.15)'

                const strokeWidth = isSelected ? 2 : drillDown && !isDimmed ? 1 : 0.5

                const centroid = geoCentroid(feature)
                const [cx, cy] = projection(centroid) ?? [0, 0]

                return (
                  <g key={`${geoName}-${i}`}>
                    <path
                      d={pathGenerator(feature) || ''}
                      fill={fill}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      className="cursor-pointer transition-all duration-150"
                      onMouseEnter={() => !drillDown && setHoveredDistrict(geoName)}
                      onMouseMove={(e) => !drillDown && handleMouseMove(e, dbName, cases)}
                      onMouseLeave={handleMouseLeave}
                      onClick={() => !drillDown && handleDistrictClick(geoName, feature)}
                    />
                    {/* District label */}
                    <text
                      x={cx}
                      y={cy}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className="pointer-events-none select-none"
                      fill={isDimmed ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.8)'}
                      fontSize={drillDown && isDimmed ? 7 : 8}
                      fontWeight={isSelected ? 700 : 500}
                      style={{ textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}
                    >
                      {dbName}
                    </text>
                    {/* Case count badge */}
                    {cases > 0 && !isDimmed && (
                      <text
                        x={cx}
                        y={cy + 12}
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="pointer-events-none select-none"
                        fill="rgba(255,255,255,0.5)"
                        fontSize={7}
                        fontWeight={600}
                      >
                        {cases}
                      </text>
                    )}
                  </g>
                )
              })}

              {/* ── Drill-down markers ── */}
              {drillDown && projection && (
                <>
                  {/* Location clusters */}
                  {drillDown.locationClusters.map((cluster) => {
                    const [cx, cy] = projection([parseFloat(cluster.lng), parseFloat(cluster.lat)]) ?? [0, 0]
                    const isActive = activeCluster?.area === cluster.area
                    return (
                      <g key={cluster.area} className="cursor-pointer" onClick={() => setActiveCluster(isActive ? null : cluster)}>
                        {/* Outer ring */}
                        <circle
                          cx={cx} cy={cy}
                          r={isActive ? 16 : 10 + Math.min(cluster.caseCount, 10)}
                          fill={isActive ? 'rgba(234,179,8,0.15)' : 'rgba(234,179,8,0.08)'}
                          stroke={isActive ? '#eab308' : 'rgba(234,179,8,0.4)'}
                          strokeWidth={isActive ? 2 : 1}
                          className="transition-all duration-200"
                        />
                        {/* Inner dot */}
                        <circle
                          cx={cx} cy={cy}
                          r={isActive ? 5 : 3}
                          fill="#eab308"
                          className="transition-all duration-200"
                        />
                        {/* Cluster label */}
                        <text
                          x={cx} y={cy + (isActive ? 24 : 18)}
                          textAnchor="middle"
                          fill={isActive ? '#facc15' : 'rgba(255,255,255,0.6)'}
                          fontSize={isActive ? 10 : 8}
                          fontWeight={isActive ? 700 : 500}
                          style={{ textShadow: '0 1px 3px rgba(0,0,0,0.9)' }}
                          className="pointer-events-none"
                        >
                          {cluster.area}
                        </text>
                        {/* Case count */}
                        <text
                          x={cx} y={cy + (isActive ? 34 : 26)}
                          textAnchor="middle"
                          fill="rgba(255,255,255,0.4)"
                          fontSize={7}
                          className="pointer-events-none"
                        >
                          {cluster.caseCount} cases
                        </text>
                      </g>
                    )
                  })}

                  {/* Individual case pins */}
                  {drillDown.cases.map((c) => {
                    const lat = parseFloat(c.latitude)
                    const lng = parseFloat(c.longitude)
                    if (isNaN(lat) || isNaN(lng)) return null
                    const [cx, cy] = projection([lng, lat]) ?? [0, 0]
                    const color = getPriorityColor(c.priority)
                    const isHighlighted = activeCluster?.cases.includes(c.fir)
                    return (
                      <g key={c.fir} className="pointer-events-none">
                        <circle cx={cx} cy={cy} r={isHighlighted ? 5 : 3} fill={color} opacity={isHighlighted ? 1 : 0.7}>
                          <animate attributeName="r" values={`${isHighlighted ? 4 : 2};${isHighlighted ? 6 : 4};${isHighlighted ? 4 : 2}`} dur="2s" repeatCount="indefinite" />
                        </circle>
                        {/* Pulse ring for critical */}
                        {c.priority === 'Critical' && (
                          <circle cx={cx} cy={cy} r={3} fill="none" stroke={color} strokeWidth={0.5} opacity={0.6}>
                            <animate attributeName="r" values="3;10;3" dur="2s" repeatCount="indefinite" />
                            <animate attributeName="opacity" values="0.6;0;0.6" dur="2s" repeatCount="indefinite" />
                          </circle>
                        )}
                      </g>
                    )
                  })}

                  {/* Police station markers */}
                  {drillDown.policeStations.map((s) => {
                    const lat = parseFloat(s.latitude)
                    const lng = parseFloat(s.longitude)
                    if (isNaN(lat) || isNaN(lng)) return null
                    const [cx, cy] = projection([lng, lat]) ?? [0, 0]
                    return (
                      <g key={s.name} className="pointer-events-none">
                        <rect x={cx - 5} y={cy - 6} width={10} height={12} rx={2} fill="#3b82f6" stroke="rgba(255,255,255,0.3)" strokeWidth={0.5} />
                        <text x={cx} y={cy - 1} textAnchor="middle" fill="white" fontSize={7} fontWeight={700}>★</text>
                      </g>
                    )
                  })}
                </>
              )}

              {/* Tooltip (state view only) */}
              {tooltipPos && !drillDown && (
                <g className="pointer-events-none">
                  <rect
                    x={tooltipPos.x + 12}
                    y={tooltipPos.y - 14}
                    width={Math.max(tooltipPos.name.length * 7 + 60, 120)}
                    height={36}
                    rx={6}
                    fill="rgba(17, 17, 24, 0.95)"
                    stroke="rgba(255,255,255,0.1)"
                    strokeWidth={0.5}
                  />
                  <text x={tooltipPos.x + 20} y={tooltipPos.y + 2} fill="white" fontSize={11} fontWeight={600}>
                    {tooltipPos.name}
                  </text>
                  <text x={tooltipPos.x + 20} y={tooltipPos.y + 16} fill="rgba(255,255,255,0.5)" fontSize={9}>
                    {tooltipPos.cases} cases — Click to explore
                  </text>
                </g>
              )}
            </svg>
          </div>

          {/* Loading overlay for drill-down */}
          {drillLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#111118]/80 z-20">
              <div className="flex items-center gap-2 text-sm text-slate-400">
                <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                Loading district data...
              </div>
            </div>
          )}
        </div>

        {/* ── Right panel ── */}
        <div className="w-full lg:w-80 xl:w-96 flex flex-col gap-4 lg:max-h-[calc(100vh-220px)]">
          {/* District details or overview */}
          <div className="bg-[#111118] border border-white/[0.06] rounded-xl p-4">
            <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-500" />
              {drillDown ? 'District Intelligence' : 'District Overview'}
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
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Crime Breakdown</p>
                      <div className="space-y-2 max-h-32 overflow-y-auto custom-scrollbar pr-1">
                        {Object.entries(selectedDistrict.byType)
                          .sort(([, a], [, b]) => b - a)
                          .slice(0, 6)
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
                                    style={{ background: pct > 30 ? '#ef4444' : pct > 15 ? '#eab308' : '#22c55e' }}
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
                  Click a district on the map to explore
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* ── Location Clusters (drill-down only) ── */}
          {drillDown && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#111118] border border-white/[0.06] rounded-xl p-4 flex-1 min-h-0 flex flex-col"
            >
              <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                <MapPinned className="w-4 h-4 text-amber-400" />
                Crime Hotspots
                <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0">
                  {drillDown.locationClusters.length} areas
                </Badge>
              </h3>

              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2 min-h-0">
                {drillDown.locationClusters.length === 0 ? (
                  <p className="text-sm text-slate-500 text-center py-4">No location data available</p>
                ) : (
                  drillDown.locationClusters.map((cluster) => {
                    const isActive = activeCluster?.area === cluster.area
                    return (
                      <motion.div
                        key={cluster.area}
                        layout
                        onClick={() => setActiveCluster(isActive ? null : cluster)}
                        className={`bg-white/[0.03] border rounded-lg p-3 cursor-pointer transition-all duration-150 ${
                          isActive ? 'border-amber-500/40 bg-amber-500/[0.05]' : 'border-white/[0.04] hover:bg-white/[0.05]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className={`w-2 h-2 rounded-full shrink-0 ${isActive ? 'bg-amber-400' : 'bg-slate-500'}`} />
                            <span className="text-sm font-medium text-white truncate">{cluster.area}</span>
                          </div>
                          <Badge variant={cluster.caseCount > 5 ? 'destructive' : 'secondary'} className="text-[10px] px-1.5 py-0 shrink-0">
                            {cluster.caseCount}
                          </Badge>
                        </div>

                        {/* Expanded: show cases in this cluster */}
                        <AnimatePresence>
                          {isActive && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.2 }}
                              className="overflow-hidden"
                            >
                              <div className="mt-2 space-y-1.5 border-t border-white/[0.06] pt-2">
                                {drillDown.cases
                                  .filter(c => {
                                    // Match case to cluster by FIR
                                    return cluster.cases.includes(c.fir)
                                  })
                                  .map(c => (
                                    <div key={c.fir} className="flex items-start gap-2 text-xs">
                                      <Navigation className="w-3 h-3 mt-0.5 shrink-0" style={{ color: getPriorityColor(c.priority) }} />
                                      <div className="min-w-0 flex-1">
                                        <p className="text-slate-300 truncate">{c.place}</p>
                                        <div className="flex items-center gap-2 mt-0.5">
                                          <span className="text-slate-500">{c.crimeType}</span>
                                          <span className="text-slate-600">·</span>
                                          <span className="text-slate-500">{c.fir}</span>
                                          {c.priority && (
                                            <>
                                              <span className="text-slate-600">·</span>
                                              <span style={{ color: getPriorityColor(c.priority) }} className="font-medium">{c.priority}</span>
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  ))
                                }
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </motion.div>
                    )
                  })
                )}
              </div>
            </motion.div>
          )}

          {/* ── Police Stations (drill-down only) ── */}
          {drillDown && drillDown.policeStations.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#111118] border border-white/[0.06] rounded-xl p-4"
            >
              <h3 className="text-sm font-semibold text-white mb-3 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-blue-400" />
                Police Stations
                <Badge variant="secondary" className="ml-auto text-[10px] px-1.5 py-0">
                  {drillDown.policeStations.length}
                </Badge>
              </h3>

              <div className="space-y-2 max-h-48 overflow-y-auto custom-scrollbar">
                {drillDown.policeStations.map((station) => (
                  <div key={station.name} className="bg-white/[0.03] border border-white/[0.04] rounded-lg p-2.5">
                    <div className="flex items-start gap-2">
                      <Shield className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white truncate">{station.name}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5 truncate">{station.address}</p>
                        {station.type && (
                          <Badge variant="outline" className="text-[9px] px-1 py-0 mt-1">{station.type}</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {/* ── Threat alerts (state view) ── */}
          {!drillDown && (
            <div className="bg-[#111118] border border-white/[0.06] rounded-xl p-4 flex-1 min-h-0 flex flex-col">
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
                  alerts.slice(0, 15).map(alert => (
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
          )}
        </div>
      </div>
    </div>
  )
}