'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Shield,
  X,
  ChevronRight,
  AlertTriangle,
  Crosshair,
  Clock,
  Users,
  Fingerprint,
  MapPin,
  FileText,
  Network,
  CheckCircle2,
  ArrowRight,
  Database,
  Zap,
  Target,
  ShieldCheck,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  KSP_CASES,
  KSP_REPEAT_OFFENDERS,
  KSP_SPATIAL_CLUSTERS,
  KSP_INTELLIGENCE_INSIGHTS,
  KSP_DISTRICT_STATS,
  KSP_CRIME_TYPE_STATS,
  KSP_TOTAL_CASES,
  KSP_TOTAL_SUSPECTS,
  KSP_TOTAL_VEHICLES,
  KSP_TOTAL_EVIDENCE,
  KSP_TOTAL_ARRESTS,
  type IntelligenceInsight,
} from '@/lib/ksp-data'
import { useCrimeSightStore } from '@/lib/store'

/* ── Props ── */
interface IntelligenceBriefingProps {
  open: boolean
  onClose: () => void
}

/* ── Step config ── */
const TOTAL_STEPS = 5
const stepLabels = [
  'Data Overview',
  'Cross-Reference Intelligence',
  'Intelligence Insights',
  'Recommended Actions',
  'Ready to Investigate',
]

const stepVariants = {
  enter: (dir: number) => ({
    x: dir > 0 ? 60 : -60,
    opacity: 0,
    scale: 0.98,
  }),
  center: { x: 0, opacity: 1, scale: 1 },
  exit: (dir: number) => ({
    x: dir > 0 ? -60 : 60,
    opacity: 0,
    scale: 0.98,
  }),
}

const stepTransition = { type: 'tween', duration: 0.35, ease: 'easeInOut' } as const

/* ── Animated counter hook ── */
function useAnimatedCounter(target: number, duration = 1200, active = true) {
  const [count, setCount] = useState(0)
  useEffect(() => {
    if (!active) return
    let start = 0
    const startTime = performance.now()
    const step = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3)
      start = Math.round(eased * target)
      setCount(start)
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }, [target, duration, active])
  return count
}

/* ── Severity color map ── */
const severityColors: Record<string, string> = {
  critical: 'bg-red-500/20 text-red-400 border-red-500/40',
  high: 'bg-amber-500/20 text-amber-400 border-amber-500/40',
  medium: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  low: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
}

const severityDot: Record<string, string> = {
  critical: 'bg-red-400',
  high: 'bg-amber-400',
  medium: 'bg-yellow-300',
  low: 'bg-slate-400',
}

/* ── Insight type icon ── */
function InsightTypeIcon({ type }: { type: IntelligenceInsight['type'] }) {
  const iconMap: Record<string, React.ReactNode> = {
    repeat_offender: <Users className="size-4 text-red-400" />,
    spatial_cluster: <MapPin className="size-4 text-amber-400" />,
    temporal_pattern: <Clock className="size-4 text-yellow-300" />,
    forensic_match: <Fingerprint className="size-4 text-emerald-400" />,
  }
  return <>{iconMap[type] ?? <Zap className="size-4 text-slate-400" />}</>
}

