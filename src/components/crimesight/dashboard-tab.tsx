'use client'

import { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  TrendingUp,
  Shield,
  Users,
  MapPin,
  Activity,
  Brain,
  Sparkles,
} from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useCrimeSightStore } from '@/lib/store'
import { DEMO_DISTRICTS as ALL_DISTRICTS } from '@/lib/demo-data'

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

interface KpiData {
  label: string
  value: number
  delta: number // percentage change, e.g. +12.5 or -3.2
}

interface AlertItem {
  id: string
  fir: string
  crimeType: string
  district: string
  priority: 'Critical' | 'High' | 'Medium' | 'Low'
  date: string
}

interface DistrictRow {
  name: string
  cases: number
}

interface DashboardResponse {
  stats: {
    totalCases: number
    activeInvestigations: number
    arrests: number
    chargesheets: number
    districts: number
    officers: number
  }
  alerts: AlertItem[]
  recentCases: AlertItem[]
  hasRepeatAlerts: boolean
}

/* ═══════════════════════════════════════════════════════════════
   CONSTANTS & HELPERS
   ═══════════════════════════════════════════════════════════════ */

const PRIORITY_STYLES: Record<string, string> = {
  Critical: 'bg-red-500/15 text-red-400 border-red-500/30',
  High: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  Medium: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  Low: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
}

