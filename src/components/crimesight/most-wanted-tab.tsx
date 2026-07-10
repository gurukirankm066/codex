'use client'

import { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { User, MapPin, AlertTriangle, Shield, Crosshair } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  DEMO_SUSPECTS,
  DEMO_CASES,
  getDemoDistrictName,
  getDemoCrimeTypeName,
} from '@/lib/demo-data'
import type { DemoSuspect, DemoCase } from '@/lib/demo-data'
import { useCrimeSightStore } from '@/lib/store'

/* ═══════════════════════════════════════════════════════════════
   CRIME SEVERITY MAP
   ═══════════════════════════════════════════════════════════════ */

type SeverityTier = 'Critical' | 'High' | 'Medium' | 'Low'

const CRIME_SEVERITY: Record<string, { tier: SeverityTier; score: number }> = {
  'ct-murder':            { tier: 'Critical', score: 25 },
  'ct-attempt-murder':    { tier: 'Critical', score: 22 },
  'ct-rape':              { tier: 'Critical', score: 24 },
  'ct-dowry-death':       { tier: 'Critical', score: 23 },
  'ct-human-trafficking': { tier: 'Critical', score: 22 },
  'ct-kidnapping':        { tier: 'High',     score: 16 },
  'ct-dacoity':           { tier: 'High',     score: 15 },
  'ct-robbery':           { tier: 'High',     score: 14 },
  'ct-narcotics':         { tier: 'High',     score: 14 },
  'ct-arms-act':          { tier: 'High',     score: 13 },
  'ct-cyber-crime':       { tier: 'Medium',   score: 10 },
  'ct-fraud':             { tier: 'Medium',   score: 8  },
  'ct-cheating':          { tier: 'Medium',   score: 7  },
  'ct-burglary':          { tier: 'Medium',   score: 8  },
  'ct-chain-snatching':   { tier: 'Medium',   score: 7  },
  'ct-assault':           { tier: 'Medium',   score: 8  },
  'ct-vehicle-theft':     { tier: 'Low',      score: 4  },
  'ct-theft':             { tier: 'Low',      score: 3  },
  'ct-rioting':           { tier: 'Low',      score: 5  },
  'ct-excise':            { tier: 'Low',      score: 3  },
  'ct-road-accident':     { tier: 'Low',      score: 2  },
  'ct-others':            { tier: 'Low',      score: 1  },
}

const ARREST_STATUS_SCORE: Record<string, number> = {
  'Absconding':         30,
  'Released on Bail':   15,
  'Surrendered':        -5,
  'In Custody':        -20,
  'Arrested':          -15,
}

/* ═══════════════════════════════════════════════════════════════
   STYLING CONSTANTS
   ═══════════════════════════════════════════════════════════════ */

const STATUS_STYLES: Record<string, string> = {
  'Absconding':        'bg-red-500/15 text-red-400 border-red-500/30',
  'Arrested':          'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Released on Bail':  'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'In Custody':        'bg-blue-500/15 text-blue-400 border-blue-500/30',
  'Surrendered':       'bg-slate-500/15 text-slate-400 border-slate-500/30',
}

const SEVERITY_BADGE: Record<SeverityTier, string> = {
  Critical: 'bg-red-500/15 text-red-400 border-red-500/30',
  High:     'bg-amber-500/15 text-amber-400 border-amber-500/30',
  Medium:   'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  Low:      'bg-slate-500/15 text-slate-400 border-slate-500/30',
}

const THREAT_LEVEL_COLOR: Record<string, { ring: string; fill: string; avatar: string }> = {
  Critical: { ring: 'ring-red-500/40', fill: 'bg-red-500', avatar: 'bg-red-500/20 text-red-400' },
  High:     { ring: 'ring-amber-500/40', fill: 'bg-amber-500', avatar: 'bg-amber-500/20 text-amber-400' },
  Medium:   { ring: 'ring-emerald-500/40', fill: 'bg-emerald-500', avatar: 'bg-emerald-500/20 text-emerald-400' },
  Low:      { ring: 'ring-slate-500/40', fill: 'bg-slate-500', avatar: 'bg-slate-500/20 text-slate-400' },
}

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

interface ProcessedTarget {
  suspect: DemoSuspect
  caseData: DemoCase
  crimeType: string
  district: string
  severityTier: SeverityTier
  priorityScore: number
  riskScore: number
  linkedCases: number
  topCrimeType: string
  topCrimeSeverity: SeverityTier
}

