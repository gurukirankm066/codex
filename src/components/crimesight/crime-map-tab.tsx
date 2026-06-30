'use client'

import { useEffect, useState, useRef, useCallback, useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { MapPin, AlertTriangle, FileText, Users, Gavel, UserCheck, Search, ShieldAlert, X, Eye, Crosshair, Activity, Radio } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

/* ─── District geographic positions (% of viewBox) ─── */
const districtPositions: Record<string, [number, number]> = {
  'Bengaluru Urban': [55, 72], 'Bengaluru Rural': [48, 68], 'Ramanagara': [42, 70],
  'Chikkaballapur': [62, 62], 'Kolar': [72, 65], 'Tumakuru': [40, 55],
  'Mandya': [45, 63], 'Mysuru': [38, 66], 'Chamarajanagar': [35, 76],
  'Hassan': [32, 55], 'Kodagu': [25, 60], 'Dakshina Kannada': [20, 66],
  'Udupi': [18, 55], 'Uttara Kannada': [12, 42], 'Chitradurga': [36, 42],
  'Davangere': [32, 38], 'Shivamogga': [28, 45], 'Haveri': [28, 35],
  'Dharwad': [22, 30], 'Belagavi': [16, 22], 'Vijayapura': [40, 18],
  'Bagalkot': [32, 22], 'Gadag': [30, 30], 'Koppal': [42, 25],
  'Ballari': [48, 28], 'Raichur': [50, 20], 'Yadgir': [45, 14],
  'Kalaburagi': [54, 12], 'Bidar': [62, 8],
}

interface DistrictData {
  id: string; name: string; totalCases: number
  byType: Record<string, number>; activeCases: number; criticalCases: number
}

interface AlertData {
  id: string; fir: string; district: string; crimeType: string
  priority: string; status: string; date: string
}

interface DashboardStats {
  totalCases: number; activeInvestigations: number; arrests: number
  chargesheets: number; districts: number; officers: number
}

/* ─── Hexagon points generator ─── */
function hexPoints(cx: number, cy: number, r: number): string {
  const points: string[] = []
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i - Math.PI / 6
    points.push(`${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`)
  }
  return points.join(' ')
}

/* ─── Heat color based on crime count ─── */
function heatColor(count: number, max: number) {
  const ratio = max > 0 ? count / max : 0
  if (ratio > 0.7) return { fill: 'rgba(239,68,68,0.4)', stroke: 'rgba(239,68,68,0.85)', glow: 'rgba(239,68,68,0.6)', level: 'HIGH' as const }
  if (ratio > 0.4) return { fill: 'rgba(245,158,11,0.3)', stroke: 'rgba(245,158,11,0.75)', glow: 'rgba(245,158,11,0.45)', level: 'MEDIUM' as const }
  return { fill: 'rgba(16,185,129,0.2)', stroke: 'rgba(16,185,129,0.65)', glow: 'rgba(16,185,129,0.35)', level: 'LOW' as const }
}

/* ─── Threat level badge ─── */
function threatLevel(d: DistrictData, maxCases: number) {
  const ratio = maxCases > 0 ? d.totalCases / maxCases : 0
  const critRatio = d.criticalCases / Math.max(d.totalCases, 1)
  if (ratio > 0.7 || critRatio > 0.3) return { label: 'CRITICAL', color: '#ef4444', bg: 'rgba(239,68,68,0.15)', border: 'rgba(239,68,68,0.4)' }
  if (ratio > 0.5 || critRatio > 0.15) return { label: 'HIGH', color: '#f97316', bg: 'rgba(249,115,22,0.12)', border: 'rgba(249,115,22,0.35)' }
  if (ratio > 0.25) return { label: 'MEDIUM', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)' }
  return { label: 'LOW', color: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)' }
}

/* ─── Mini SVG Arc Gauge ─── */
function MiniGauge({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.min(value / max, 1) : 0
  const r = 14
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - pct * 0.75)
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8 shrink-0">
      <circle cx="18" cy="18" r={r} fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="3"
        strokeDasharray={`${circ * 0.75} ${circ * 0.25}`}
        strokeDashoffset="0" strokeLinecap="round"
        transform="rotate(135 18 18)" />
      <circle cx="18" cy="18" r={r} fill="none" stroke={color} strokeWidth="3"
        strokeDasharray={`${circ * 0.75} ${circ * 0.25}`}
        strokeDashoffset={offset} strokeLinecap="round"
        transform="rotate(135 18 18)"
        style={{ filter: `drop-shadow(0 0 3px ${color})`, transition: 'stroke-dashoffset 1.2s ease-out' }} />
    </svg>
  )
}

