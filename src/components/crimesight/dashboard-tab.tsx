'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  TrendingUp,
  Shield,
  Users,
  MapPin,
} from 'lucide-react'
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

  /* ── Loading ── */
  if (loading) return <LoadingSkeleton />

  /* ── Fallback guard ── */
  const d = data ?? DEMO_DATA
  const { stats, alerts } = d

  /* ── KPI definitions ── */
  const kpis: (KpiData & { icon: typeof Shield; iconColor: string })[] = [
    {
      label: 'Total FIRs',
      value: stats.totalCases,
      delta: DEMO_DELTAS['Total FIRs'],
      icon: Shield,
      iconColor: 'text-slate-300',
    },
    {
      label: 'Active Investigations',
      value: stats.activeInvestigations,
      delta: DEMO_DELTAS['Active Investigations'],
      icon: TrendingUp,
      iconColor: 'text-amber-400',
    },
    {
      label: 'Arrests Made',
      value: stats.arrests,
      delta: DEMO_DELTAS['Arrests Made'],
      icon: Users,
      iconColor: 'text-emerald-400',
    },
    {
      label: 'Chargesheets Filed',
      value: stats.chargesheets,
      delta: DEMO_DELTAS['Chargesheets Filed'],
      icon: AlertTriangle,
      iconColor: 'text-cyan-400',
    },
  ]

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
          <Shield className="size-4 text-emerald-400" />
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
          return (
            <motion.div
              key={kpi.label}
              variants={cardItem}
              className="glass-card p-4 group cursor-default"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-medium">
                  {kpi.label}
                </span>
                <Icon className={`size-3.5 ${kpi.iconColor} opacity-50 group-hover:opacity-80 transition-opacity`} />
              </div>
              <p className="stat-value text-[28px] leading-none text-white mb-2">
                {kpi.value.toLocaleString('en-IN')}
              </p>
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
            </motion.div>
          )
        })}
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
                  className="px-4 py-3 hover:bg-white/[0.015] transition-colors"
                >
                  <div className="flex items-start gap-3">
                    {/* Priority dot */}
                    <span
                      className={`mt-1.5 size-1.5 rounded-full shrink-0 ${PRIORITY_DOT[alert.priority] || PRIORITY_DOT.Low}`}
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
            <MapPin className="size-3.5 text-emerald-400" />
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
                        className="threat-bar-fill bg-emerald-500/70"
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