type FilterKey = 'all' | 'absconding' | 'repeat' | 'critical'

const FILTERS: { key: FilterKey; label: string; count: number }[] = [
  { key: 'all',         label: 'All',              count: 0 },
  { key: 'absconding',  label: 'Absconding',       count: 0 },
  { key: 'repeat',      label: 'Repeat Offenders', count: 0 },
  { key: 'critical',    label: 'Critical',         count: 0 },
]

/* ═══════════════════════════════════════════════════════════════
   HELPERS
   ═══════════════════════════════════════════════════════════════ */

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

function clampScore(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)))
}

/* ═══════════════════════════════════════════════════════════════
   ANIMATION VARIANTS
   ═══════════════════════════════════════════════════════════════ */

const cardContainer: Record<string, any> = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.04 },
  },
}

const cardItem: Record<string, any> = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
}

/* ═══════════════════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function MostWantedTab() {
  const [filter, setFilter] = useState<FilterKey>('all')
  const { navigateToDistrict } = useCrimeSightStore()

  /* ── Process & sort suspects client-side ── */
  const { targets, filterCounts } = useMemo(() => {
    // Build a case map for quick lookup
    const caseMap = new Map<string, DemoCase>()
    for (const c of DEMO_CASES) caseMap.set(c.ROWID, c)

    // Build suspect → cases aggregation (by name, since a person can appear in multiple entries)
    const suspectCaseMap = new Map<string, { suspect: DemoSuspect; caseData: DemoCase }[]>()
    for (const s of DEMO_SUSPECTS) {
      const c = caseMap.get(s.case_rowid)
      if (!c) continue
      const existing = suspectCaseMap.get(s.suspect_name)
      if (existing) {
        existing.push({ suspect: s, caseData: c })
      } else {
        suspectCaseMap.set(s.suspect_name, [{ suspect: s, caseData: c }])
      }
    }

    // For repeat offenders, simulate multiple linked cases
    const processed: ProcessedTarget[] = []

    for (const [name, entries] of suspectCaseMap) {
      const primary = entries[0]
      const s = primary.suspect
      const c = primary.caseData
      const crimeType = getDemoCrimeTypeName(c.crime_type_rowid)
      const district = getDemoDistrictName(c.district_rowid)

      // Determine worst crime severity across all linked entries
      let worstSeverity: SeverityTier = 'Low'
      let worstSeverityScore = 0
      let worstCrimeType = crimeType
      let worstTier = 'Low' as SeverityTier

      for (const entry of entries) {
        const ctRowid = entry.caseData.crime_type_rowid
        const sev = CRIME_SEVERITY[ctRowid]
        if (sev && sev.score > worstSeverityScore) {
          worstSeverityScore = sev.score
          worstSeverity = sev.tier
          worstCrimeType = getDemoCrimeTypeName(ctRowid)
          worstTier = sev.tier
        }
      }

      // Priority score: arrest status + repeat offender bonus + crime severity + case priority
      const arrestScore = ARREST_STATUS_SCORE[s.arrest_status] ?? 0
      const repeatBonus = s.is_repeat_offender ? 25 : 0
      const casePriorityScore = c.case_priority === 'Critical' ? 20 : c.case_priority === 'High' ? 12 : c.case_priority === 'Medium' ? 5 : 0
      const rawPriority = arrestScore + repeatBonus + worstSeverityScore + casePriorityScore

      // Risk score (0-100) — different dimension from priority, used for visual bar
      const baseRisk = 35
      const riskFromCrime = worstSeverityScore * 1.2
      const riskFromStatus = s.arrest_status === 'Absconding' ? 20 : s.arrest_status === 'Released on Bail' ? 10 : 0
      const riskFromRepeat = s.is_repeat_offender ? 15 : 0
      const riskScore = clampScore(baseRisk + riskFromCrime + riskFromStatus + riskFromRepeat)

      // Linked cases count: repeat offenders get 2-5, others get the actual count
      const linkedCases = s.is_repeat_offender
        ? entries.length + Math.floor(Math.abs(hashStr(name)) % 4) + 1
        : entries.length

      processed.push({
        suspect: s,
        caseData: c,
        crimeType,
        district,
        severityTier: worstTier,
        priorityScore: rawPriority,
        riskScore,
        linkedCases,
        topCrimeType: worstCrimeType,
        topCrimeSeverity: worstSeverity,
      })
    }

    // Sort by priority score descending
    processed.sort((a, b) => b.priorityScore - a.priorityScore)

    // Count by filter
    const counts = {
      all: processed.length,
      absconding: processed.filter(t => t.suspect.arrest_status === 'Absconding').length,
      repeat: processed.filter(t => t.suspect.is_repeat_offender).length,
      critical: processed.filter(t => t.severityTier === 'Critical').length,
    }

    return { targets: processed.slice(0, 20), filterCounts: counts }
  }, [])

  /* ── Apply filter ── */
  const filteredTargets = useMemo(() => {
    switch (filter) {
      case 'absconding': return targets.filter(t => t.suspect.arrest_status === 'Absconding')
      case 'repeat':     return targets.filter(t => t.suspect.is_repeat_offender)
      case 'critical':   return targets.filter(t => t.severityTier === 'Critical')
      default:           return targets
    }
  }, [filter, targets])

  /* ── Build filter buttons with dynamic counts ── */
  const filters: { key: FilterKey; label: string; count: number }[] = [
    { key: 'all',         label: 'All',              count: filterCounts.all },
    { key: 'absconding',  label: 'Absconding',       count: filterCounts.absconding },
    { key: 'repeat',      label: 'Repeat Offenders', count: filterCounts.repeat },
    { key: 'critical',    label: 'Critical',         count: filterCounts.critical },
  ]

  /* ═══════════════════════════════════════════════════════════════
     RENDER
     ═══════════════════════════════════════════════════════════════ */
  return (
    <div className="flex flex-col gap-4">
      {/* ── Section Header ── */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div className="flex items-center gap-2.5">
          <Crosshair className="size-4 text-red-400 neon-text-red" />
          <div>
            <h2 className="text-[13px] font-bold text-white tracking-[0.12em] uppercase">
              Priority Targets
            </h2>
            <p className="text-[10px] text-slate-500 mt-0.5">
              High-risk individuals requiring immediate attention
            </p>
          </div>
          <Badge className="h-4 px-1.5 text-[8px] font-bold tracking-wider bg-white/[0.04] text-slate-500 border-white/[0.08]" style={{ boxShadow: '0 0 8px rgba(239,68,68,0.15)' }}>
            CLASSIFIED
          </Badge>
        </div>
        <span className="text-[10px] text-slate-600 tabular-nums shrink-0">
          {filteredTargets.length} of {targets.length} subjects displayed
        </span>
      </motion.div>

      {/* ── Filter Bar ── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="flex items-center gap-2 flex-wrap"
      >
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`
              inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-semibold
              uppercase tracking-wider border transition-all duration-200 cursor-pointer
              ${filter === f.key
                ? 'neon-tab-active border-emerald-500/30'
                : 'bg-transparent text-slate-500 border-white/[0.06] hover:text-slate-300 hover:border-white/[0.12] hover:bg-white/[0.02]'
              }
            `}
          >
            {f.label}
            <span className={`tabular-nums ${filter === f.key ? 'text-slate-300' : 'text-slate-600'}`}>
              {f.count}
            </span>
          </button>
        ))}
      </motion.div>

      {/* ── Target Cards Grid ── */}
      <div className="max-h-[calc(100vh-12rem)] overflow-y-auto custom-scrollbar">
        {filteredTargets.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-600 gap-2">
            <Crosshair className="size-5 opacity-40" />
            <p className="text-[11px]">No targets match this filter</p>
          </div>
        ) : (
          <motion.div
            variants={cardContainer}
            initial="hidden"
            animate="show"
            className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3"
          >
            {filteredTargets.map((target, idx) => {
              const { suspect, district, topCrimeType, topCrimeSeverity, riskScore, linkedCases } = target
              const colors = THREAT_LEVEL_COLOR[topCrimeSeverity] ?? THREAT_LEVEL_COLOR.Low
              const statusStyle = STATUS_STYLES[suspect.arrest_status] ?? STATUS_STYLES['Arrested']
              const severityBadgeStyle = SEVERITY_BADGE[topCrimeSeverity] ?? SEVERITY_BADGE.Low
              const initials = getInitials(suspect.suspect_name)

              return (
                <motion.div
                  key={`${suspect.ROWID}-${idx}`}
                  variants={cardItem}
                  className={`glass-card relative p-4 flex flex-col gap-3 group hover:-translate-y-1 transition-all duration-300 ${topCrimeSeverity === 'Critical' ? 'cyber-pulse-red' : ''} ${topCrimeSeverity === 'High' ? 'cyber-pulse-amber' : ''}`}
                >
                  {/* Threat level accent line */}
                  <div className={`absolute top-0 left-3 right-3 h-px ${
                    topCrimeSeverity === 'Critical' ? 'bg-red-500/30' :
                    topCrimeSeverity === 'High' ? 'bg-amber-500/30' :
                    topCrimeSeverity === 'Medium' ? 'bg-emerald-500/20' :
                    'bg-slate-500/10'
                  }`} />

                  {/* ── Avatar + Name Row ── */}
                  <div className="flex items-start gap-3">
                    <div
                      className={`
                        shrink-0 w-10 h-10 rounded-full flex items-center justify-center
                        text-[13px] font-bold ring-2 ${colors.avatar} ${colors.ring}
                        ${topCrimeSeverity === 'Critical' ? 'ring-2 ring-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.3)]' : ''}
                        ${topCrimeSeverity === 'High' ? 'ring-2 ring-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.2)]' : ''}
                      `}
                    >
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-bold text-white leading-tight truncate">
                        {suspect.suspect_name}
                      </p>
                      <div className="flex items-center gap-1.5 mt-1 text-[10px] text-slate-500">
                        <MapPin className="size-2.5 shrink-0" />
                        <button
                          onClick={(e) => { e.stopPropagation(); navigateToDistrict(target.caseData.district_rowid) }}
                          className="truncate hover:text-emerald-400 transition-colors text-left"
                        >
                          {district}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* ── Badges Row ── */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge className={`h-4 px-1.5 text-[9px] font-semibold border ${severityBadgeStyle}`}
                      style={topCrimeSeverity === 'Critical' ? { boxShadow: '0 0 8px rgba(239,68,68,0.3)' } : undefined}
                    >
                      {topCrimeType}
                    </Badge>
                    <Badge className={`h-4 px-1.5 text-[9px] font-semibold border ${statusStyle}`}>
                      {suspect.arrest_status}
                    </Badge>
                  </div>

                  {/* ── Repeat Offender Tag ── */}
                  {suspect.is_repeat_offender && (
                    <div className="flex items-center gap-1.5 text-amber-400/80">
                      <AlertTriangle className="size-3" />
                      <span className="text-[9px] font-semibold uppercase tracking-wider">Repeat Offender</span>
                    </div>
                  )}

                  {/* ── Risk Score Bar ── */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[9px] text-slate-600 uppercase tracking-wider font-medium flex items-center gap-1">
                        <Shield className="size-2.5" />
                        Risk Score
                      </span>
                      <span className={`text-[10px] font-bold tabular-nums ${
                        riskScore >= 76 ? 'text-red-400 neon-text-red' :
                        riskScore >= 51 ? 'text-amber-400 neon-text-amber' :
                        'text-emerald-400 neon-text-emerald'
                      }`}>{riskScore}</span>
                    </div>
                    <div className="threat-bar">
                      <motion.div
                        className={`threat-bar-fill ${
                          riskScore >= 76 ? 'bg-red-500' :
                          riskScore >= 51 ? 'bg-amber-500' :
                          'bg-emerald-500'
                        }`}
                        initial={{ width: 0 }}
                        animate={{ width: `${riskScore}%` }}
                        transition={{ delay: 0.2 + idx * 0.03, duration: 0.5, ease: 'easeOut' }}
                      />
                    </div>
                  </div>

                  {/* ── Linked Cases ── */}
                  <div className="flex items-center justify-between pt-2 border-t border-white/[0.04]">
                    <span className="text-[9px] text-slate-500 uppercase tracking-wider font-medium flex items-center gap-1">
                      <User className="size-2.5" />
                      Linked Cases
                    </span>
                    <span className="text-[11px] font-bold text-emerald-400 tabular-nums neon-text-emerald">
                      {linkedCases}
                    </span>
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
        )}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   DETERMINISTIC HASH (for repeat offender case count variation)
   ═══════════════════════════════════════════════════════════════ */

function hashStr(str: string): number {
  let hash = 0
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i)
    hash = ((hash << 5) - hash) + ch
    hash |= 0
  }
  return hash
}