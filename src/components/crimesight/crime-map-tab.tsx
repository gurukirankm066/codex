'use client'

import { useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { geoMercator, geoPath, geoCentroid } from 'd3-geo'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MapPin, AlertTriangle, ChevronLeft, Building2, Navigation, MapPinned, Flame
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

/* ─── GeoJSON name -> DB name mapping ─── */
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

/* ─── Color helpers: Green -> Yellow -> Red ─── */
function getCaseColor(totalCases: number, p33: number, p66: number): string {
  if (totalCases <= p33) return '#22c55e'
  if (totalCases <= p66) return '#eab308'
  return '#ef4444'
}

function getCaseColorHover(totalCases: number, p33: number, p66: number): string {
  if (totalCases <= p33) return '#4ade80'
  if (totalCases <= p66) return '#facc15'
  return '#f87171'
}

function getPriorityColor(priority: string): string {
  if (priority === 'Critical') return '#ef4444'
  if (priority === 'High') return '#f97316'
  if (priority === 'Medium') return '#eab308'
  return '#22c55e'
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

  /* ─── Build a lookup: DB name -> DistrictData ─── */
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
      fitTarget = { type: 'FeatureCollection', features: [selectedFeature] }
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

  /* ─── Render ─── */
  return (
    <div className="relative h-full min-h-0">
      {/* Full-bleed map container */}
      <div ref={containerRef} className="absolute inset-0">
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

            const isDimmed = drillDown && selectedFeature && !isSelected

            const fill = isDimmed
              ? 'rgba(10, 15, 26, 0.85)'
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

          {/* Drill-down markers */}
          {drillDown && projection && (
            <>
              {/* Location clusters */}
              {drillDown.locationClusters.map((cluster) => {
                const [cx, cy] = projection([parseFloat(cluster.lng), parseFloat(cluster.lat)]) ?? [0, 0]
                const isActive = activeCluster?.area === cluster.area
                return (
                  <g key={cluster.area} className="cursor-pointer" onClick={() => setActiveCluster(isActive ? null : cluster)}>
                    <circle
                      cx={cx} cy={cy}
                      r={isActive ? 16 : 10 + Math.min(cluster.caseCount, 10)}
                      fill={isActive ? 'rgba(234,179,8,0.15)' : 'rgba(234,179,8,0.08)'}
                      stroke={isActive ? '#eab308' : 'rgba(234,179,8,0.4)'}
                      strokeWidth={isActive ? 2 : 1}
                      className="transition-all duration-200"
                    />
                    <circle cx={cx} cy={cy} r={isActive ? 5 : 3} fill="#eab308" className="transition-all duration-200" />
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
                    <text x={cx} y={cy + (isActive ? 34 : 26)} textAnchor="middle" fill="rgba(255,255,255,0.4)" fontSize={7} className="pointer-events-none">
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
                fill="rgba(10, 15, 26, 0.95)"
                stroke="rgba(255,255,255,0.1)"
                strokeWidth={0.5}
              />
              <text x={tooltipPos.x + 20} y={tooltipPos.y + 2} fill="white" fontSize={11} fontWeight={600}>
                {tooltipPos.name}
              </text>
              <text x={tooltipPos.x + 20} y={tooltipPos.y + 16} fill="rgba(255,255,255,0.5)" fontSize={9}>
                {tooltipPos.cases} cases - Click to explore
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Loading overlay for drill-down */}
      {drillLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0a0f1a]/80 z-20">
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            Loading district data...
          </div>
        </div>
      )}

      {/* Floating overlay: Back button + Title + Legend */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
        {drillDown && (
          <button
            onClick={handleBackToMap}
            className="flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 transition-colors bg-black/50 backdrop-blur-sm px-2.5 py-1.5 rounded-md border border-white/[0.08]"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Back
          </button>
        )}
        <div className="flex items-center gap-1.5 bg-black/50 backdrop-blur-sm px-2.5 py-1.5 rounded-md border border-white/[0.08]">
          <MapPin className="w-3.5 h-3.5 text-emerald-500" />
          <span className="text-xs font-medium text-white">
            {drillDown ? drillDown.district + ' - Crime Locations' : 'Karnataka Crime Map'}
          </span>
          {drillDown && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 ml-1">{drillDown.totalCases} cases</Badge>
          )}
        </div>
      </div>

      {/* Floating Legend */}
      {!drillDown && (
        <div className="absolute top-3 right-3 z-10 flex items-center gap-3 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-md border border-white/[0.08]">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: '#22c55e' }} />
            <span className="text-[10px] text-slate-400">Low</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: '#eab308' }} />
            <span className="text-[10px] text-slate-400">Moderate</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: '#ef4444' }} />
            <span className="text-[10px] text-slate-400">High</span>
          </div>
        </div>
      )}

      {/* Drill-down legend */}
      {drillDown && (
        <div className="absolute top-3 right-3 z-10 flex items-center gap-3 bg-black/50 backdrop-blur-sm px-3 py-1.5 rounded-md border border-white/[0.08]">
          <div className="flex items-center gap-1.5">
            <Flame className="w-3 h-3 text-red-400" />
            <span className="text-[10px] text-slate-400">Case</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Building2 className="w-3 h-3 text-blue-400" />
            <span className="text-[10px] text-slate-400">Station</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-3 h-3 rounded-full border-2 border-amber-400 bg-amber-400/20" />
            <span className="text-[10px] text-slate-400">Cluster</span>
          </div>
        </div>
      )}

      {/* Drill-down: District info overlay (bottom) */}
      {selectedDistrict && !drillDown && (
        <div className="absolute bottom-3 left-3 right-3 z-10 bg-black/60 backdrop-blur-sm rounded-lg border border-white/[0.08] p-3">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h4 className="text-sm font-bold text-white">{selectedDistrict.name}</h4>
              <div className="flex items-center gap-4 mt-1.5">
                <div>
                  <span className="text-[9px] text-slate-500 uppercase">Total</span>
                  <span className="text-sm font-bold text-white ml-1">{selectedDistrict.totalCases}</span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-500 uppercase">Active</span>
                  <span className="text-sm font-bold text-amber-400 ml-1">{selectedDistrict.activeCases}</span>
                </div>
                <div>
                  <span className="text-[9px] text-slate-500 uppercase">Critical</span>
                  <span className="text-sm font-bold text-red-400 ml-1">{selectedDistrict.criticalCases}</span>
                </div>
              </div>
            </div>
            {selectedDistrict.byType && Object.keys(selectedDistrict.byType).length > 0 && (
              <div className="flex items-center gap-3 flex-wrap">
                {Object.entries(selectedDistrict.byType)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 5)
                  .map(([type, count]) => (
                    <div key={type} className="text-[10px]">
                      <span className="text-slate-400">{type}</span>
                      <span className="text-slate-300 font-medium ml-1">{count}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Drill-down: Crime Hotspots panel */}
      {drillDown && (
        <div className="absolute bottom-3 left-3 z-10 w-80 max-h-48 bg-black/60 backdrop-blur-sm rounded-lg border border-white/[0.08] p-3 flex flex-col">
          <div className="flex items-center gap-2 mb-2 shrink-0">
            <MapPinned className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-xs font-semibold text-white">Crime Hotspots</span>
            <Badge variant="secondary" className="text-[9px] px-1.5 py-0 ml-auto">{drillDown.locationClusters.length} areas</Badge>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 min-h-0">
            {drillDown.locationClusters.map((cluster) => {
              const isActive = activeCluster?.area === cluster.area
              return (
                <div
                  key={cluster.area}
                  onClick={() => setActiveCluster(isActive ? null : cluster)}
                  className={`px-2 py-1.5 rounded cursor-pointer text-[11px] transition-all ${
                    isActive ? 'bg-amber-500/15 border border-amber-500/30' : 'hover:bg-white/[0.05] border border-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-white font-medium truncate">{cluster.area}</span>
                    <Badge variant={cluster.caseCount > 5 ? 'destructive' : 'secondary'} className="text-[9px] px-1 py-0 shrink-0">
                      {cluster.caseCount}
                    </Badge>
                  </div>
                  {isActive && (
                    <div className="mt-1.5 space-y-0.5 border-t border-white/[0.06] pt-1.5">
                      {drillDown.cases
                        .filter(c => cluster.cases.includes(c.fir))
                        .map(c => (
                          <div key={c.fir} className="flex items-center gap-1.5">
                            <Navigation className="w-2.5 h-2.5 shrink-0" style={{ color: getPriorityColor(c.priority) }} />
                            <span className="text-slate-300 truncate">{c.place}</span>
                            <span className="text-slate-600 shrink-0">{c.crimeType}</span>
                          </div>
                        ))
                      }
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}