/* ─── Animated Counter ─── */
function Counter({ value, duration = 1.2 }: { value: number; duration?: number }) {
  const [v, setV] = useState(0)
  useEffect(() => {
    if (!value) return
    let start = 0
    const step = Math.max(1, Math.ceil(value / (duration * 60)))
    const id = setInterval(() => {
      start = Math.min(start + step, value)
      setV(start)
      if (start >= value) clearInterval(id)
    }, 16)
    return () => clearInterval(id)
  }, [value, duration])
  return <>{v.toLocaleString()}</>
}

/* ─── Live Clock ─── */
function LiveClock() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      setTime(now.toLocaleTimeString('en-IN', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }))
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return <span className="text-[9px] font-mono text-emerald-400/60">{time} IST</span>
}

/* ─── Stat Card with gauge ─── */
function StatCard({ label, value, icon: Icon, accent, maxRef }: {
  label: string; value: number; icon: React.FC<{ className?: string }>; accent: string; maxRef: number
}) {
  return (
    <motion.div
      className="stat-card rounded-lg px-3 py-3 cursor-default relative overflow-hidden"
      style={{ '--accent-color': accent } as React.CSSProperties}
      whileHover={{ scale: 1.03 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    >
      {/* Scan line effect */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-emerald-400/20 to-transparent"
          style={{ animation: 'scanLineCard 3s linear infinite' }} />
      </div>
      <div className="flex items-center gap-2 mb-1.5">
        <Icon className="size-3.5 text-slate-500" />
        <span className="text-[9px] font-semibold tracking-[0.2em] text-slate-500 uppercase">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <p className="text-2xl font-bold tabular-nums text-white counter-glow leading-none">
          <Counter value={value} />
        </p>
        <MiniGauge value={value} max={maxRef} color={accent} />
      </div>
    </motion.div>
  )
}

export default function CrimeMapTab() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [districts, setDistricts] = useState<DistrictData[]>([])
  const [alerts, setAlerts] = useState<AlertData[]>([])
  const [selected, setSelected] = useState<DistrictData | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const svgRef = useRef<SVGSVGElement>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/dashboard').then(r => r.json()),
      fetch('/api/map/stats').then(r => r.json()),
    ]).then(([dash, mapData]) => {
      setStats(dash?.stats || null)
      setAlerts(dash?.alerts || [])
      setDistricts(Array.isArray(mapData) ? mapData : Array.isArray(mapData?.districts) ? mapData.districts : [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const maxCases = districts.length > 0 ? Math.max(...districts.map(d => d.totalCases ?? 0), 1) : 1

  const getPos = useCallback((name: string) => {
    const p = districtPositions[name]
    if (p) return p
    let hash = 0
    for (let i = 0; i < name.length; i++) hash = ((hash << 5) - hash + name.charCodeAt(i)) | 0
    return [(Math.abs(hash) % 60) + 15, (Math.abs(hash >> 8) % 60) + 15]
  }, [])

  /* ─── Connection mesh: all pairs within 15 units ─── */
  const meshLines = useMemo(() => {
    const lines: { x1: number; y1: number; x2: number; y2: number }[] = []
    for (let i = 0; i < districts.length; i++) {
      for (let j = i + 1; j < districts.length; j++) {
        const [x1, y1] = getPos(districts[i].name)
        const [x2, y2] = getPos(districts[j].name)
        const dist = Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2)
        if (dist < 15) {
          lines.push({ x1, y1, x2, y2 })
        }
      }
    }
    return lines
  }, [districts, getPos])

  const selectedAlerts = selected ? alerts.filter(a => a.district === selected.name).slice(0, 5) : []
  const topTypes = (d: DistrictData) =>
    Object.entries(d.byType).sort(([, a], [, b]) => b - a).slice(0, 5)

  /* ─── Coordinate grid labels ─── */
  const coordLabelsX = ['74°E', '75°E', '76°E', '77°E', '78°E', '79°E']
  const coordLabelsY = ['12°N', '13°N', '14°N', '15°N', '16°N', '17°N', '18°N']

  /* ─── Data stream positions (left edge) ─── */
  const dataStreams = [5, 14, 28, 42]

  return (
    <div className="flex flex-col lg:flex-row gap-3">
      {/* ─── MAP AREA ─── */}
      <div className="flex-1 flex flex-col gap-3 min-w-0">
        <div className="glow-card hud-corners rounded-xl overflow-hidden relative h-[400px] lg:h-[500px]">
          {/* HUD overlay labels */}
          <div className="absolute top-3 left-4 z-10">
            <span className="text-[9px] font-semibold tracking-[0.3em] text-emerald-400/40 uppercase">Geospatial Intelligence</span>
          </div>

          {/* LIVE indicator */}
          <div className="absolute top-3 right-4 z-10 flex items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <div className="relative flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <div className="absolute w-2 h-2 rounded-full bg-red-500 animate-ping opacity-75" />
              </div>
              <span className="text-[10px] font-bold tracking-[0.25em] text-red-400 uppercase">Live</span>
            </div>
            <span className="text-[8px] font-mono text-slate-600 tracking-wider">|</span>
            <LiveClock />
          </div>

          {/* Legend */}
          <div className="absolute bottom-3 left-4 z-10 flex items-center gap-4">
            {[
              { color: '#10b981', label: 'LOW' },
              { color: '#f59e0b', label: 'MEDIUM' },
              { color: '#ef4444', label: 'HIGH' },
            ].map(l => (
              <div key={l.label} className="flex items-center gap-1.5">
                <svg viewBox="0 0 12 12" className="w-2.5 h-2.5">
                  <polygon points="6,1 10.5,3.5 10.5,8.5 6,11 1.5,8.5 1.5,3.5"
                    fill={`${l.color}33`} stroke={l.color} strokeWidth="1" />
                </svg>
                <span className="text-[8px] tracking-[0.15em] text-slate-500">{l.label}</span>
              </div>
            ))}
            <span className="text-[8px] tracking-[0.15em] text-slate-600 ml-2">{districts.length} ZONES ACTIVE</span>
          </div>

          {/* Data Streams (left edge) — pure CSS animated */}
          {dataStreams.map((xPos, idx) => (
            <div key={idx} className="absolute left-0 top-0 bottom-0 z-[5] pointer-events-none" style={{ left: `${xPos}%` }}>
              <div className="w-px h-full mx-auto" style={{
                background: 'linear-gradient(to top, transparent, rgba(16,185,129,0.06) 20%, rgba(16,185,129,0.12) 50%, rgba(16,185,129,0.06) 80%, transparent)',
              }}>
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400/40 -translate-x-[3px]"
                  style={{
                    animation: `dataStreamUp ${2.5 + idx * 0.6}s linear infinite`,
                    animationDelay: `${idx * 0.7}s`,
                    boxShadow: '0 0 4px rgba(16,185,129,0.5)',
                  }} />
                <div className="w-1 h-1 rounded-full bg-emerald-400/25 -translate-x-[2.5px]"
                  style={{
                    animation: `dataStreamUp ${3 + idx * 0.5}s linear infinite`,
                    animationDelay: `${idx * 0.7 + 1.2}s`,
                    boxShadow: '0 0 3px rgba(16,185,129,0.3)',
                  }} />
              </div>
            </div>
          ))}

          <svg ref={svgRef} viewBox="0 0 100 100" className="w-full h-full" preserveAspectRatio="xMidYMid meet">
            <defs>
              {/* Glow filter */}
              <filter id="glow">
                <feGaussianBlur stdDeviation="1.2" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
              {/* Stronger glow for high crime */}
              <filter id="glowStrong">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
              {/* Scanning line gradient */}
              <linearGradient id="scanGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="rgba(16,185,129,0)" />
                <stop offset="15%" stopColor="rgba(16,185,129,0.25)" />
                <stop offset="50%" stopColor="rgba(16,185,129,0.4)" />
                <stop offset="85%" stopColor="rgba(16,185,129,0.25)" />
                <stop offset="100%" stopColor="rgba(16,185,129,0)" />
              </linearGradient>
              {/* Pulse beacon gradient */}
              <radialGradient id="pulseGradRed">
                <stop offset="0%" stopColor="rgba(239,68,68,0.3)" />
                <stop offset="100%" stopColor="rgba(239,68,68,0)" />
              </radialGradient>
              <radialGradient id="pulseGradAmber">
                <stop offset="0%" stopColor="rgba(245,158,11,0.25)" />
                <stop offset="100%" stopColor="rgba(245,158,11,0)" />
              </radialGradient>
              {/* Tooltip radar sweep gradient */}
              <linearGradient id="tooltipRadar" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="rgba(16,185,129,0.15)" />
                <stop offset="100%" stopColor="rgba(16,185,129,0)" />
              </linearGradient>
              {/* Keyframe animations */}
              <style>{`
                @keyframes scanSweep {
                  0% { transform: translateY(0); opacity: 0; }
                  5% { opacity: 1; }
                  95% { opacity: 1; }
                  100% { transform: translateY(100); opacity: 0; }
                }
                @keyframes beaconPulse {
                  0% { r: 0; opacity: 0.7; }
                  100% { r: 12; opacity: 0; }
                }
                @keyframes beaconPulse2 {
                  0% { r: 0; opacity: 0.5; }
                  100% { r: 10; opacity: 0; }
                }
                @keyframes tooltipRadarSpin {
                  to { transform: rotate(360deg); }
                }
                @keyframes dataStreamUp {
                  0% { transform: translateY(100px) translateX(-3px); opacity: 0; }
                  10% { opacity: 1; }
                  90% { opacity: 1; }
                  100% { transform: translateY(-100px) translateX(-3px); opacity: 0; }
                }
                @keyframes scanLineCard {
                  0% { transform: translateY(-100%); }
                  100% { transform: translateY(400%); }
                }
                @keyframes hexGlow {
                  0%, 100% { opacity: 0.6; }
                  50% { opacity: 1; }
                }
                .scan-line { animation: scanSweep 4s linear infinite; }
                .beacon-pulse1 { animation: beaconPulse 2.5s ease-out infinite; }
                .beacon-pulse2 { animation: beaconPulse2 2.5s ease-out infinite; animation-delay: 1.25s; }
                .tooltip-radar { animation: tooltipRadarSpin 3s linear infinite; transform-origin: center; }
                .hex-glow { animation: hexGlow 2.5s ease-in-out infinite; }
                .alert-pulse-border { animation: hexGlow 1.5s ease-in-out infinite; }
              `}</style>
            </defs>

            {/* Background grid dots */}
            {Array.from({ length: 20 }).map((_, x) =>
              Array.from({ length: 20 }).map((_, y) => (
                <circle key={`grid-${x}-${y}`} cx={x * 5 + 2.5} cy={y * 5 + 2.5} r="0.12" fill="rgba(16,185,129,0.05)" />
              ))
            )}

            {/* Coordinate grid lines — subtle horizontal/vertical */}
            {Array.from({ length: 10 }).map((_, i) => {
              const pos = i * 10 + 5
              return (
                <g key={`coordline-${i}`}>
                  <line x1={pos} y1="2" x2={pos} y2="98" stroke="rgba(16,185,129,0.025)" strokeWidth="0.15" />
                  <line x1="2" y1={pos} x2="98" y2={pos} stroke="rgba(16,185,129,0.025)" strokeWidth="0.15" />
                </g>
              )
            })}

            {/* Coordinate labels — bottom edge (X) and left edge (Y) */}
            {coordLabelsX.map((label, i) => (
              <text key={`cx-${i}`} x={5 + i * 18} y="99" fill="rgba(16,185,129,0.15)" fontSize="1.3"
                fontFamily="monospace" textAnchor="middle">{label}</text>
            ))}
            {coordLabelsY.map((label, i) => (
              <text key={`cy-${i}`} x="1.5" y={8 + i * 13} fill="rgba(16,185,129,0.15)" fontSize="1.3"
                fontFamily="monospace" textAnchor="start">{label}</text>
            ))}

            {/* Connection mesh lines */}
            {meshLines.map((line, i) => (
              <line key={`mesh-${i}`}
                x1={line.x1} y1={line.y1} x2={line.x2} y2={line.y2}
                stroke="rgba(16,185,129,0.03)" strokeWidth="0.15" />
            ))}

            {/* Scanning line effect */}
            <g className="scan-line">
              <rect x="2" y="0" width="96" height="0.6" fill="url(#scanGrad)" rx="0.3" />
              <rect x="2" y="-1" width="96" height="2.6" fill="url(#scanGrad)" opacity="0.15" rx="0.3" />
            </g>

            {/* Pulsing beacons (rendered before hexagons so they appear behind) */}
            {districts.filter(d => d.totalCases > maxCases * 0.7).map(d => {
              const [cx, cy] = getPos(d.name)
              return (
                <g key={`beacon-${d.id}`}>
                  <circle cx={cx} cy={cy} r="0" fill="none" stroke="rgba(239,68,68,0.25)" strokeWidth="0.3" className="beacon-pulse1" />
                  <circle cx={cx} cy={cy} r="0" fill="none" stroke="rgba(239,68,68,0.15)" strokeWidth="0.25" className="beacon-pulse2" />
                </g>
              )
            })}

            {/* District hexagons */}
            {districts.map(d => {
              const [cx, cy] = getPos(d.name)
              const r = Math.max(4, Math.min(8, Math.sqrt(d.totalCases / maxCases) * 8))
              const color = heatColor(d.totalCases, maxCases)
              const isHovered = hovered === d.name
              const isSelected = selected?.name === d.name
              const isHigh = d.totalCases > maxCases * 0.7
              const displayR = isHovered ? r * 1.2 : r

              return (
                <g
                  key={d.id}
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered(d.name)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => setSelected(selected?.name === d.name ? null : d)}
                >
                  {/* Selection dashed ring */}
                  {isSelected && (
                    <polygon
                      points={hexPoints(cx, cy, displayR + 2.5)}
                      fill="none" stroke="rgba(16,185,129,0.7)" strokeWidth="0.25"
                      strokeDasharray="1.2 0.8"
                      style={{ filter: 'url(#glow)' }}
                    />
                  )}

                  {/* Main hexagon */}
                  <polygon
                    points={hexPoints(cx, cy, displayR)}
                    fill={color.fill}
                    stroke={color.stroke}
                    strokeWidth={isHovered || isSelected ? 0.45 : 0.3}
                    filter={isHovered || isHigh ? 'url(#glowStrong)' : 'url(#glow)'}
                    style={{ transition: 'all 0.25s ease-out' }}
                    className={isHigh && !isHovered ? 'hex-glow' : undefined}
                  />

                  {/* Inner hexagon for depth */}
                  <polygon
                    points={hexPoints(cx, cy, displayR * 0.55)}
                    fill={color.fill}
                    stroke={color.stroke}
                    strokeWidth="0.15"
                    opacity="0.5"
                  />

                  {/* Center dot */}
                  <circle cx={cx} cy={cy} r="0.4" fill={color.stroke} opacity="0.8" />

                  {/* Mini label when not hovered but has space */}
                  {!isHovered && !isSelected && r > 5.5 && (
                    <text
                      x={cx} y={cy + displayR + 2.2}
                      fill="rgba(148,163,184,0.4)" fontSize="1.4"
                      fontFamily="monospace" textAnchor="middle" letterSpacing="0.05em"
                    >
                      {d.name.length > 10 ? d.name.split(' ')[0] : d.name}
                    </text>
                  )}

                  {/* Dramatic hover tooltip */}
                  {isHovered && (
                    <g>
                      {/* Connector line */}
                      <line x1={cx} y1={cy} x2={cx} y2={cy - displayR - 2}
                        stroke={color.stroke} strokeWidth="0.2" strokeDasharray="0.5 0.5" />

                      {/* Tooltip background */}
                      <rect
                        x={Math.max(1, Math.min(cx - 16, 84))}
                        y={Math.max(1, cy - displayR - 20)}
                        width="32" height="17" rx="0.8"
                        fill="rgba(3,7,18,0.94)" stroke={color.stroke} strokeWidth="0.25"
                        style={{ filter: 'url(#glow)' }}
                      />
                      {/* Top accent line */}
                      <line
                        x1={Math.max(1.5, Math.min(cx - 16, 84.5))}
                        y1={Math.max(1, cy - displayR - 20)}
                        x2={Math.max(1.5, Math.min(cx + 16, 116.5))}
                        y2={Math.max(1, cy - displayR - 20)}
                        stroke={color.stroke} strokeWidth="0.5" opacity="0.6"
                      />

                      {/* Mini radar sweep in tooltip */}
                      <g className="tooltip-radar"
                        style={{ transformOrigin: `${Math.max(7, Math.min(cx - 10, 92))}px ${Math.max(6, cy - displayR - 14.5)}px` }}>
                        <line
                          x1={Math.max(7, Math.min(cx - 10, 92))}
                          y1={Math.max(6, cy - displayR - 14.5)}
                          x2={Math.max(7, Math.min(cx - 6, 96))}
                          y2={Math.max(3, cy - displayR - 18.5)}
                          stroke="rgba(16,185,129,0.25)" strokeWidth="0.3"
                        />
                      </g>
                      <circle
                        cx={Math.max(7, Math.min(cx - 10, 92))}
                        cy={Math.max(6, cy - displayR - 14.5)}
                        r="3" fill="none" stroke="rgba(16,185,129,0.08)" strokeWidth="0.15"
                      />

                      {/* District name */}
                      <text
                        x={Math.max(3, Math.min(cx - 14.5, 86.5))}
                        y={Math.max(4, cy - displayR - 16.2)}
                        fill="rgba(255,255,255,0.95)" fontSize="2.8" fontWeight="bold"
                        fontFamily="monospace" letterSpacing="0.12em"
                      >
                        {d.name.toUpperCase()}
                      </text>

                      {/* Cases count */}
                      <text
                        x={Math.max(3, Math.min(cx - 14.5, 86.5))}
                        y={Math.max(7, cy - displayR - 13.5)}
                        fill={color.stroke} fontSize="2" fontWeight="bold"
                        fontFamily="monospace"
                      >
                        {d.totalCases} CASES
                      </text>

                      {/* Mini bar for cases */}
                      <rect
                        x={Math.max(3, Math.min(cx - 14.5, 86.5))}
                        y={Math.max(8.5, cy - displayR - 12.5)}
                        width="28" height="0.8" rx="0.4"
                        fill="rgba(255,255,255,0.05)"
                      />
                      <rect
                        x={Math.max(3, Math.min(cx - 14.5, 86.5))}
                        y={Math.max(8.5, cy - displayR - 12.5)}
                        width={28 * (d.totalCases / maxCases)} height="0.8" rx="0.4"
                        fill={color.stroke} opacity="0.7"
                      />

                      {/* Active / Critical */}
                      <text
                        x={Math.max(3, Math.min(cx - 14.5, 86.5))}
                        y={Math.max(11, cy - displayR - 9.5)}
                        fill="rgba(245,158,11,0.8)" fontSize="1.5"
                        fontFamily="monospace"
                      >
                        ACTIVE: {d.activeCases}
                      </text>
                      <text
                        x={Math.max(16, Math.min(cx, 100))}
                        y={Math.max(11, cy - displayR - 9.5)}
                        fill="rgba(239,68,68,0.8)" fontSize="1.5"
                        fontFamily="monospace"
                      >
                        CRITICAL: {d.criticalCases}
                      </text>

                      {/* Threat level indicator */}
                      {(() => {
                        const tl = threatLevel(d, maxCases)
                        return (
                          <rect
                            x={Math.max(3, Math.min(cx - 14.5, 86.5))}
                            y={Math.max(12.5, cy - displayR - 7.5)}
                            width={tl.label.length * 2.5 + 3} height="3" rx="0.5"
                            fill={tl.bg} stroke={tl.border} strokeWidth="0.2"
                          />
                        )
                      })()}
                      <text
                        x={Math.max(4.5, Math.min(cx - 13, 88))}
                        y={Math.max(14.8, cy - displayR - 5.5)}
                        fill="rgba(255,255,255,0.85)" fontSize="1.8" fontWeight="bold"
                        fontFamily="monospace" letterSpacing="0.15em"
                      >
                        {threatLevel(d, maxCases).label}
                      </text>
                    </g>
                  )}
                </g>
              )
            })}
          </svg>

          {/* Loading overlay */}
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#030712]/80 z-20">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
                <span className="text-[10px] tracking-[0.2em] text-slate-500 uppercase">Initializing intelligence grid...</span>
              </div>
            </div>
          )}
        </div>

        {/* ─── STAT CARDS ─── */}
        <div className="grid grid-cols-3 lg:grid-cols-6 gap-2">
          <StatCard label="TOTAL FIRs" value={stats?.totalCases ?? 0} icon={FileText} accent="#10b981" maxRef={stats?.totalCases ?? 1} />
          <StatCard label="ACTIVE" value={stats?.activeInvestigations ?? 0} icon={Search} accent="#f59e0b" maxRef={stats?.totalCases ?? 1} />
          <StatCard label="ARRESTS" value={stats?.arrests ?? 0} icon={UserCheck} accent="#22d3ee" maxRef={stats?.totalCases ?? 1} />
          <StatCard label="CHARGESHEETS" value={stats?.chargesheets ?? 0} icon={Gavel} accent="#10b981" maxRef={stats?.totalCases ?? 1} />
          <StatCard label="DISTRICTS" value={stats?.districts ?? 0} icon={MapPin} accent="#10b981" maxRef={31} />
          <StatCard label="OFFICERS" value={stats?.officers ?? 0} icon={Users} accent="#10b981" maxRef={stats?.officers ?? 1} />
        </div>
      </div>

      {/* ─── RIGHT PANEL ─── */}
      <div className="w-full lg:w-80 xl:w-96 shrink-0 flex flex-col gap-3">
        {/* District Detail */}
        <AnimatePresence mode="wait">
          {selected ? (() => {
            const tl = threatLevel(selected, maxCases)
            return (
              <motion.div
                key={selected.name}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="glow-card hud-corners rounded-xl overflow-hidden"
              >
                {/* Header with hex pattern background */}
                <div className="relative overflow-hidden px-4 py-3 border-b border-white/[0.04]">
                  {/* Mini hex pattern background */}
                  <svg className="absolute inset-0 w-full h-full opacity-[0.03]" viewBox="0 0 100 40">
                    <defs>
                      <pattern id="hexPatternBg" width="12" height="10.4" patternUnits="userSpaceOnUse">
                        <polygon points="6,0.5 10,3 10,7.5 6,10 2,7.5 2,3" fill="none" stroke="#10b981" strokeWidth="0.5" />
                      </pattern>
                    </defs>
                    <rect width="100" height="40" fill="url(#hexPatternBg)" />
                  </svg>
                  <div className="relative flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Crosshair className="size-3.5 text-emerald-400" />
                      <span className="text-xs font-bold tracking-wider text-white uppercase">{selected.name}</span>
                    </div>
                    <button onClick={() => setSelected(null)} className="text-slate-500 hover:text-white transition-colors">
                      <X className="size-3.5" />
                    </button>
                  </div>
                  {/* Glowing underline */}
                  <div className="mt-2 h-[1px] w-full"
                    style={{
                      background: `linear-gradient(90deg, ${tl.color}, transparent)`,
                      boxShadow: `0 0 8px ${tl.color}, 0 0 16px ${tl.color}40`,
                    }} />
                </div>
                <div className="p-4">
                  {/* Threat level badge */}
                  <div className="mb-3 flex items-center gap-2">
                    <ShieldAlert className="size-3.5" style={{ color: tl.color }} />
                    <span className="text-[9px] tracking-[0.2em] text-slate-500 uppercase">Threat Assessment</span>
                    <Badge
                      className="ml-auto text-[9px] font-bold tracking-wider px-2 py-0.5"
                      style={{
                        backgroundColor: tl.bg,
                        color: tl.color,
                        borderColor: tl.border,
                        boxShadow: `0 0 8px ${tl.color}30`,
                      }}
                    >
                      {tl.label}
                    </Badge>
                  </div>

                  {/* Stats grid */}
                  <div className="grid grid-cols-3 gap-2 mb-4">
                    {[
                      { label: 'TOTAL', value: selected.totalCases, color: '#10b981' },
                      { label: 'ACTIVE', value: selected.activeCases, color: '#f59e0b' },
                      { label: 'CRITICAL', value: selected.criticalCases, color: '#ef4444' },
                    ].map(s => (
                      <div key={s.label} className="text-center p-2.5 rounded-md bg-white/[0.02] border border-white/[0.03]">
                        <p className="text-xl font-bold tabular-nums counter-glow leading-none"
                          style={{ color: s.color, textShadow: `0 0 12px ${s.color}50` }}>
                          {s.value}
                        </p>
                        <p className="text-[8px] tracking-[0.2em] text-slate-500 mt-1">{s.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Crime type breakdown with animated bars */}
                  <p className="text-[9px] tracking-[0.15em] text-slate-500 mb-2 uppercase flex items-center gap-1.5">
                    <Activity className="size-3" />
                    Crime Breakdown
                  </p>
                  <div className="space-y-2.5">
                    {topTypes(selected).map(([type, count], idx) => {
                      const maxT = Math.max(...Object.values(selected.byType), 1)
                      const pct = (count / maxT) * 100
                      const barColor = idx === 0 ? 'rgba(239,68,68,0.7)' : idx === 1 ? 'rgba(245,158,11,0.6)' : 'rgba(16,185,129,0.5)'
                      return (
                        <div key={type}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] text-slate-400">{type}</span>
                            <span className="text-[10px] font-mono text-slate-500">{count}</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-white/[0.04] overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.8, ease: 'easeOut', delay: idx * 0.15 }}
                              className="h-full rounded-full"
                              style={{
                                background: `linear-gradient(90deg, ${barColor}, ${barColor.replace(/[\d.]+\)$/, '0.15)')})`,
                                boxShadow: `0 0 6px ${barColor}40`,
                              }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  {/* Selected district alerts */}
                  {selectedAlerts.length > 0 && (
                    <div className="mt-4">
                      <p className="text-[9px] tracking-[0.15em] text-slate-500 mb-2 uppercase flex items-center gap-1.5">
                        <Radio className="size-3" />
                        Recent Alerts
                      </p>
                      <div className="space-y-1.5">
                        {selectedAlerts.map(a => (
                          <div key={a.id}
                            className="rounded-md px-2.5 py-2 bg-white/[0.015] border-l-2 border-red-500/50 text-[10px]">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-emerald-400/70">{a.fir}</span>
                              <span className="text-[8px] text-slate-600">{a.priority}</span>
                            </div>
                            <p className="text-slate-500 mt-0.5">{a.crimeType}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })() : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="glow-card rounded-xl p-6 flex flex-col items-center justify-center text-center min-h-[120px]"
            >
              <Eye className="size-6 text-slate-700 mb-2" />
              <p className="text-[10px] tracking-[0.2em] text-slate-600 uppercase">Select a district zone</p>
              <p className="text-[9px] text-slate-700 mt-1">Click on any hexagonal zone to view detailed analysis</p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Alerts Panel */}
        <div className="glow-card rounded-xl overflow-hidden flex flex-col max-h-[500px]">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.04] shrink-0">
            <div className="relative">
              <div className="w-2 h-2 rounded-full bg-red-500" />
              <div className="absolute inset-0 w-2 h-2 rounded-full bg-red-500 animate-ping" />
            </div>
            <span className="text-[10px] font-semibold tracking-[0.2em] text-slate-300 uppercase">Threat Alerts</span>
            <Badge className="ml-auto text-[9px] bg-red-500/15 text-red-400 border-red-500/30 px-1.5">{alerts.length}</Badge>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1.5">
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-5 h-5 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
              </div>
            ) : alerts.map(alert => {
              const isCritical = alert.priority === 'Critical' || alert.priority === 'High'
              return (
                <motion.div
                  key={alert.id}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  whileHover={{ scale: 1.02, x: 2 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  className={`rounded-md p-2.5 cursor-pointer transition-all duration-200 border-l-2 ${isCritical ? 'border-l-red-500 alert-flash' : 'border-l-amber-500/70'}`}
                  style={{
                    background: isCritical ? 'rgba(239,68,68,0.04)' : 'rgba(245,158,11,0.025)',
                    borderLeftColor: isCritical ? undefined : undefined,
                  }}
                >
                  {/* Pulsing red glow for critical */}
                  {isCritical && (
                    <div className="absolute left-0 top-0 bottom-0 w-[2px] alert-pulse-border"
                      style={{ background: 'rgba(239,68,68,0.6)' }} />
                  )}
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono text-emerald-400/80">{alert.fir}</span>
                    <Badge
                      variant="outline"
                      className={`text-[8px] px-1.5 py-0 font-bold tracking-wider ${isCritical ? 'bg-red-500/15 text-red-400 border-red-500/30' : 'bg-amber-500/10 text-amber-400 border-amber-500/25'}`}
                      style={isCritical ? { boxShadow: '0 0 8px rgba(239,68,68,0.2)' } : {}}
                    >
                      {alert.priority.toUpperCase()}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    <span className="text-slate-500">{alert.crimeType}</span>
                    <span className="text-slate-600 mx-1">·</span>
                    {alert.district}
                  </p>
                  <p className="text-[9px] font-mono text-slate-600 mt-1 tracking-wider">
                    {alert.date}
                  </p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}