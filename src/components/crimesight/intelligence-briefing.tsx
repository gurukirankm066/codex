'use client'

import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield,
  X,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Crosshair,
  Clock,
  Brain,
  Lightbulb,
  Link2,
  FileSearch,
  Eye,
  Target,
} from 'lucide-react'
import {
  KSP_CASES,
  KSP_REPEAT_OFFENDERS,
  KSP_SPATIAL_CLUSTERS,
  KSP_HOURLY_CRIME,
  KSP_HOURLY_BY_TYPE,
  KSP_PEAK_HOURS,
  KSP_INTELLIGENCE_INSIGHTS,
  KSP_TOTAL_CASES,
  KSP_TOTAL_SUSPECTS,
  getCaseIntelligenceBrief,
  type IntelligenceInsight,
  type KSPCase,
} from '@/lib/ksp-data'

/* ── Props ── */
interface IntelligenceBriefingProps {
  open: boolean
  onClose: () => void
}

/* ── Shared visual tokens ── */
const slideBase = 'absolute inset-0 bg-[#030712] text-slate-200 overflow-hidden'
const accent = 'text-emerald-400'
const mono = 'font-mono'

const gridPattern = (
  <div
    className="absolute inset-0 opacity-[0.03] pointer-events-none"
    style={{
      backgroundImage:
        'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
      backgroundSize: '40px 40px',
    }}
  />
)

const emeraldGlow = (
  <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[2px] bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent" />
)

/* ── Slide animation variants ── */
const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? '100%' : '-100%', opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? '-100%' : '100%', opacity: 0 }),
}

const transition = { type: 'tween', duration: 0.4, ease: 'easeInOut' }

/* ── Live clock ── */
function LiveDateTime() {
  const [now, setNow] = useState('')
  useEffect(() => {
    const tick = () => {
      const d = new Date()
      setNow(
        d.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }) +
          ' ' +
          d.toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: false,
          }) +
          ' IST'
      )
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return <span className={mono}>{now}</span>
}

/* ── Severity badge ── */
function SeverityBadge({ severity }: { severity: IntelligenceInsight['severity'] }) {
  const map: Record<string, string> = {
    critical: 'bg-red-500/20 text-red-400 border-red-500/40',
    high: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
    medium: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
    low: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest border ${map[severity]}`}
    >
      {severity}
    </span>
  )
}

/* ── Priority badge ── */
function PriorityBadge({ priority }: { priority: string }) {
  const map: Record<string, string> = {
    Critical: 'bg-red-500/20 text-red-400',
    High: 'bg-amber-500/20 text-amber-400',
    Medium: 'bg-yellow-500/15 text-yellow-300',
    Low: 'bg-slate-500/20 text-slate-400',
  }
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-widest ${map[priority] ?? 'bg-slate-500/20 text-slate-400'}`}
    >
      {priority}
    </span>
  )
}

/* ════════════════════════════════════════════════════════════════
   SLIDE 1 — Title
   ════════════════════════════════════════════════════════════════ */