/* ── Glass card ── */
function GlassCard({
  children,
  className = '',
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={`rounded-xl border border-white/[0.08] bg-white/[0.03] backdrop-blur-sm ${className}`}
    >
      {children}
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   STEP 1 — Data Overview
   ════════════════════════════════════════════════════════════════ */
function StepDataOverview({ active }: { active: boolean }) {
  const animFIRs = useAnimatedCounter(KSP_TOTAL_CASES, 1400, active)
  const animSuspects = useAnimatedCounter(KSP_TOTAL_SUSPECTS, 1400, active)
  const animVehicles = useAnimatedCounter(KSP_TOTAL_VEHICLES, 1200, active)
  const animEvidence = useAnimatedCounter(KSP_TOTAL_EVIDENCE, 1600, active)

  const topDistricts = useMemo(
    () =>
      Object.entries(KSP_DISTRICT_STATS)
        .sort((a, b) => b[1].total - a[1].total)
        .slice(0, 5),
    []
  )

  const topCrimeTypes = useMemo(
    () =>
      Object.entries(KSP_CRIME_TYPE_STATS)
        .sort((a, b) => b[1].total - a[1].total)
        .slice(0, 5),
    []
  )

  const maxDistrict = topDistricts[0]?.[1].total ?? 1
  const maxCrime = topCrimeTypes[0]?.[1].total ?? 1

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Database className="size-4 text-emerald-400" />
          <span className="text-[10px] text-emerald-400/80 tracking-[0.25em] uppercase font-medium">
            Step 1 of {TOTAL_STEPS}
          </span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-wide">
          Data <span className="text-emerald-400">Overview</span>
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Scale of the KSP SCRB database currently loaded into CrimeSight.
        </p>
      </div>

      {/* Stat counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'FIR Records', value: animFIRs, icon: FileText },
          { label: 'Suspects', value: animSuspects, icon: Users },
          { label: 'Vehicles', value: animVehicles, icon: Target },
          { label: 'Evidence Items', value: animEvidence, icon: Fingerprint },
        ].map((s) => (
          <GlassCard key={s.label} className="p-3 text-center">
            <s.icon className="size-4 text-emerald-400/60 mx-auto mb-2" />
            <p className="font-mono text-2xl font-bold text-white">{s.value.toLocaleString()}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
              {s.label}
            </p>
          </GlassCard>
        ))}
      </div>

      {/* Two columns: districts + crime types */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Top 5 districts */}
        <GlassCard className="p-4">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <MapPin className="size-3" /> Top 5 Districts by Case Count
          </p>
          <div className="space-y-2.5">
            {topDistricts.map(([district, stats], i) => (
              <div key={district}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-300 font-medium truncate">
                    {district}
                  </span>
                  <span className="font-mono text-xs text-white">
                    {stats.total}
                    <span className="text-slate-600 ml-1 text-[10px]">
                      ({stats.critical} critical)
                    </span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/[0.04] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(stats.total / maxDistrict) * 100}%` }}
                    transition={{ duration: 0.8, delay: 0.2 + i * 0.1 }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500/80 to-emerald-400/60"
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Top 5 crime types */}
        <GlassCard className="p-4">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
            <AlertTriangle className="size-3" /> Top 5 Crime Types
          </p>
          <div className="space-y-2.5">
            {topCrimeTypes.map(([type, stats], i) => (
              <div key={type}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs text-slate-300 font-medium truncate">{type}</span>
                  <span className="font-mono text-xs text-white">
                    {stats.total}
                    <span className="text-slate-600 ml-1 text-[10px]">
                      ({stats.open} open)
                    </span>
                  </span>
                </div>
                <div className="h-2 rounded-full bg-white/[0.04] overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(stats.total / maxCrime) * 100}%` }}
                    transition={{ duration: 0.8, delay: 0.2 + i * 0.1 }}
                    className="h-full rounded-full bg-gradient-to-r from-amber-500/80 to-orange-400/60"
                  />
                </div>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   STEP 2 — Cross-Reference Intelligence
   ════════════════════════════════════════════════════════════════ */
function StepCrossReference({ active }: { active: boolean }) {
  const topRepeaters = useMemo(
    () => [...KSP_REPEAT_OFFENDERS].sort((a, b) => b.totalCases - a.totalCases).slice(0, 5),
    []
  )

  const topClusters = useMemo(
    () => [...KSP_SPATIAL_CLUSTERS].sort((a, b) => b.cases.length - a.cases.length).slice(0, 5),
    []
  )

  // Count unique districts across all repeat offenders' cases
  const crossDistrictCount = useMemo(() => {
    const districts = new Set<string>()
    KSP_REPEAT_OFFENDERS.forEach((off) => {
      off.cases.forEach((caseRowid) => {
        const kase = KSP_CASES.find((c) => c.rowid === caseRowid)
        if (kase) districts.add(kase.district)
      })
    })
    return districts.size
  }, [])

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Crosshair className="size-4 text-emerald-400" />
          <span className="text-[10px] text-emerald-400/80 tracking-[0.25em] uppercase font-medium">
            Step 2 of {TOTAL_STEPS}
          </span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-wide">
          Cross-Reference <span className="text-emerald-400">Intelligence</span>
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          CrimeSight doesn&apos;t just show you crime data. It{' '}
          <span className="text-emerald-400 font-semibold">CONNECTS</span> the dots.
        </p>
      </div>

      {/* Highlight banner */}
      <GlassCard className="p-4 border-emerald-500/20 bg-emerald-500/[0.04]">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-emerald-500/15 shrink-0">
            <Zap className="size-5 text-emerald-400" />
          </div>
          <div>
            <p className="text-sm text-white font-semibold">
              {KSP_REPEAT_OFFENDERS.length} suspects linked across{' '}
              {crossDistrictCount} districts
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Cross-referencing {KSP_TOTAL_CASES} FIRs reveals repeat offender networks
              spanning multiple jurisdictions.
            </p>
          </div>
        </div>
      </GlassCard>

      {/* Two columns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Repeat Offenders */}
        <GlassCard className="p-4">
          <p className="text-[10px] text-red-400/80 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Users className="size-3" /> Top Repeat Offenders
          </p>
          <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
            {topRepeaters.map((off, i) => (
              <motion.div
                key={off.phone}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.08 }}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.04] transition-colors"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-mono text-[10px] text-slate-600 w-4">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs text-white font-medium truncate">{off.name}</p>
                    <p className="text-[10px] text-slate-500 font-mono">{off.phone}</p>
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-lg bg-red-500/15 text-red-400 text-xs font-bold font-mono">
                  {off.totalCases}
                </span>
              </motion.div>
            ))}
          </div>
        </GlassCard>

        {/* Spatial Clusters */}
        <GlassCard className="p-4">
          <p className="text-[10px] text-amber-400/80 uppercase tracking-widest mb-3 flex items-center gap-2">
            <MapPin className="size-3" /> Active Spatial Clusters
          </p>
          <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
            {topClusters.map((cluster, i) => (
              <motion.div
                key={`${cluster.district}-${cluster.crimeType}`}
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.08 }}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.02] border border-white/[0.04] hover:bg-white/[0.04] transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-xs text-white font-medium truncate">
                    {cluster.district}
                  </p>
                  <p className="text-[10px] text-slate-500">{cluster.crimeType}</p>
                </div>
                <span className="shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-lg bg-amber-500/15 text-amber-400 text-xs font-bold font-mono">
                  {cluster.cases.length}
                </span>
              </motion.div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   STEP 3 — Intelligence Insights
   ════════════════════════════════════════════════════════════════ */
function StepInsights({ active }: { active: boolean }) {
  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Zap className="size-4 text-amber-400" />
          <span className="text-[10px] text-amber-400/80 tracking-[0.25em] uppercase font-medium">
            Step 3 of {TOTAL_STEPS}
          </span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-wide">
          Intelligence <span className="text-emerald-400">Insights</span>
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          {KSP_INTELLIGENCE_INSIGHTS.length} actionable findings generated from
          cross-referenced SCRB data.
        </p>
      </div>

      {/* Insights list */}
      <div className="space-y-3 max-h-[420px] overflow-y-auto custom-scrollbar pr-1">
        {KSP_INTELLIGENCE_INSIGHTS.map((insight, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: active ? i * 0.1 : 0 }}
            className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-4 hover:bg-white/[0.03] transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0">
                <InsightTypeIcon type={insight.type} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <Badge
                    className={`${severityColors[insight.severity]} text-[10px] px-1.5 py-0 font-bold uppercase tracking-widest border`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${severityDot[insight.severity]} mr-1`}
                    />
                    {insight.severity}
                  </Badge>
                  <h3 className="text-sm font-semibold text-white">{insight.title}</h3>
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {insight.description}
                </p>
                {insight.caseRowids && insight.caseRowids.length > 0 && (
                  <p className="mt-2 text-[10px] text-slate-600">
                    Source: {insight.caseRowids.length} case(s) referenced
                  </p>
                )}
                {insight.suspectName && (
                  <p className="mt-1 text-[10px] text-slate-500">
                    Suspect: <span className="text-red-400">{insight.suspectName}</span>
                  </p>
                )}
                {insight.district && (
                  <p className="mt-0.5 text-[10px] text-slate-500">
                    District: <span className="text-amber-400">{insight.district}</span>
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   STEP 4 — Recommended Actions
   ════════════════════════════════════════════════════════════════ */
function StepActions({ active }: { active: boolean }) {
  const recommendations = useMemo(() => {
    const actions: {
      id: string
      priority: 'critical' | 'high' | 'medium'
      icon: React.ReactNode
      title: string
      description: string
    }[] = []

    // 1. Spatial cluster deployment
    const topCluster = [...KSP_SPATIAL_CLUSTERS].sort(
      (a, b) => b.cases.length - a.cases.length
    )[0]
    if (topCluster) {
      actions.push({
        id: 'spatial-deploy',
        priority: 'critical',
        icon: <MapPin className="size-4 text-red-400" />,
        title: `Deploy additional units to ${topCluster.district}`,
        description: `${topCluster.cases.length} active ${topCluster.crimeType} cluster detected. Recommend immediate patrol reinforcement and targeted surveillance.`,
      })
    }

    // 2. CCTNS lookout for top repeat offender
    const topRepeater = [...KSP_REPEAT_OFFENDERS].sort(
      (a, b) => b.totalCases - a.totalCases
    )[0]
    if (topRepeater) {
      actions.push({
        id: 'cctns-lookout',
        priority: 'critical',
        icon: <Users className="size-4 text-red-400" />,
        title: `Issue CCTNS lookout circular for ${topRepeater.name}`,
        description: `Repeat offender linked to ${topRepeater.totalCases} FIRs across Karnataka. Phone: ${topRepeater.phone}. Coordinate with all district SPs for interception.`,
      })
    }

    // 3. Forensic follow-up
    const forensicCases = KSP_CASES.filter((c) => c.forensicMatches.length > 0)
    if (forensicCases.length > 0) {
      actions.push({
        id: 'forensic-followup',
        priority: 'high',
        icon: <Fingerprint className="size-4 text-amber-400" />,
        title: `Prioritize forensic follow-up on ${forensicCases.length} cases`,
        description: `${forensicCases.length} cases have matched forensic evidence requiring laboratory analysis and chain-of-custody verification.`,
      })
    }

    // 4. Multi-district coordination
    const multiDistrictClusters = KSP_SPATIAL_CLUSTERS.filter((c) => c.cases.length >= 3)
    if (multiDistrictClusters.length > 0) {
      const districtNames = [...new Set(multiDistrictClusters.map((c) => c.district))]
      actions.push({
        id: 'inter-district',
        priority: 'high',
        icon: <Network className="size-4 text-amber-400" />,
        title: 'Initiate inter-district coordination protocol',
        description: `${districtNames.length} districts (${districtNames.slice(0, 3).join(', ')}${districtNames.length > 3 ? '...' : ''}) show high-density clusters requiring cross-jurisdictional task force deployment.`,
      })
    }

    // 5. High-priority open cases
    const criticalOpen = Object.values(KSP_DISTRICT_STATS).reduce(
      (sum, d) => sum + d.critical,
      0
    )
    const totalOpen = Object.values(KSP_DISTRICT_STATS).reduce(
      (sum, d) => sum + d.open,
      0
    )
    actions.push({
      id: 'case-prioritization',
      priority: 'medium',
      icon: <ShieldCheck className="size-4 text-yellow-300" />,
      title: `Prioritize ${criticalOpen} critical open cases for review`,
      description: `Of ${totalOpen} total open cases across Karnataka, ${criticalOpen} are flagged critical. Recommend weekly SCRB review board for case progression tracking.`,
    })

    return actions
  }, [])

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Target className="size-4 text-emerald-400" />
          <span className="text-[10px] text-emerald-400/80 tracking-[0.25em] uppercase font-medium">
            Step 4 of {TOTAL_STEPS}
          </span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-wide">
          Recommended <span className="text-emerald-400">Actions</span>
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Prioritized operational recommendations generated from the intelligence analysis.
        </p>
      </div>

      {/* Action cards */}
      <div className="space-y-3">
        {recommendations.map((action, i) => (
          <motion.div
            key={action.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: active ? i * 0.12 : 0 }}
            className="rounded-xl border border-white/[0.06] bg-white/[0.015] p-4 hover:bg-white/[0.03] transition-colors"
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 shrink-0 flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.04]">
                {action.icon}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-[10px] text-slate-600">{String(i + 1).padStart(2, '0')}</span>
                  <Badge
                    className={`${severityColors[action.priority]} text-[10px] px-1.5 py-0 font-bold uppercase tracking-widest border`}
                  >
                    {action.priority}
                  </Badge>
                </div>
                <h3 className="text-sm font-semibold text-white">{action.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed mt-1">
                  {action.description}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   STEP 5 — Ready to Investigate (CTA)
   ════════════════════════════════════════════════════════════════ */
function StepReady({ active }: { active: boolean }) {
  const { setActiveTab, onClose: closeBriefing } = useCrimeSightStore()
  // Get a local close from props - we'll pass it up

  const criticalCount = KSP_INTELLIGENCE_INSIGHTS.filter(
    (i) => i.severity === 'critical'
  ).length
  const highCount = KSP_INTELLIGENCE_INSIGHTS.filter(
    (i) => i.severity === 'high'
  ).length

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="text-center">
        <div className="flex items-center justify-center gap-2 mb-1">
          <CheckCircle2 className="size-4 text-emerald-400" />
          <span className="text-[10px] text-emerald-400/80 tracking-[0.25em] uppercase font-medium">
            Step 5 of {TOTAL_STEPS}
          </span>
        </div>
        <h2 className="text-2xl font-bold text-white tracking-wide">
          Ready to <span className="text-emerald-400">Investigate</span>
        </h2>
        <p className="text-sm text-slate-400 mt-2 max-w-md mx-auto">
          Intelligence briefing complete.{' '}
          <span className="text-red-400 font-semibold">{criticalCount} critical</span> insights,{' '}
          <span className="text-amber-400 font-semibold">{highCount} high-priority</span> actions
          identified.
        </p>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Critical Insights', value: criticalCount, color: 'text-red-400' },
          { label: 'High Priority', value: highCount, color: 'text-amber-400' },
          {
            label: 'Cases Analyzed',
            value: KSP_TOTAL_CASES,
            color: 'text-emerald-400',
          },
        ].map((s) => (
          <GlassCard key={s.label} className="p-3 text-center">
            <p className={`font-mono text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-[10px] text-slate-500 uppercase tracking-widest mt-1">
              {s.label}
            </p>
          </GlassCard>
        ))}
      </div>

      {/* CTA Buttons */}
      <div className="space-y-3">
        <button
          onClick={() => setActiveTab('cases')}
          className="w-full flex items-center justify-between px-5 py-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20 hover:border-emerald-500/50 transition-all group"
        >
          <div className="flex items-center gap-3">
            <FileText className="size-4" />
            <span className="text-sm font-semibold">Open FIR Registry</span>
          </div>
          <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
        </button>

        <button
          onClick={() => setActiveTab('network')}
          className="w-full flex items-center justify-between px-5 py-3.5 rounded-xl bg-white/[0.03] border border-white/[0.08] text-slate-300 hover:bg-white/[0.06] hover:border-white/[0.15] transition-all group"
        >
          <div className="flex items-center gap-3">
            <Network className="size-4" />
            <span className="text-sm font-semibold">View Network Analysis</span>
          </div>
          <ArrowRight className="size-4 group-hover:translate-x-1 transition-transform" />
        </button>
      </div>

      {/* Footer */}
      <p className="text-[10px] text-slate-600 text-center tracking-wider">
        Karnataka State Police — State Crime Records Bureau — CrimeSight Intelligence Platform
      </p>
    </div>
  )
}