const PRIORITY_DOT: Record<string, string> = {
  Critical: 'bg-red-500',
  High: 'bg-amber-500',
  Medium: 'bg-yellow-500',
  Low: 'bg-slate-500',
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return '—'
  const then = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - then.getTime()
  const minutes = Math.floor(diffMs / 60000)
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}d ago`
  return `${Math.floor(days / 30)}mo ago`
}

function formatDelta(delta: number): { text: string; className: string } {
  const sign = delta >= 0 ? '+' : ''
  const positive = delta >= 0
  return {
    text: `${sign}${delta.toFixed(1)}%`,
    className: positive
      ? 'text-emerald-400 bg-emerald-500/10'
      : 'text-red-400 bg-red-500/10',
  }
}

/* ═══════════════════════════════════════════════════════════════
   DEMO FALLBACK DATA
   ═══════════════════════════════════════════════════════════════ */

const DEMO_DATA: DashboardResponse = {
  stats: {
    totalCases: 12847,
    activeInvestigations: 3256,
    arrests: 4891,
    chargesheets: 2934,
    districts: 31,
    officers: 142,
  },
  alerts: [
    { id: '1', fir: 'FIR/2025/BLR/02341', crimeType: 'Robbery', district: 'Bengaluru Urban', priority: 'Critical', date: '2025-07-08' },
    { id: '2', fir: 'FIR/2025/MYS/00892', crimeType: 'Murder', district: 'Mysuru', priority: 'Critical', date: '2025-07-08' },
    { id: '3', fir: 'FIR/2025/BLR/02338', crimeType: 'Cyber Crime', district: 'Bengaluru Urban', priority: 'High', date: '2025-07-07' },
    { id: '4', fir: 'FIR/2025/Hub/01456', crimeType: 'Dacoity', district: 'Hubballi-Dharwad', priority: 'High', date: '2025-07-07' },
    { id: '5', fir: 'FIR/2025/MNG/00923', crimeType: 'Narcotics', district: 'Mangaluru', priority: 'High', date: '2025-07-07' },
    { id: '6', fir: 'FIR/2025/BLR/02335', crimeType: 'Kidnapping', district: 'Bengaluru Rural', priority: 'Medium', date: '2025-07-06' },
    { id: '7', fir: 'FIR/2025/BLR/02330', crimeType: 'Extortion', district: 'Bengaluru Urban', priority: 'Medium', date: '2025-07-06' },
    { id: '8', fir: 'FIR/2025/SHM/00567', crimeType: 'Human Trafficking', district: 'Shivamogga', priority: 'High', date: '2025-07-06' },
    { id: '9', fir: 'FIR/2025/BLR/02328', crimeType: 'Fraud', district: 'Bengaluru Urban', priority: 'Low', date: '2025-07-05' },
    { id: '10', fir: 'FIR/2025/BDG/00412', crimeType: 'Theft', district: 'Belagavi', priority: 'Low', date: '2025-07-05' },
  ],
  recentCases: [
    { id: '1', fir: 'FIR/2025/BLR/02341', crimeType: 'Robbery', district: 'Bengaluru Urban', priority: 'Critical', date: '2025-07-08' },
    { id: '2', fir: 'FIR/2025/MYS/00892', crimeType: 'Murder', district: 'Mysuru', priority: 'Critical', date: '2025-07-08' },
    { id: '3', fir: 'FIR/2025/BLR/02338', crimeType: 'Cyber Crime', district: 'Bengaluru Urban', priority: 'High', date: '2025-07-07' },
    { id: '4', fir: 'FIR/2025/Hub/01456', crimeType: 'Dacoity', district: 'Hubballi-Dharwad', priority: 'High', date: '2025-07-07' },
    { id: '5', fir: 'FIR/2025/MNG/00923', crimeType: 'Narcotics', district: 'Mangaluru', priority: 'High', date: '2025-07-07' },
  ],
  hasRepeatAlerts: true,
}

const DEMO_DISTRICTS: DistrictRow[] = [
  { name: 'Bengaluru Urban', cases: 3421 },
  { name: 'Mysuru', cases: 1287 },
  { name: 'Hubballi-Dharwad', cases: 1045 },
  { name: 'Mangaluru', cases: 892 },
  { name: 'Belagavi', cases: 756 },
]

const DEMO_DELTAS: Record<string, number> = {
  'Total FIRs': 8.3,
  'Active Investigations': -2.1,
  'Arrests Made': 12.5,
  'Chargesheets Filed': 5.7,
}

/* ═══════════════════════════════════════════════════════════════
   MINI SPARKLINE
   ═══════════════════════════════════════════════════════════════ */

function MiniSparkline({ data, color, positive }: { data: number[]; color: string; positive: boolean }) {
  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1
  const w = 80
  const h = 28
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * w
    const y = h - ((v - min) / range) * h
    return `${x},${y}`
  }).join(' ')

  return (
    <svg width={w} height={h} className="opacity-60 group-hover:opacity-100 transition-opacity">
      <polyline
        points={points}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polygon
        points={`0,${h} ${points} ${w},${h}`}
        fill={color}
        opacity="0.08"
      />
    </svg>
  )
}

/* ═══════════════════════════════════════════════════════════════
   ANIMATION VARIANTS
   ═══════════════════════════════════════════════════════════════ */

const cardContainer: Record<string, any> = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07 },
  },
}

const cardItem: Record<string, any> = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
}

const sectionFade: Record<string, any> = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, delay: 0.35 } },
}

/* ═══════════════════════════════════════════════════════════════
   ARC GAUGE HELPERS
   ═══════════════════════════════════════════════════════════════ */

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  }
}

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const start = polarToCartesian(cx, cy, r, startDeg)
  const end = polarToCartesian(cx, cy, r, endDeg)
  const sweepDeg = ((endDeg - startDeg) % 360 + 360) % 360
  if (sweepDeg < 0.5) return ''
  const largeArc = sweepDeg > 180 ? 1 : 0
  return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 1 ${end.x} ${end.y}`
}

const THREAT_LEVELS = [
  { max: 30, label: 'CLEAR', color: '#10b981' },
  { max: 60, label: 'ELEVATED', color: '#06b6d4' },
  { max: 80, label: 'HIGH', color: '#f59e0b' },
  { max: 100, label: 'SEVERE', color: '#ef4444' },
]

function getThreatLevel(score: number) {
  return THREAT_LEVELS.find(l => score <= l.max) ?? THREAT_LEVELS[3]
}