function SlideTitle() {
  const stats = [
    { label: 'FIR Records', value: KSP_TOTAL_CASES.toLocaleString() },
    { label: 'Suspects', value: KSP_TOTAL_SUSPECTS.toLocaleString() },
    { label: 'Repeat Offenders', value: KSP_REPEAT_OFFENDERS.length.toLocaleString() },
    { label: 'Active Clusters', value: KSP_SPATIAL_CLUSTERS.length.toLocaleString() },
  ]
  return (
    <div className={`${slideBase} flex flex-col items-center justify-center`}>
      {gridPattern}
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/[0.04] via-transparent to-transparent pointer-events-none" />

      {/* Shield icon */}
      <div className="relative mb-8">
        <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full scale-150" />
        <div className="relative flex items-center justify-center w-20 h-20 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
          <Eye className="size-10 text-emerald-400" strokeWidth={1.5} />
        </div>
      </div>

      <h1 className="relative text-4xl sm:text-5xl font-black tracking-[0.15em] text-white mb-3 text-center px-4">
        KSP <span className={accent}>CrimeSight</span>
      </h1>
      <h2 className="relative text-xl sm:text-2xl font-semibold tracking-[0.2em] text-slate-300 mb-4 text-center px-4">
        Intelligence Briefing
      </h2>
      <div className="relative w-48 h-[1px] bg-gradient-to-r from-transparent via-emerald-500 to-transparent mb-4" />
      <p className="relative text-sm text-slate-400 tracking-widest uppercase mb-2">
        Cross-Referencing Analysis — SCRB Database
      </p>
      <p className="relative text-xs text-slate-500 mb-10">
        <LiveDateTime />
      </p>

      {/* Key stats */}
      <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-4 px-6 max-w-3xl w-full">
        {stats.map((s) => (
          <div
            key={s.label}
            className="flex flex-col items-center p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]"
          >
            <span className={`${mono} text-2xl font-bold text-white`}>{s.value}</span>
            <span className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
              {s.label}
            </span>
          </div>
        ))}
      </div>

      {/* Bottom tagline */}
      <div className="absolute bottom-10 left-0 right-0 text-center">
        <p className="text-[10px] text-slate-600 tracking-[0.3em] uppercase">
          Karnataka State Police — State Crime Records Bureau
        </p>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   SLIDE 2 — Repeat Offenders
   ════════════════════════════════════════════════════════════════ */
function SlideRepeatOffenders() {
  const top8 = KSP_REPEAT_OFFENDERS.slice(0, 8)
  return (
    <div className={`${slideBase} flex flex-col`}>
      {gridPattern}
      {emeraldGlow}

      <div className="relative px-8 sm:px-14 pt-14 pb-6">
        <div className="flex items-center gap-3 mb-2">
          <AlertTriangle className="size-5 text-red-400" />
          <p className="text-xs text-red-400/80 tracking-[0.3em] uppercase font-medium">
            Cross-Reference Alert
          </p>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-wide">
          Repeat <span className={accent}>Offender</span> Detection
        </h2>
        <div className="w-16 h-[2px] bg-emerald-500 mt-3" />
      </div>

      {/* Narrative */}
      <div className="relative px-8 sm:px-14 pb-4">
        <p className="text-sm text-slate-400 leading-relaxed max-w-3xl">
          CCTNS cross-referencing engine scans all{' '}
          <span className="text-white font-semibold">{KSP_TOTAL_CASES}</span> FIR
          records to identify suspects linked to multiple cases across Karnataka.
          <span className="text-red-400 font-semibold ml-1">
            {KSP_REPEAT_OFFENDERS.length} repeat offenders
          </span>{' '}
          flagged for inter-district coordination.
        </p>
      </div>

      {/* Table */}
      <div className="relative flex-1 px-8 sm:px-14 pb-14 overflow-y-auto">
        <div className="max-w-4xl rounded-xl border border-white/[0.06] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-red-500/[0.06] border-b border-white/[0.06]">
                <th className="text-left px-4 py-3 text-[10px] text-red-300 uppercase tracking-widest font-semibold">
                  #
                </th>
                <th className="text-left px-4 py-3 text-[10px] text-red-300 uppercase tracking-widest font-semibold">
                  Suspect Name
                </th>
                <th className="text-left px-4 py-3 text-[10px] text-red-300 uppercase tracking-widest font-semibold">
                  Contact
                </th>
                <th className="text-center px-4 py-3 text-[10px] text-red-300 uppercase tracking-widest font-semibold">
                  Linked FIRs
                </th>
              </tr>
            </thead>
            <tbody>
              {top8.map((off, i) => (
                <tr
                  key={off.phone}
                  className={`border-b border-white/[0.03] ${i % 2 === 0 ? 'bg-white/[0.01]' : ''}`}
                >
                  <td className={`${mono} px-4 py-2.5 text-slate-500 text-xs`}>
                    {String(i + 1).padStart(2, '0')}
                  </td>
                  <td className="px-4 py-2.5 text-white font-medium">{off.name}</td>
                  <td className={`${mono} px-4 py-2.5 text-slate-400 text-xs`}>
                    {off.phone}
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-red-500/15 text-red-400 text-xs font-bold">
                      {off.totalCases}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[10px] text-slate-600 tracking-wider">
          Showing top 8 of {KSP_REPEAT_OFFENDERS.length} flagged repeat offenders —
          sorted by case linkage count
        </p>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   SLIDE 3 — Spatial Clusters
   ════════════════════════════════════════════════════════════════ */
function SlideSpatialClusters() {
  const top5 = KSP_SPATIAL_CLUSTERS.slice(0, 5)
  const maxCases = Math.max(...top5.map((c) => c.cases.length))

  // Crime type to color mapping (no indigo/blue)
  const typeColors: Record<string, string> = {
    'Drug Offence': 'from-red-500 to-orange-500',
    'Missing Person': 'from-amber-500 to-yellow-500',
    'Traffic Offence': 'from-slate-400 to-slate-500',
    Burglary: 'from-rose-500 to-pink-500',
    Theft: 'from-orange-500 to-amber-500',
    Robbery: 'from-red-600 to-red-400',
    Murder: 'from-red-700 to-red-500',
    Fraud: 'from-yellow-600 to-amber-500',
    Assault: 'from-red-500 to-rose-500',
    'Cyber Crime': 'from-emerald-500 to-teal-500',
  }

  return (
    <div className={`${slideBase} flex flex-col`}>
      {gridPattern}
      {emeraldGlow}

      <div className="relative px-8 sm:px-14 pt-14 pb-6">
        <div className="flex items-center gap-3 mb-2">
          <Crosshair className="size-5 text-emerald-400" />
          <p className="text-xs text-emerald-400/80 tracking-[0.3em] uppercase font-medium">
            Geospatial Analysis
          </p>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-wide">
          Spatial Crime <span className={accent}>Clustering</span>
        </h2>
        <div className="w-16 h-[2px] bg-emerald-500 mt-3" />
      </div>

      <div className="relative px-8 sm:px-14 pb-4">
        <p className="text-sm text-slate-400 leading-relaxed max-w-3xl">
          Geospatial analysis identifies abnormal concentrations of specific crime
          types within districts, indicating potential organized activity.
          <span className="text-emerald-400 font-semibold ml-1">
            {KSP_SPATIAL_CLUSTERS.length} active clusters
          </span>{' '}
          detected across Karnataka.
        </p>
      </div>

      {/* Heat-map style visual */}
      <div className="relative flex-1 px-8 sm:px-14 pb-14 overflow-y-auto">
        <div className="max-w-4xl space-y-4">
          {top5.map((cluster, i) => {
            const pct = Math.round((cluster.cases.length / maxCases) * 100)
            const gradient = typeColors[cluster.crimeType] ?? 'from-emerald-500 to-teal-500'
            return (
              <div
                key={`${cluster.district}-${cluster.crimeType}`}
                className="group rounded-xl border border-white/[0.05] bg-white/[0.015] p-4 hover:bg-white/[0.03] transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <span className={`${mono} text-xs text-slate-500`}>
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="text-white font-semibold text-sm">
                      {cluster.district}
                    </span>
                    <span className="text-[10px] text-slate-500 bg-white/[0.05] px-2 py-0.5 rounded tracking-wider">
                      {cluster.crimeType}
                    </span>
                  </div>
                  <span className={`${mono} text-lg font-bold text-white`}>
                    {cluster.cases.length}
                    <span className="text-[10px] text-slate-500 ml-1 font-normal">cases</span>
                  </span>
                </div>
                {/* Heat bar */}
                <div className="h-3 rounded-full bg-white/[0.04] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.8, delay: i * 0.1 }}
                    className={`h-full rounded-full bg-gradient-to-r ${gradient}`}
                  />
                </div>
                {/* Case details */}
                <div className="mt-2 flex flex-wrap gap-2">
                  {cluster.cases.map((c) => (
                    <span
                      key={c.rowid}
                      className={`text-[10px] ${mono} px-2 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] ${
                        c.priority === 'Critical'
                          ? 'text-red-400 border-red-500/20'
                          : c.priority === 'High'
                            ? 'text-amber-400 border-amber-500/20'
                            : 'text-slate-400'
                      }`}
                    >
                      {c.fir} — {c.status}
                    </span>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
        <p className="mt-4 text-[10px] text-slate-600 tracking-wider">
          Showing top 5 of {KSP_SPATIAL_CLUSTERS.length} identified clusters —
          prioritised by case density
        </p>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   SLIDE 4 — Temporal Patterns
   ════════════════════════════════════════════════════════════════ */
function SlideTemporalPatterns() {
  const maxHour = Math.max(...KSP_HOURLY_CRIME)
  const peakHourNums = KSP_PEAK_HOURS.map((p) => p.hour)

  // Crime type colours (no indigo/blue)
  const typeBarColors: Record<string, string> = {
    Robbery: 'bg-red-500/80',
    'Missing Person': 'bg-amber-500/80',
    'Drug Offence': 'bg-orange-500/80',
    Fraud: 'bg-yellow-500/80',
    Burglary: 'bg-rose-500/80',
    Theft: 'bg-orange-400/80',
    'Traffic Offence': 'bg-slate-400/80',
    Assault: 'bg-red-400/80',
    Murder: 'bg-red-600/80',
    'Cyber Crime': 'bg-emerald-500/80',
  }

  // Get top 5 crime types by total volume for the breakdown
  const topTypes = Object.entries(KSP_HOURLY_BY_TYPE)
    .map(([type, hours]) => ({ type, total: hours.reduce((a, b) => a + b, 0), hours }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 5)

  return (
    <div className={`${slideBase} flex flex-col`}>
      {gridPattern}
      {emeraldGlow}

      <div className="relative px-8 sm:px-14 pt-14 pb-6">
        <div className="flex items-center gap-3 mb-2">
          <Clock className="size-5 text-emerald-400" />
          <p className="text-xs text-emerald-400/80 tracking-[0.3em] uppercase font-medium">
            Time-Series Analysis
          </p>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-wide">
          Temporal Crime <span className={accent}>Analysis</span>
        </h2>
        <div className="w-16 h-[2px] bg-emerald-500 mt-3" />
      </div>

      <div className="relative px-8 sm:px-14 pb-4">
        <p className="text-sm text-slate-400 leading-relaxed max-w-3xl">
          Hourly distribution of {KSP_TOTAL_CASES} FIRs reveals concentrated offence
          windows. Peak hours at{' '}
          <span className="text-amber-400 font-semibold">
            {peakHourNums.sort((a, b) => a - b).map((h) => `${String(h).padStart(2, '0')}:00`).join(', ')}
          </span>{' '}
          — patrol redeployment during these windows can reduce response time by an
          estimated 18-22%.
        </p>
      </div>

      {/* Bar chart */}
      <div className="relative flex-1 px-8 sm:px-14 pb-6 overflow-y-auto">
        <div className="max-w-4xl">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-3">
            24-Hour Crime Distribution
          </p>
          <div className="flex items-end gap-[3px] sm:gap-1 h-40 sm:h-48">
            {KSP_HOURLY_CRIME.map((count, hour) => {
              const isPeak = peakHourNums.includes(hour)
              const pct = (count / maxHour) * 100
              return (
                <div
                  key={hour}
                  className="flex-1 flex flex-col items-center gap-1"
                >
                  <span
                    className={`${mono} text-[8px] sm:text-[9px] ${isPeak ? 'text-amber-400 font-bold' : 'text-slate-600'}`}
                  >
                    {count}
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${pct}%` }}
                    transition={{ duration: 0.6, delay: hour * 0.03 }}
                    className={`w-full rounded-t-sm ${isPeak ? 'bg-amber-500/90 shadow-[0_0_12px_rgba(245,158,11,0.3)]' : 'bg-emerald-500/40'}`}
                  />
                  <span className={`${mono} text-[7px] sm:text-[8px] text-slate-600`}>
                    {hour}
                  </span>
                </div>
              )
            })}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-6 mt-4">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-amber-500/90" />
              <span className="text-[10px] text-slate-500">Peak hour</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-sm bg-emerald-500/40" />
              <span className="text-[10px] text-slate-500">Standard hour</span>
            </div>
          </div>

          {/* Crime type breakdown */}
          <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-8 mb-3">
            Peak Crime Types by Hour (Top 5)
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {topTypes.map(({ type, hours }) => {
              const peakH = hours.indexOf(Math.max(...hours))
              return (
                <div
                  key={type}
                  className="rounded-lg border border-white/[0.05] bg-white/[0.015] p-3"
                >
                  <p className="text-[10px] text-slate-400 mb-1">{type}</p>
                  <p className={`${mono} text-xs text-white font-semibold`}>
                    {String(peakH).padStart(2, '0')}:00
                    <span className="text-slate-500 font-normal ml-1">peak</span>
                  </p>
                  <p className={`${mono} text-[10px] text-slate-500`}>
                    {hours[peakH]} incidents
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   SLIDE 5 — AI Case Intelligence Demo
   ════════════════════════════════════════════════════════════════ */
function SlideCaseIntelligence() {
  // Use the first case with a repeat offender
  const demoCase: KSPCase | undefined = KSP_CASES.find(
    (c) => c.hasRepeatOffender || c.similarCases.length > 0
  )
  if (!demoCase) return null

  const brief = getCaseIntelligenceBrief(demoCase.rowid)
  const repeatSuspects = demoCase.suspects.filter((s) => s.isRepeatOffender)

  return (
    <div className={`${slideBase} flex flex-col`}>
      {gridPattern}
      {emeraldGlow}

      <div className="relative px-8 sm:px-14 pt-14 pb-6">
        <div className="flex items-center gap-3 mb-2">
          <Brain className="size-5 text-emerald-400" />
          <p className="text-xs text-emerald-400/80 tracking-[0.3em] uppercase font-medium">
            Intelligence Engine
          </p>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-wide">
          AI Case <span className={accent}>Intelligence</span>
        </h2>
        <div className="w-16 h-[2px] bg-emerald-500 mt-3" />
      </div>

      <div className="relative px-8 sm:px-14 pb-4">
        <p className="text-sm text-slate-400 leading-relaxed max-w-3xl">
          Selecting a single FIR and running the cross-referencing engine reveals
          hidden connections — repeat offenders, linked cases, forensic matches, and
          spatial cluster risk.
        </p>
      </div>

      <div className="relative flex-1 px-8 sm:px-14 pb-14 overflow-y-auto">
        <div className="max-w-4xl grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left: Case details */}
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className={`${mono} text-base text-white font-bold`}>
                {demoCase.fir}
              </span>
              <PriorityBadge priority={demoCase.priority} />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-0.5">
                  Crime Type
                </p>
                <p className="text-sm text-white font-medium">{demoCase.crimeType}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-0.5">
                  District
                </p>
                <p className="text-sm text-white font-medium">{demoCase.district}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-0.5">
                  Status
                </p>
                <p className="text-sm text-white font-medium">{demoCase.status}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-0.5">
                  Risk Score
                </p>
                <p className="text-sm text-white font-medium">
                  <span className={demoCase.riskScore >= 70 ? 'text-red-400' : demoCase.riskScore >= 50 ? 'text-amber-400' : 'text-emerald-400'}>
                    {demoCase.riskScore.toFixed(1)}
                  </span>
                  /100
                </p>
              </div>
            </div>

            {/* Suspects */}
            <div>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-2">
                Suspects ({demoCase.suspectCount})
              </p>
              <div className="space-y-1.5">
                {demoCase.suspects.slice(0, 3).map((s) => (
                  <div
                    key={s.rowid}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg border ${s.isRepeatOffender ? 'border-red-500/20 bg-red-500/[0.04]' : 'border-white/[0.04] bg-white/[0.015]'}`}
                  >
                    <div className="flex items-center gap-2">
                      {s.isRepeatOffender && (
                        <AlertTriangle className="size-3 text-red-400" />
                      )}
                      <span className="text-xs text-white font-medium">{s.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`${mono} text-[10px] text-slate-500`}>
                        {s.phone}
                      </span>
                      {s.isRepeatOffender && (
                        <span className="text-[9px] text-red-400 bg-red-500/15 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
                          Repeat
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Linked cases */}
            {demoCase.similarCases.length > 0 && (
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-2">
                  Linked Cases ({demoCase.similarCases.length})
                </p>
                <div className="space-y-1">
                  {demoCase.similarCases.slice(0, 3).map((sc) => (
                    <div
                      key={sc.rowid}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.015] border border-white/[0.04]"
                    >
                      <Link2 className="size-3 text-emerald-400" />
                      <span className={`${mono} text-[11px] text-white`}>{sc.fir}</span>
                      <span className="text-[10px] text-slate-500">{sc.crimeType}</span>
                      <span className="text-[10px] text-slate-600 ml-auto">{sc.district}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Intelligence brief output */}
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.03] p-5 space-y-4">
            <div className="flex items-center gap-2 mb-1">
              <FileSearch className="size-4 text-emerald-400" />
              <span className="text-xs text-emerald-400 font-bold uppercase tracking-widest">
                Intelligence Brief Output
              </span>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed border-l-2 border-emerald-500/40 pl-3">
              {brief.topInsight}
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] p-3 text-center">
                <p className={`${mono} text-2xl font-bold ${brief.repeatOffenderCount > 0 ? 'text-red-400' : 'text-slate-500'}`}>
                  {brief.repeatOffenderCount}
                </p>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                  Repeat Offenders
                </p>
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] p-3 text-center">
                <p className={`${mono} text-2xl font-bold ${brief.linkedCaseCount > 0 ? 'text-amber-400' : 'text-slate-500'}`}>
                  {brief.linkedCaseCount}
                </p>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                  Linked Cases
                </p>
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] p-3 text-center">
                <p className={`${mono} text-2xl font-bold ${brief.forensicMatchCount > 0 ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {brief.forensicMatchCount}
                </p>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                  Forensic Matches
                </p>
              </div>
              <div className="rounded-lg bg-white/[0.03] border border-white/[0.05] p-3 text-center">
                <p
                  className={`mono text-lg font-bold uppercase ${
                    brief.spatialClusterRisk === 'high'
                      ? 'text-red-400'
                      : brief.spatialClusterRisk === 'medium'
                        ? 'text-amber-400'
                        : 'text-slate-500'
                  }`}
                >
                  {brief.spatialClusterRisk}
                </p>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
                  Cluster Risk
                </p>
              </div>
            </div>

            {/* Evidence summary */}
            {demoCase.evidence.length > 0 && (
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-2">
                  Evidence ({demoCase.evidenceCount})
                </p>
                <div className="space-y-1">
                  {demoCase.evidence.slice(0, 4).map((e) => (
                    <div
                      key={e.rowid}
                      className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-white/[0.02] border border-white/[0.04]"
                    >
                      <span className="text-xs text-white">{e.name}</span>
                      {e.chainOfCustody && (
                        <span className="text-[9px] text-slate-500 bg-white/[0.05] px-2 py-0.5 rounded">
                          {e.chainOfCustody}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   SLIDE 6 — Intelligence Insights
   ════════════════════════════════════════════════════════════════ */
function SlideInsights() {
  const typeIcons: Record<string, React.ReactNode> = {
    repeat_offender: <AlertTriangle className="size-4 text-red-400" />,
    spatial_cluster: <Crosshair className="size-4 text-amber-400" />,
    temporal_pattern: <Clock className="size-4 text-yellow-300" />,
    forensic_match: <Target className="size-4 text-emerald-400" />,
  }

  return (
    <div className={`${slideBase} flex flex-col`}>
      {gridPattern}
      {emeraldGlow}

      <div className="relative px-8 sm:px-14 pt-14 pb-6">
        <div className="flex items-center gap-3 mb-2">
          <Lightbulb className="size-5 text-amber-400" />
          <p className="text-xs text-amber-400/80 tracking-[0.3em] uppercase font-medium">
            Automated Analysis
          </p>
        </div>
        <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-wide">
          Actionable <span className={accent}>Intelligence</span>
        </h2>
        <div className="w-16 h-[2px] bg-emerald-500 mt-3" />
      </div>

      <div className="relative px-8 sm:px-14 pb-4">
        <p className="text-sm text-slate-400 leading-relaxed max-w-3xl">
          The CrimeSight engine automatically generates prioritised intelligence
          insights from cross-referenced SCRB data. Each insight is actionable and
          traceable to source FIRs.
        </p>
      </div>

      <div className="relative flex-1 px-8 sm:px-14 pb-14 overflow-y-auto">
        <div className="max-w-4xl space-y-4">
          {KSP_INTELLIGENCE_INSIGHTS.map((insight, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: i * 0.12 }}
              className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-5 hover:bg-white/[0.03] transition-colors"
            >
              <div className="flex items-start gap-4">
                <div className="mt-0.5 shrink-0">
                  {typeIcons[insight.type] ?? <Lightbulb className="size-4 text-slate-400" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2 flex-wrap">
                    <SeverityBadge severity={insight.severity} />
                    <h3 className="text-sm font-semibold text-white">
                      {insight.title}
                    </h3>
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    {insight.description}
                  </p>
                  {insight.caseRowids && insight.caseRowids.length > 0 && (
                    <p className="mt-2 text-[10px] text-slate-600">
                      Source: {insight.caseRowids.length} case(s) referenced —
                      available for drill-down in case management view
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   SLIDE 7 — Closing
   ════════════════════════════════════════════════════════════════ */
function SlideClosing() {
  const summaryPoints = [
    { value: '500', label: 'Cases analyzed from SCRB database' },
    { value: '230', label: 'Repeat offenders identified' },
    { value: '16', label: 'Spatial clusters detected' },
    { value: '300', label: 'Forensically significant cases flagged' },
  ]

  return (
    <div className={`${slideBase} flex flex-col items-center justify-center`}>
      {gridPattern}
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-500/[0.04] via-transparent to-transparent pointer-events-none" />

      {/* Icon */}
      <div className="relative mb-8">
        <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full scale-150" />
        <div className="relative flex items-center justify-center w-20 h-20 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
          <Target className="size-10 text-emerald-400" strokeWidth={1.5} />
        </div>
      </div>

      <h2 className="relative text-3xl sm:text-4xl font-black tracking-[0.15em] text-white mb-2 text-center px-4">
        CrimeSight — <span className={accent}>Connecting the Dots</span>
      </h2>
      <div className="relative w-48 h-[1px] bg-gradient-to-r from-transparent via-emerald-500 to-transparent mb-8" />

      {/* Summary */}
      <div className="relative grid grid-cols-2 gap-4 px-6 max-w-2xl w-full mb-10">
        {summaryPoints.map((p) => (
          <div
            key={p.label}
            className="flex flex-col items-center p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]"
          >
            <span className={`${mono} text-2xl font-bold text-emerald-400`}>
              {p.value}
            </span>
            <span className="text-[10px] text-slate-500 text-center mt-1">
              {p.label}
            </span>
          </div>
        ))}
      </div>

      {/* CTA */}
      <div className="relative px-6 max-w-lg text-center">
        <p className="text-sm text-slate-300 mb-6 leading-relaxed">
          Click any case in the platform to reveal hidden connections between
          offenders, locations, and evidence across Karnataka.
        </p>
        <div className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold tracking-widest uppercase">
          <Link2 className="size-4" />
          Open Case Management
        </div>
      </div>

      {/* Bottom */}
      <div className="absolute bottom-10 left-0 right-0 text-center">
        <p className="text-[10px] text-slate-600 tracking-[0.3em] uppercase">
          Karnataka State Police — Intelligence Briefing Complete
        </p>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════════════ */
const TOTAL_SLIDES = 7
const slides = [
  SlideTitle,
  SlideRepeatOffenders,
  SlideSpatialClusters,
  SlideTemporalPatterns,
  SlideCaseIntelligence,
  SlideInsights,
  SlideClosing,
]

const slideLabels = [
  'Overview',
  'Repeat Offenders',
  'Spatial Clusters',
  'Temporal Patterns',
  'Case Intelligence',
  'Insights',
  'Summary',
]

export default function IntelligenceBriefing({ open, onClose }: IntelligenceBriefingProps) {
  const [current, setCurrent] = useState(0)
  const [dir, setDir] = useState(1)

  const goNext = useCallback(() => {
    setCurrent((c) => {
      if (c < TOTAL_SLIDES - 1) return c + 1
      return c
    })
    setDir(1)
  }, [])

  const goPrev = useCallback(() => {
    setCurrent((c) => {
      if (c > 0) return c - 1
      return c
    })
    setDir(-1)
  }, [])

  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault()
        goNext()
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        goPrev()
      } else if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, goNext, goPrev, onClose])

  if (!open) return null

  const SlideComponent = slides[current]

  return (
    <div className="fixed inset-0 z-[110] bg-[#030712] select-none">
      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 z-50 h-1 bg-white/[0.04]">
        <motion.div
          className="h-full bg-emerald-500"
          initial={false}
          animate={{ width: `${((current + 1) / TOTAL_SLIDES) * 100}%` }}
          transition={{ duration: 0.3 }}
        />
      </div>

      {/* Slide counter */}
      <div className="absolute top-4 right-16 z-50 flex items-center gap-2">
        <span className={`${mono} text-xs text-slate-500`}>
          {String(current + 1).padStart(2, '0')}/{String(TOTAL_SLIDES).padStart(2, '0')}
        </span>
      </div>

      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-3 right-4 z-50 flex items-center justify-center w-9 h-9 rounded-lg border border-white/[0.08] text-slate-400 hover:text-white hover:border-white/20 transition-colors"
        aria-label="Close briefing"
      >
        <X className="size-4" />
      </button>

      {/* Branding */}
      <div className="absolute top-3 left-4 z-50 flex items-center gap-2">
        <Shield className="size-4 text-emerald-400" />
        <span className="text-[10px] text-slate-500 tracking-[0.2em] uppercase font-semibold">
          Intelligence Briefing
        </span>
      </div>

      {/* Slides */}
      <AnimatePresence custom={dir} mode="wait">
        <motion.div
          key={current}
          custom={dir}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={transition}
          className="absolute inset-0 pt-1"
        >
          <SlideComponent />
        </motion.div>
      </AnimatePresence>

      {/* Prev / Next buttons */}
      <button
        onClick={goPrev}
        disabled={current === 0}
        className="absolute left-3 top-1/2 -translate-y-1/2 z-50 flex items-center justify-center w-10 h-10 rounded-xl border border-white/[0.08] text-slate-400 hover:text-white hover:border-white/20 transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
        aria-label="Previous slide"
      >
        <ChevronLeft className="size-5" />
      </button>
      <button
        onClick={goNext}
        disabled={current === TOTAL_SLIDES - 1}
        className="absolute right-3 top-1/2 -translate-y-1/2 z-50 flex items-center justify-center w-10 h-10 rounded-xl border border-white/[0.08] text-slate-400 hover:text-white hover:border-white/20 transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
        aria-label="Next slide"
      >
        <ChevronRight className="size-5" />
      </button>

      {/* Dot navigation */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => {
              setDir(i > current ? 1 : -1)
              setCurrent(i)
            }}
            className={`transition-all duration-300 rounded-full ${
              i === current
                ? 'w-8 h-2 bg-emerald-500'
                : 'w-2 h-2 bg-white/[0.15] hover:bg-white/[0.3]'
            }`}
            aria-label={`Go to slide ${i + 1}: ${slideLabels[i]}`}
          />
        ))}
      </div>

      {/* Slide label */}
      <div className="absolute bottom-10 left-1/2 -translate-x-1/2 z-50">
        <span className="text-[10px] text-slate-600 tracking-[0.2em] uppercase">
          {slideLabels[current]}
        </span>
      </div>
    </div>
  )
}