/* ════════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ════════════════════════════════════════════════════════════════ */
const stepComponents = [
  StepDataOverview,
  StepCrossReference,
  StepInsights,
  StepActions,
  StepReady,
]

export default function IntelligenceBriefing({
  open,
  onClose,
}: IntelligenceBriefingProps) {
  const [step, setStep] = useState(0)
  const [direction, setDirection] = useState(1)
  const [mounted, setMounted] = useState(false)
  const portalRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    setMounted(true)
    if (!portalRef.current) {
      portalRef.current = document.createElement('div')
      portalRef.current.id = 'intel-briefing-portal'
      document.body.appendChild(portalRef.current)
    }
    return () => {
      if (portalRef.current?.parentNode) {
        portalRef.current.parentNode.removeChild(portalRef.current)
        portalRef.current = null
      }
    }
  }, [])

  const goNext = useCallback(() => {
    setStep((c) => {
      if (c < TOTAL_STEPS - 1) return c + 1
      return c
    })
    setDirection(1)
  }, [])

  const goPrev = useCallback(() => {
    setStep((c) => {
      if (c > 0) return c - 1
      return c
    })
    setDirection(-1)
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

  const current = step
  const dir = direction
  const StepComponent = stepComponents[current]
  const isLast = current === TOTAL_STEPS - 1
  const isFirst = current === 0

  const modal = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        key={`briefing-step-${current}`}
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-2xl mx-auto bg-[#0a0f1a] rounded-2xl border border-white/[0.08] shadow-2xl shadow-black/50 overflow-hidden"
      >
        {/* Top glow line */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-500/60 to-transparent z-10" />

        {/* Grid pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.02] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)',
            backgroundSize: '32px 32px',
          }}
        />

        {/* Header */}
        <div className="relative px-6 pt-5 pb-0">
          <div className="flex items-center justify-between mb-4">
            {/* Branding */}
            <div className="flex items-center gap-2">
              <Shield className="size-4 text-emerald-400" />
              <span className="text-[10px] text-slate-500 tracking-[0.2em] uppercase font-semibold">
                Intelligence Briefing
              </span>
            </div>

            {/* Close button */}
            <button
              onClick={onClose}
              className="flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.08] text-slate-400 hover:text-white hover:border-white/20 transition-colors"
              aria-label="Close briefing"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-1">
            {stepLabels.map((label, i) => (
              <button
                key={label}
                onClick={() => {
                  setDirection(i > current ? 1 : -1)
                  setStep(i)
                }}
                className="flex items-center gap-1.5 group"
                aria-label={`Go to step ${i + 1}: ${label}`}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold transition-all duration-300 ${
                    i === current
                      ? 'bg-emerald-500 text-white scale-110'
                      : i < current
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : 'bg-white/[0.06] text-slate-600 group-hover:bg-white/[0.1]'
                  }`}
                >
                  {i < current ? (
                    <CheckCircle2 className="size-3" />
                  ) : (
                    i + 1
                  )}
                </div>
                <span
                  className={`text-[10px] hidden sm:inline transition-colors ${
                    i === current
                      ? 'text-emerald-400'
                      : 'text-slate-600 group-hover:text-slate-400'
                  }`}
                >
                  {label}
                </span>
              </button>
            ))}
          </div>

          {/* Progress bar */}
          <div className="h-[1px] bg-white/[0.06]">
            <motion.div
              className="h-full bg-emerald-500"
              initial={false}
              animate={{ width: `${((step + 1) / TOTAL_STEPS) * 100}%` }}
              transition={{ duration: 0.3 }}
            />
          </div>
        </div>

        {/* Content area */}
        <div className="relative px-6 py-6 min-h-[400px] max-h-[70vh] overflow-y-auto custom-scrollbar">
          <motion.div
            key={current}
            initial={{ opacity: 0, x: dir * 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.2 }}
          >
            <StepComponent active />
          </motion.div>
        </div>

        {/* Footer navigation */}
        <div className="relative px-6 pb-5 pt-2 border-t border-white/[0.04]">
          <div className="flex items-center justify-between">
            <button
              onClick={goPrev}
              disabled={isFirst}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-white hover:bg-white/[0.04] transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
            >
              <ChevronRight className="size-4 rotate-180" />
              <span className="hidden sm:inline">Previous</span>
            </button>

            {/* Step label */}
            <span className="text-[10px] text-slate-600 tracking-wider">
              {stepLabels[current]}
            </span>

            <button
              onClick={goNext}
              disabled={isLast}
              className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/20 hover:border-emerald-500/50 transition-colors disabled:opacity-20 disabled:cursor-not-allowed"
            >
              <span className="hidden sm:inline">{isLast ? 'Done' : 'Next'}</span>
              {!isLast && <ChevronRight className="size-4" />}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  )

  return mounted && portalRef.current ? createPortal(modal, portalRef.current) : null
}