/* ═══════════════════════════════════════════════════════════════
   SKELETON LOADING
   ═══════════════════════════════════════════════════════════════ */

function LoadingSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      {/* Stat cards skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="glass-card p-4 space-y-3">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-28" />
            <Skeleton className="h-4 w-14 rounded-full" />
          </div>
        ))}
      </div>
      {/* Alerts skeleton */}
      <div className="glass-card p-4 space-y-3">
        <Skeleton className="h-4 w-32" />
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3 py-2">
              <Skeleton className="h-2 w-2 rounded-full" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="ml-auto h-5 w-16 rounded" />
            </div>
          ))}
        </div>
      </div>
      {/* District skeleton */}
      <div className="glass-card p-4 space-y-3">
        <Skeleton className="h-4 w-36" />
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-10" />
              </div>
              <Skeleton className="h-1.5 w-full rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function DashboardTab() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const { navigateToFir: storeNavFir, navigateToDistrict: storeNavDistrict } = useCrimeSightStore()

  const navigateToFir = (id: string) => storeNavFir(id)
  const navigateToDistrict = (districtName: string) => {
    const d = ALL_DISTRICTS.find(dd => dd.district_name === districtName)
    if (d) storeNavDistrict(d.ROWID)
  }

  useEffect(() => {
    let cancelled = false
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled) {
          setData(d)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setData(DEMO_DATA)
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  /* ── Fallback guard ── */
  const d = data ?? DEMO_DATA
  const { stats, alerts } = d

  /* ── KPI definitions ── */
  const kpis: (KpiData & { icon: typeof Shield; iconColor: string; accentColor: string; accentBg: string; sparkData: number[] })[] = [
    {
      label: 'Total FIRs',
      value: stats.totalCases,
      delta: DEMO_DELTAS['Total FIRs'],
      icon: Shield,
      iconColor: 'text-cyan-400',
      accentColor: 'border-l-cyan-500/50',
      accentBg: 'bg-cyan-500/10',
      sparkData: [11200, 11800, 12100, 11900, 12400, 12600, 12847],
    },
    {
      label: 'Active Investigations',
      value: stats.activeInvestigations,
      delta: DEMO_DELTAS['Active Investigations'],
      icon: TrendingUp,
      iconColor: 'text-amber-400',
      accentColor: 'border-l-amber-500/50',
      accentBg: 'bg-amber-500/10',
      sparkData: [3400, 3350, 3310, 3280, 3290, 3270, 3256],
    },
    {
      label: 'Arrests Made',
      value: stats.arrests,
      delta: DEMO_DELTAS['Arrests Made'],
      icon: Users,
      iconColor: 'text-emerald-400',
      accentColor: 'border-l-emerald-500/50',
      accentBg: 'bg-emerald-500/10',
      sparkData: [4200, 4350, 4500, 4610, 4720, 4800, 4891],
    },
    {
      label: 'Chargesheets Filed',
      value: stats.chargesheets,
      delta: DEMO_DELTAS['Chargesheets Filed'],
      icon: AlertTriangle,
      iconColor: 'text-violet-400',
      accentColor: 'border-l-violet-500/50',
      accentBg: 'bg-violet-500/10',
      sparkData: [2600, 2650, 2700, 2750, 2810, 2870, 2934],
    },
  ]

  /* ── Severity & Pipeline data ── */
  const severityData = [
    { name: 'Critical', value: 18, color: '#ef4444' },
    { name: 'High', value: 42, color: '#f59e0b' },
    { name: 'Medium', value: 55, color: '#eab308' },
    { name: 'Low', value: 35, color: '#64748b' },
  ]

  const pipelineData = [
    { label: 'Open', count: 32, color: '#06b6d4', pct: 100 },
    { label: 'Investigating', count: 58, color: '#f59e0b', pct: 78 },
    { label: 'Chargesheet', count: 41, color: '#8b5cf6', pct: 54 },
    { label: 'Closed', count: 19, color: '#10b981', pct: 26 },
  ]

  function renderPipeline() {
    return (
      <div className="space-y-4">
        {/* Funnel bars */}
        <div className="space-y-2">
          {pipelineData.map((stage, i) => (
            <div key={stage.label}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] text-slate-400">{stage.label}</span>
                <span className="text-[11px] font-bold tabular-nums" style={{ color: stage.color }}>{stage.count}</span>
              </div>
              <div className="h-5 rounded-md overflow-hidden bg-white/[0.04] relative">
                <motion.div
                  className="h-full rounded-md"
                  style={{ background: `${stage.color}20`, borderLeft: `2px solid ${stage.color}`, boxShadow: `0 0 8px ${stage.color}15` }}
                  initial={{ width: 0 }}
                  animate={{ width: `${stage.pct}%` }}
                  transition={{ delay: 0.5 + i * 0.1, duration: 0.6, ease: 'easeOut' }}
                />
              </div>
            </div>
          ))}
        </div>
        {/* Conversion rates */}
        <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
          {pipelineData.slice(1).map((stage, i) => {
            const rate = Math.round((stage.count / pipelineData[i].count) * 100)
            return (
              <div key={stage.label} className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: stage.color }} />
                <span className="text-[9px] text-slate-500">{rate}% conversion</span>
                {i < pipelineData.length - 2 && <span className="text-[9px] text-slate-700 mx-1">→</span>}
              </div>
            )
          })}
        </div>
      </div>
    )
  }

  /* ── Latest 10 alerts (from both alerts + recentCases) ── */
  const allAlerts: AlertItem[] = [...alerts, ...d.recentCases]
    .reduce<AlertItem[]>((acc, cur) => {
      if (!acc.find((a) => a.id === cur.id)) acc.push(cur)
      return acc
    }, [])
    .slice(0, 10)

  /* ── District aggregation from available data ── */
  const districtMap: Record<string, number> = {}
  allAlerts.forEach((a) => {
    districtMap[a.district] = (districtMap[a.district] || 0) + 1
  })
  const districtRows: DistrictRow[] =
    Object.keys(districtMap).length >= 3
      ? Object.entries(districtMap)
          .map(([name, cases]) => ({ name, cases }))
          .sort((a, b) => b.cases - a.cases)
          .slice(0, 5)
      : DEMO_DISTRICTS
  const maxDistrictCases = Math.max(...districtRows.map((d) => d.cases), 1)

  /* ── District bar colors by rank ── */
  const DISTRICT_BAR_COLORS = ['#ef4444', '#f59e0b', '#eab308', '#10b981', '#10b981']

  /* ── THREATCON Score ── */
  const threatScore = useMemo(() => {
    const criticalCases = alerts.filter(a => a.priority === 'Critical').length
    const totalCases = stats.totalCases || 1
    const activeInvestigations = stats.activeInvestigations
    const newAlertsFactor = Math.min(1, alerts.length / 10)
    const raw = (criticalCases / totalCases * 40) + (activeInvestigations / totalCases * 30) + (newAlertsFactor * 30)
    return Math.round(Math.max(0, Math.min(100, raw)))
  }, [stats, alerts])

  const threatLevel = useMemo(() => getThreatLevel(threatScore), [threatScore])

  const [displayedScore, setDisplayedScore] = useState(0)
  useEffect(() => {
    let start: number | null = null
    let raf: number
    const duration = 1500
    const step = (ts: number) => {
      if (!start) start = ts
      const p = Math.min((ts - start) / duration, 1)
      const eased = 1 - Math.pow(1 - p, 3)
      setDisplayedScore(Math.round(eased * threatScore))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [threatScore])

  const gaugeArcPath = useMemo(
    () => describeArc(110, 110, 90, 225, 225 + (threatScore / 100) * 270),
    [threatScore],
  )
  /* ── ORACLE Intelligence Brief ── */
  const intelligenceBrief = useMemo(() => {
    const districtCounts: Record<string, number> = {}
    alerts.forEach(a => { districtCounts[a.district] = (districtCounts[a.district] || 0) + 1 })
    const topDistrict = Object.entries(districtCounts).sort((a, b) => b[1] - a[1])[0]

    const criticalCount = alerts.filter(a => a.priority === 'Critical').length
    const highCount = alerts.filter(a => a.priority === 'High').length

    const crimeCounts: Record<string, number> = {}
    alerts.forEach(a => { crimeCounts[a.crimeType] = (crimeCounts[a.crimeType] || 0) + 1 })
    const topCrime = Object.entries(crimeCounts).sort((a, b) => b[1] - a[1])[0]

    const lines: string[] = []
    if (topDistrict) lines.push(`${topDistrict[0]} reports highest alert volume`)
    if (criticalCount > 0) lines.push(`${criticalCount} critical incident${criticalCount > 1 ? 's' : ''} require immediate attention`)
    if (highCount > 0) lines.push(`${highCount} high-priority cases pending investigation`)
    if (topCrime) lines.push(`${topCrime[0]} emerges as dominant offense pattern`)
    if (d.hasRepeatAlerts) lines.push('Repeat offense pattern detected \u2014 cross-district coordination recommended')

    return lines.join('. ') + '.'
  }, [alerts, d.hasRepeatAlerts])

  const [displayedBrief, setDisplayedBrief] = useState('')
  useEffect(() => {
    let i = 0
    const interval = setInterval(() => {
      if (i < intelligenceBrief.length) {
        setDisplayedBrief(intelligenceBrief.slice(0, i + 1))
        i++
      } else {
        clearInterval(interval)
      }
    }, 25)
    return () => clearInterval(interval)
  }, [intelligenceBrief])

  /* ── Loading guard ── */
  if (loading) return <LoadingSkeleton />

  /* ═══════════════════════════════════════════════════════════════
     RENDER
     ═══════════════════════════════════════════════════════════════ */
  return (
    <div className="flex flex-col gap-6">
      {/* ── Section Label ── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center gap-2.5">
          <Shield className="size-4 text-emerald-400 neon-text-emerald" />
          <h2 className="text-[13px] font-semibold text-slate-300 tracking-[0.12em] uppercase">
            Command Center
          </h2>
          <Badge className="h-5 px-2 text-[9px] font-bold tracking-wider bg-emerald-500/15 text-emerald-400 border-emerald-500/30 flex items-center gap-1">
            <span className="relative flex size-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full size-1.5 bg-emerald-500" />
            </span>
            LIVE
          </Badge>
        </div>
        <span className="text-[10px] text-slate-600 tabular-nums">
          {new Date().toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          })}
        </span>
      </motion.div>

      {/* ── THREATCON + ORACLE ── */}
      <motion.div
        variants={sectionFade}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 lg:grid-cols-3 gap-4"
      >
        {/* THREATCON Gauge */}
        <div
          className="glass-card p-4 lg:col-span-1 relative flex items-center justify-center"
          style={{ borderColor: `${threatLevel.color}20` }}
        >
          <style>{`
            @keyframes threatGlow {
              0%, 100% { opacity: 0.3; transform: scale(1); }
              50% { opacity: 0.6; transform: scale(1.08); }
            }
            @keyframes cursorBlink {
              0%, 100% { opacity: 1; }
              50% { opacity: 0; }
            }
          `}</style>
          {/* Pulsing glow */}
          <div
            className="absolute w-36 h-36 rounded-full blur-3xl"
            style={{
              backgroundColor: `${threatLevel.color}20`,
              animation: 'threatGlow 3s ease-in-out infinite',
            }}
          />
          <div className="relative flex flex-col items-center">
            <svg width={220} height={220} viewBox="0 0 220 220">
              <defs>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="3" result="blur"/>
                  <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
                </filter>
              </defs>
              {/* Outer ring */}
              <circle cx="110" cy="110" r="92" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="1" />
              {/* Radar sweep line */}
              <line x1="110" y1="110" x2="110" y2="25" stroke={threatLevel.color} strokeWidth="1.5" opacity="0.3" style={{ transformOrigin: '110px 110px', animation: 'radar-sweep 4s linear infinite' }} />
              {/* Zone background arcs */}
              {THREAT_LEVELS.map((zone, i) => {
                const zoneStart = i === 0 ? 0 : THREAT_LEVELS[i - 1].max
                const zoneEnd = zone.max
                const arcStart = 225 + (zoneStart / 100) * 270
                const arcEnd = 225 + (zoneEnd / 100) * 270
                const zonePath = describeArc(110, 110, 90, arcStart, arcEnd)
                if (!zonePath) return null
                return (
                  <path
                    key={zone.label}
                    d={zonePath}
                    fill="none"
                    stroke={zone.color}
                    strokeWidth="8"
                    strokeLinecap="butt"
                    opacity={0.1}
                  />
                )
              })}
              {/* Tick marks every 10% */}
              {Array.from({ length: 11 }).map((_, i) => {
                const angle = 225 + (i / 10) * 270
                const inner = polarToCartesian(110, 110, 85, angle)
                const outer = polarToCartesian(110, 110, 95, angle)
                return (
                  <line
                    key={`tick-${i}`}
                    x1={inner.x}
                    y1={inner.y}
                    x2={outer.x}
                    y2={outer.y}
                    stroke="rgba(255,255,255,0.15)"
                    strokeWidth="1"
                  />
                )
              })}
              {/* Filled arc */}
              {gaugeArcPath && (
                <motion.path
                  d={gaugeArcPath}
                  fill="none"
                  stroke={threatLevel.color}
                  strokeWidth="8"
                  strokeLinecap="round"
                  pathLength={1}
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1.5, ease: 'easeOut' }}
                />
              )}
              {/* Score number */}
              <text
                x="110"
                y="100"
                textAnchor="middle"
                dominantBaseline="central"
                fill="white"
                fontSize="48"
                fontWeight="700"
                style={{ letterSpacing: '-0.02em' }}
                filter="url(#glow)"
              >
                {displayedScore}
              </text>
              {/* Threat label */}
              <text
                x="110"
                y="130"
                textAnchor="middle"
                fill={threatLevel.color}
                fontSize="12"
                fontWeight="700"
                style={{ letterSpacing: '0.1em' }}
              >
                {threatLevel.label}
              </text>
              {/* THREATCON label */}
              <text
                x="110"
                y="150"
                textAnchor="middle"
                fill="#475569"
                fontSize="10"
                fontWeight="600"
                style={{ letterSpacing: '0.15em' }}
              >
                THREATCON
              </text>
            </svg>
          </div>
        </div>

        {/* ORACLE Intelligence Brief */}
        <div className="glass-card p-4 lg:col-span-2 border-l-2 border-cyan-400/60 neon-box-cyan flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="size-3.5 text-cyan-400 neon-text-cyan" />
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
              AI Intelligence Brief
            </span>
            <span className="relative flex size-1.5 ml-1">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
              <span className="relative inline-flex rounded-full size-1.5 bg-cyan-500" />
            </span>
          </div>
          <div className="flex-1 flex items-start">
            <p className="text-[13px] text-slate-300 leading-relaxed">
              {displayedBrief}
              <span
                className="inline-block w-[2px] h-3.5 bg-cyan-400 ml-0.5 align-middle"
                style={{ animation: 'cursorBlink 1s step-end infinite' }}
              />
            </p>
          </div>
          <div className="flex items-center gap-1.5 mt-3 pt-2 border-t border-white/[0.04]">
            <Sparkles className="size-2.5 text-slate-700" />
            <span className="text-[9px] text-slate-700">Generated by CrimeSight AI v2.0</span>
          </div>
        </div>
      </motion.div>

      {/* ── KPI Cards ── */}
      <motion.div
        variants={cardContainer}
        initial="hidden"
        animate="show"
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {kpis.map((kpi) => {
          const Icon = kpi.icon
          const delta = formatDelta(kpi.delta)
          const glowClass = kpi.label === 'Total FIRs'
            ? 'stat-value-glow-cyan'
            : kpi.label === 'Active Investigations'
              ? 'stat-value-glow-amber'
              : kpi.label === 'Arrests Made'
                ? 'stat-value-glow-emerald'
                : 'stat-value-glow-violet'
          return (
            <motion.div
              key={kpi.label}
              variants={cardItem}
              className="holo-card"
            >
              <div className={`holo-card-inner group cursor-default border-l-2 ${kpi.accentColor}`}>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[9px] uppercase tracking-wider text-slate-500 font-medium">
                    {kpi.label}
                  </span>
                  <div className={`w-7 h-7 rounded-md flex items-center justify-center ${kpi.accentBg}`}>
                    <Icon className={`size-3.5 ${kpi.iconColor}`} />
                  </div>
                </div>
                <p className={`stat-value text-[32px] leading-none mb-2 ${glowClass}`}>
                  {kpi.value.toLocaleString('en-IN')}
                </p>
                <div className="flex items-end justify-between">
                  <span
                    className={`inline-flex items-center text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded ${delta.className}`}
                  >
                    {kpi.delta >= 0 ? (
                      <TrendingUp className="size-2.5 mr-0.5" />
                    ) : (
                      <TrendingUp className="size-2.5 mr-0.5 rotate-180" />
                    )}
                    {delta.text}
                  </span>
                  <MiniSparkline
                    data={kpi.sparkData}
                    color={kpi.delta >= 0 ? '#10b981' : '#ef4444'}
                    positive={kpi.delta >= 0}
                  />
                </div>
              </div>
            </motion.div>
          )
        })}
      </motion.div>

      {/* ── Severity Distribution + Case Pipeline ── */}
      <motion.div
        variants={sectionFade}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 lg:grid-cols-2 gap-4"
      >
        {/* Severity Donut */}
        <div className="glass-card p-4">
          <div className="flex items-center gap-2 mb-4">
            <AlertTriangle className="size-3.5 text-red-400 neon-text-red" />
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">Case Severity</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="w-32 h-32 shrink-0 relative">
              <div className="absolute inset-0 rounded-full" style={{ boxShadow: '0 0 20px rgba(239,68,68,0.1), 0 0 20px rgba(245,158,11,0.1)' }} />
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={severityData}
                    cx="50%"
                    cy="50%"
                    innerRadius={35}
                    outerRadius={55}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {severityData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2.5">
              {severityData.map(s => (
                <div key={s.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: s.color }} />
                    <span className="text-[11px] text-slate-400">{s.name}</span>
                  </div>
                  <span className="text-[12px] font-bold text-white tabular-nums">{s.value}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between">
                <span className="text-[10px] text-slate-500 uppercase tracking-wider">Total</span>
                <span className="text-[12px] font-bold text-slate-300 tabular-nums">{severityData.reduce((a, b) => a + b.value, 0)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Case Resolution Pipeline */}
        <div className="glass-card p-4">
          <div className="flex items-center gap-2 mb-4">
            <Activity className="size-3.5 text-emerald-400 neon-text-emerald" />
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">Case Pipeline</span>
          </div>
          {renderPipeline()}
        </div>
      </motion.div>

      {/* ── Two-column: Alerts + District Overview ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* ── Recent Alerts Feed ── */}
        <motion.div
          variants={sectionFade}
          initial="hidden"
          animate="show"
          className="lg:col-span-3 glass-card overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-white/[0.04] flex items-center gap-2">
            <AlertTriangle className="size-3.5 text-amber-400" />
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
              Recent Alerts
            </span>
            <Badge className="ml-auto h-4 px-1.5 text-[9px] font-bold bg-white/[0.06] text-slate-400 border-white/[0.08]">
              {allAlerts.length}
            </Badge>
          </div>
          <div className="max-h-96 overflow-y-auto custom-scrollbar">
            {allAlerts.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 text-slate-600">
                <AlertTriangle className="size-5 mb-2 opacity-40" />
                <p className="text-[11px]">No recent alerts</p>
              </div>
            )}
            <div className="divide-y divide-white/[0.03]">
              {allAlerts.map((alert, idx) => (
                <motion.div
                  key={`${alert.id}-${idx}`}
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 + idx * 0.04, duration: 0.25 }}
                  className={`px-4 py-3 hover:bg-white/[0.015] transition-colors ${alert.priority === 'Critical' ? 'alert-row-critical' : ''} ${alert.priority === 'High' ? 'alert-row-high' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    {/* Priority dot */}
                    <span
                      className={`mt-1.5 size-1.5 rounded-full shrink-0 ${PRIORITY_DOT[alert.priority] || PRIORITY_DOT.Low}`}
                      style={alert.priority === 'Critical' ? { boxShadow: '0 0 6px rgba(239,68,68,0.6)' } : undefined}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                        <button
                          onClick={() => navigateToFir(alert.id)}
                          className="text-[11px] font-mono font-medium text-emerald-400 hover:text-emerald-300 hover:underline underline-offset-2 transition-colors"
                        >
                          {alert.fir}
                        </button>
                        <Badge
                          className={`h-4 px-1.5 text-[9px] font-semibold border ${PRIORITY_STYLES[alert.priority] || PRIORITY_STYLES.Low}`}
                        >
                          {alert.priority}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        <span>{alert.crimeType}</span>
                        <span className="text-slate-700">·</span>
                        <button
                          onClick={() => navigateToDistrict(alert.district)}
                          className="flex items-center gap-0.5 hover:text-emerald-400 transition-colors"
                        >
                          <MapPin className="size-2.5" />
                          {alert.district}
                        </button>
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-600 tabular-nums shrink-0 pt-0.5">
                      {timeAgo(alert.date)}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>

        {/* ── District Overview ── */}
        <motion.div
          variants={sectionFade}
          initial="hidden"
          animate="show"
          className="lg:col-span-2 glass-card p-4"
        >
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="size-3.5 text-emerald-400 neon-text-emerald" />
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">
              District Overview
            </span>
            <span className="text-[9px] text-slate-600 ml-auto uppercase tracking-wider">Top 5</span>
          </div>
          <div className="space-y-3.5">
            {districtRows.map((dist, idx) => {
              const pct = Math.round((dist.cases / maxDistrictCases) * 100)
              return (
                <motion.div
                  key={dist.name}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.45 + idx * 0.06, duration: 0.3 }}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-500 tabular-nums w-3">
                        {idx + 1}
                      </span>
                      <button
                        onClick={() => navigateToDistrict(dist.name)}
                        className="text-[11px] text-slate-300 font-medium truncate max-w-[140px] hover:text-emerald-400 transition-colors text-left"
                      >
                        {dist.name}
                      </button>
                    </div>
                    <span className="text-[11px] text-slate-400 tabular-nums font-semibold">
                      {dist.cases.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="ml-5">
                    <div className="threat-bar">
                      <motion.div
                        className="threat-bar-fill"
                        style={{
                          width: `${pct}%`,
                          background: `linear-gradient(90deg, ${DISTRICT_BAR_COLORS[idx]}, ${DISTRICT_BAR_COLORS[idx]}80)`,
                          boxShadow: `0 0 10px ${DISTRICT_BAR_COLORS[idx]}40`
                        }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ delay: 0.55 + idx * 0.06, duration: 0.5, ease: 'easeOut' }}
                      />
                    </div>
                  </div>
                </motion.div>
              )
            })}
          </div>
        </motion.div>
      </div>
    </div>
  )
}