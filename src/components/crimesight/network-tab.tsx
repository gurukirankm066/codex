'use client'

import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Search,
  Users,
  Link2,
  MapPin,
  AlertTriangle,
} from 'lucide-react'
import {
  DEMO_SUSPECTS,
  DEMO_CASES,
  DEMO_ARRESTS,
  getDemoDistrictName,
  getDemoCrimeTypeName,
} from '@/lib/demo-data'
import type { DemoSuspect, DemoCase } from '@/lib/demo-data'

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

type SubTab = 'networks' | 'repeaters' | 'linked' | 'cross'

interface CrimeCluster {
  crimeType: string
  crimeTypeRowid: string
  suspectCount: number
  caseCount: number
  topSuspects: string[]
}

interface RepeatOffenderRow {
  suspect: DemoSuspect
  crimeTypes: string[]
  districts: string[]
  repeatCount: number
}

interface LinkedCaseEntry {
  suspectName: string
  cases: DemoCase[]
}

interface CrossDistrictEntry {
  suspectName: string
  districts: string[]
  districtCaseCounts: Record<string, number>
  totalCases: number
}

/* ═══════════════════════════════════════════════════════════════
   STYLES
   ═══════════════════════════════════════════════════════════════ */

const ARREST_BADGE: Record<string, string> = {
  'Arrested': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Absconding': 'bg-red-500/15 text-red-400 border-red-500/30',
  'Released on Bail': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'In Custody': 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  'Surrendered': 'bg-sky-500/15 text-sky-400 border-sky-500/30',
}

const CRIME_CLUSTER_COLORS: Record<string, string> = {
  'Theft': 'bg-amber-500/20 text-amber-400',
  'Robbery': 'bg-red-500/20 text-red-400',
  'Assault': 'bg-orange-500/20 text-orange-400',
  'Cyber Crime': 'bg-cyan-500/20 text-cyan-400',
  'Fraud': 'bg-violet-500/20 text-violet-400',
  'Murder': 'bg-rose-600/20 text-rose-500',
  'Kidnapping': 'bg-pink-500/20 text-pink-400',
  'Narcotics': 'bg-green-500/20 text-green-400',
  'Burglary': 'bg-purple-500/20 text-purple-400',
  'Vehicle Theft': 'bg-yellow-500/20 text-yellow-400',
}

const SUBTABS: { key: SubTab; label: string; icon: typeof Users }[] = [
  { key: 'networks', label: 'Crime Networks', icon: Users },
  { key: 'repeaters', label: 'Repeat Offenders', icon: AlertTriangle },
  { key: 'linked', label: 'Linked Cases', icon: Link2 },
  { key: 'cross', label: 'Cross-District', icon: MapPin },
]

const FADE_UP = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.25 },
}

/* ═══════════════════════════════════════════════════════════════
   DATA COMPUTATION (CLIENT-SIDE)
   ═══════════════════════════════════════════════════════════════ */

function computeCrimeClusters(): CrimeCluster[] {
  const caseMap = new Map<string, DemoCase>()
  for (const c of DEMO_CASES) caseMap.set(c.ROWID, c)

  const clusterMap = new Map<string, { suspects: Set<string>; cases: Set<string> }>()
  for (const s of DEMO_SUSPECTS) {
    const c = caseMap.get(s.case_rowid)
    if (!c) continue
    const ct = c.crime_type_rowid
    if (!clusterMap.has(ct)) clusterMap.set(ct, { suspects: new Set(), cases: new Set() })
    const entry = clusterMap.get(ct)!
    entry.suspects.add(s.suspect_name)
    entry.cases.add(c.ROWID)
  }

  const clusters: CrimeCluster[] = []
  for (const [ctRowid, data] of clusterMap) {
    clusters.push({
      crimeType: getDemoCrimeTypeName(ctRowid),
      crimeTypeRowid: ctRowid,
      suspectCount: data.suspects.size,
      caseCount: data.cases.size,
      topSuspects: Array.from(data.suspects).slice(0, 3),
    })
  }
  return clusters.sort((a, b) => b.caseCount - a.caseCount)
}

function computeRepeatOffenders(): RepeatOffenderRow[] {
  const caseMap = new Map<string, DemoCase>()
  for (const c of DEMO_CASES) caseMap.set(c.ROWID, c)

  const repeatSuspects = DEMO_SUSPECTS.filter(s => s.is_repeat_offender)

  // Group by suspect name to compute repeat count
  const nameMap = new Map<string, DemoSuspect[]>()
  for (const s of repeatSuspects) {
    if (!nameMap.has(s.suspect_name)) nameMap.set(s.suspect_name, [])
    nameMap.get(s.suspect_name)!.push(s)
  }

  const rows: RepeatOffenderRow[] = []
  for (const [name, suspects] of nameMap) {
    const crimeTypes = new Set<string>()
    const districts = new Set<string>()
    for (const s of suspects) {
      const c = caseMap.get(s.case_rowid)
      if (c) {
        crimeTypes.add(getDemoCrimeTypeName(c.crime_type_rowid))
        districts.add(getDemoDistrictName(c.district_rowid))
      }
    }
    rows.push({
      suspect: suspects[0],
      crimeTypes: Array.from(crimeTypes),
      districts: Array.from(districts),
      repeatCount: suspects.length,
    })
  }
  return rows.sort((a, b) => b.repeatCount - a.repeatCount)
}

function computeLinkedCases(): LinkedCaseEntry[] {
  const caseMap = new Map<string, DemoCase>()
  for (const c of DEMO_CASES) caseMap.set(c.ROWID, c)

  const nameCasesMap = new Map<string, DemoCase[]>()
  for (const s of DEMO_SUSPECTS) {
    const c = caseMap.get(s.case_rowid)
    if (!c) continue
    if (!nameCasesMap.has(s.suspect_name)) nameCasesMap.set(s.suspect_name, [])
    nameCasesMap.get(s.suspect_name)!.push(c)
  }

  const entries: LinkedCaseEntry[] = []
  for (const [name, cases] of nameCasesMap) {
    if (cases.length < 2) continue
    // Deduplicate by case ROWID
    const uniqueCases = new Map<string, DemoCase>()
    for (const c of cases) uniqueCases.set(c.ROWID, c)
    const deduped = Array.from(uniqueCases.values())
    if (deduped.length < 2) continue
    entries.push({ suspectName: name, cases: deduped })
  }
  return entries.sort((a, b) => b.cases.length - a.cases.length)
}

function computeCrossDistrict(): CrossDistrictEntry[] {
  const caseMap = new Map<string, DemoCase>()
  for (const c of DEMO_CASES) caseMap.set(c.ROWID, c)

  const nameDistrictMap = new Map<string, Map<string, number>>()
  for (const s of DEMO_SUSPECTS) {
    const c = caseMap.get(s.case_rowid)
    if (!c) continue
    const distName = getDemoDistrictName(c.district_rowid)
    if (!nameDistrictMap.has(s.suspect_name)) nameDistrictMap.set(s.suspect_name, new Map())
    const dm = nameDistrictMap.get(s.suspect_name)!
    dm.set(distName, (dm.get(distName) ?? 0) + 1)
  }

  const entries: CrossDistrictEntry[] = []
  for (const [name, distMap] of nameDistrictMap) {
    if (distMap.size < 2) continue
    const districts = Array.from(distMap.keys())
    const districtCaseCounts: Record<string, number> = {}
    let totalCases = 0
    for (const [d, count] of distMap) {
      districtCaseCounts[d] = count
      totalCases += count
    }
    entries.push({ suspectName: name, districts, districtCaseCounts, totalCases })
  }
  return entries.sort((a, b) => b.districts.length - a.districts.length)
}

/* ═══════════════════════════════════════════════════════════════
   SUB-TAB COMPONENTS
   ═══════════════════════════════════════════════════════════════ */

// ── 1. Crime Networks ────────────────────────────────────────────────────────

function CrimeNetworksPanel({ clusters }: { clusters: CrimeCluster[] }) {
  const maxCases = Math.max(...clusters.map(c => c.caseCount), 1)

  return (
    <div>
      <div className="section-header flex items-center gap-2">
        <Users className="w-3.5 h-3.5 text-emerald-500" />
        Crime Type Clusters
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-96 overflow-y-auto custom-scrollbar pr-1">
        {clusters.map((cluster, i) => {
          const pct = Math.round((cluster.caseCount / maxCases) * 100)
          const colorClass = CRIME_CLUSTER_COLORS[cluster.crimeType] ?? 'bg-slate-500/20 text-slate-400'

          return (
            <motion.div
              key={cluster.crimeTypeRowid}
              {...FADE_UP}
              transition={{ duration: 0.25, delay: i * 0.04 }}
              className="glass-card p-4"
            >
              <div className="flex items-center justify-between mb-3">
                <Badge variant="outline" className={colorClass}>
                  {cluster.crimeType}
                </Badge>
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                  {cluster.caseCount} {cluster.caseCount === 1 ? 'case' : 'cases'}
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-3">
                <span className="text-2xl font-bold text-foreground tabular-nums">
                  {cluster.suspectCount}
                </span>
                <span className="text-xs text-muted-foreground">suspects linked</span>
              </div>
              {/* Progress bar */}
              <div className="w-full h-1.5 bg-white/5 rounded-full overflow-hidden mb-3">
                <motion.div
                  className="h-full rounded-full bg-emerald-500/60"
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.6, delay: i * 0.04 + 0.15 }}
                />
              </div>
              {/* Top suspects */}
              {cluster.topSuspects.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {cluster.topSuspects.map(name => (
                    <span key={name} className="text-[11px] text-muted-foreground bg-white/[0.03] px-1.5 py-0.5 rounded">
                      {name}
                    </span>
                  ))}
                </div>
              )}
            </motion.div>
          )
        })}
      </div>
      {clusters.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-8">No cluster data available.</p>
      )}
    </div>
  )
}

// ── 2. Repeat Offenders ──────────────────────────────────────────────────────

function RepeatOffendersPanel({ offenders }: { offenders: RepeatOffenderRow[] }) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return offenders
    return offenders.filter(o =>
      o.suspect.suspect_name.toLowerCase().includes(q) ||
      o.crimeTypes.some(ct => ct.toLowerCase().includes(q)) ||
      o.districts.some(d => d.toLowerCase().includes(q))
    )
  }, [offenders, search])

  return (
    <div>
      <div className="section-header flex items-center gap-2">
        <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
        Flagged Repeat Offenders
      </div>

      {/* Search */}
      <div className="relative mb-4 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search by name, crime type, or district..."
          className="pl-9 h-9 bg-white/[0.03] border-white/[0.06] text-sm placeholder:text-muted-foreground/60"
        />
      </div>

      {/* Table */}
      <div className="max-h-96 overflow-y-auto custom-scrollbar">
        <table className="table-dossier w-full">
          <thead className="sticky top-0 z-10">
            <tr className="bg-[#0a0f1a]">
              <th className="text-left rounded-tl-lg">Suspect</th>
              <th className="text-left">Crime Types</th>
              <th className="text-left">Districts</th>
              <th className="text-center">Status</th>
              <th className="text-center rounded-tr-lg">Repeat</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => (
              <motion.tr
                key={row.suspect.ROWID}
                {...FADE_UP}
                transition={{ duration: 0.2, delay: i * 0.03 }}
                className="cursor-default"
              >
                <td>
                  <div className="font-medium text-foreground text-sm">{row.suspect.suspect_name}</div>
                  <div className="text-[11px] text-muted-foreground">{row.suspect.age}y · {row.suspect.gender}</div>
                </td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    {row.crimeTypes.slice(0, 3).map(ct => (
                      <Badge key={ct} variant="outline" className="text-[11px] px-1.5 py-0 bg-white/[0.03] border-white/[0.06] text-slate-300">
                        {ct}
                      </Badge>
                    ))}
                    {row.crimeTypes.length > 3 && (
                      <span className="text-[11px] text-muted-foreground self-center">+{row.crimeTypes.length - 3}</span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="flex flex-wrap gap-1">
                    {row.districts.slice(0, 2).map(d => (
                      <span key={d} className="text-[11px] text-muted-foreground flex items-center gap-0.5">
                        <MapPin className="w-2.5 h-2.5" />{d}
                      </span>
                    ))}
                    {row.districts.length > 2 && (
                      <span className="text-[11px] text-muted-foreground">+{row.districts.length - 2}</span>
                    )}
                  </div>
                </td>
                <td className="text-center">
                  <Badge variant="outline" className={`text-[11px] ${ARREST_BADGE[row.suspect.arrest_status] ?? 'bg-slate-500/15 text-slate-400 border-slate-500/30'}`}>
                    {row.suspect.arrest_status}
                  </Badge>
                </td>
                <td className="text-center">
                  <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-red-500/15 text-red-400 text-xs font-bold tabular-nums">
                    {row.repeatCount}
                  </span>
                </td>
              </motion.tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No repeat offenders match your search.</p>
        )}
      </div>
    </div>
  )
}

// ── 3. Linked Cases ──────────────────────────────────────────────────────────

function LinkedCasesPanel({ entries }: { entries: LinkedCaseEntry[] }) {
  return (
    <div>
      <div className="section-header flex items-center gap-2">
        <Link2 className="w-3.5 h-3.5 text-cyan-500" />
        Suspects Connecting Multiple Cases
      </div>
      <div className="max-h-96 overflow-y-auto custom-scrollbar pr-1 space-y-3">
        {entries.map((entry, i) => (
          <motion.div
            key={entry.suspectName}
            {...FADE_UP}
            transition={{ duration: 0.25, delay: i * 0.04 }}
            className="glass-card p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-cyan-500/15 flex items-center justify-center flex-shrink-0">
                  <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{entry.suspectName}</p>
                  <p className="text-[11px] text-muted-foreground">{entry.cases.length} cases linked</p>
                </div>
              </div>
            </div>

            {/* Visual link indicator */}
            <div className="flex items-center gap-1.5 mb-3">
              {entry.cases.map((c, ci) => (
                <div key={c.ROWID} className="flex items-center gap-1.5">
                  {ci > 0 && (
                    <div className="w-4 h-px bg-emerald-500/40 flex-shrink-0" />
                  )}
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 rounded bg-white/[0.04] flex items-center justify-center">
                      <span className="text-[10px] font-mono text-muted-foreground">{ci + 1}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* FIR badges */}
            <div className="flex flex-wrap gap-1.5">
              {entry.cases.map(c => (
                <Badge
                  key={c.ROWID}
                  variant="outline"
                  className="text-[11px] font-mono px-2 py-0.5 bg-white/[0.03] border-white/[0.06] text-slate-300"
                >
                  {c.fir_number}
                  <span className="ml-1.5 text-muted-foreground/60">
                    {getDemoCrimeTypeName(c.crime_type_rowid)}
                  </span>
                </Badge>
              ))}
            </div>
          </motion.div>
        ))}
        {entries.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No linked case data available.</p>
        )}
      </div>
    </div>
  )
}

// ── 4. Cross-District ────────────────────────────────────────────────────────

function CrossDistrictPanel({ entries }: { entries: CrossDistrictEntry[] }) {
  return (
    <div>
      <div className="section-header flex items-center gap-2">
        <MapPin className="w-3.5 h-3.5 text-rose-500" />
        Suspects Operating Across Multiple Districts
      </div>
      <div className="max-h-96 overflow-y-auto custom-scrollbar pr-1 space-y-3">
        {entries.map((entry, i) => (
          <motion.div
            key={entry.suspectName}
            {...FADE_UP}
            transition={{ duration: 0.25, delay: i * 0.04 }}
            className="glass-card p-4"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-rose-500/15 flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{entry.suspectName}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {entry.districts.length} districts · {entry.totalCases} {entry.totalCases === 1 ? 'case' : 'cases'}
                  </p>
                </div>
              </div>
              <Badge variant="outline" className="text-[11px] bg-rose-500/10 text-rose-400 border-rose-500/20">
                {entry.districts.length} districts
              </Badge>
            </div>

            {/* District connection visual */}
            <div className="flex items-center gap-1 mb-3 overflow-x-auto pb-1">
              {entry.districts.map((district, di) => (
                <div key={district} className="flex items-center gap-1">
                  {di > 0 && (
                    <svg width="20" height="12" viewBox="0 0 20 12" className="flex-shrink-0 text-emerald-500/40">
                      <line x1="0" y1="6" x2="14" y2="6" stroke="currentColor" strokeWidth="1.5" strokeDasharray="2 2" />
                      <polygon points="14,3 20,6 14,9" fill="currentColor" />
                    </svg>
                  )}
                  <div className="flex flex-col items-center bg-white/[0.03] rounded-lg px-2.5 py-1.5 min-w-0">
                    <MapPin className="w-3 h-3 text-emerald-500/60 mb-0.5" />
                    <span className="text-[11px] text-foreground whitespace-nowrap">{district}</span>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {entry.districtCaseCounts[district]} {entry.districtCaseCounts[district] === 1 ? 'case' : 'cases'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
        {entries.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">No cross-district suspects found.</p>
        )}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function NetworkTab() {
  const [activeTab, setActiveTab] = useState<SubTab>('networks')

  // Compute all data once
  const clusters = useMemo(() => computeCrimeClusters(), [])
  const repeatOffenders = useMemo(() => computeRepeatOffenders(), [])
  const linkedCases = useMemo(() => computeLinkedCases(), [])
  const crossDistrict = useMemo(() => computeCrossDistrict(), [])

  // Summary stats for the header
  const stats = useMemo(() => ({
    totalClusters: clusters.length,
    repeatCount: repeatOffenders.length,
    linkedCount: linkedCases.length,
    crossDistrictCount: crossDistrict.length,
  }), [clusters, repeatOffenders, linkedCases, crossDistrict])

  return (
    <div className="space-y-5">
      {/* Summary strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: 'Crime Clusters', value: stats.totalClusters, color: 'text-emerald-400' },
          { label: 'Repeat Offenders', value: stats.repeatCount, color: 'text-amber-400' },
          { label: 'Linked Suspects', value: stats.linkedCount, color: 'text-cyan-400' },
          { label: 'Cross-District', value: stats.crossDistrictCount, color: 'text-rose-400' },
        ].map(s => (
          <div key={s.label} className="glass-card p-3 text-center">
            <p className={`text-xl font-bold tabular-nums ${s.color}`}>{s.value}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Sub-tab button group */}
      <div className="flex flex-wrap gap-1.5 bg-white/[0.02] border border-white/[0.06] rounded-lg p-1.5">
        {SUBTABS.map(tab => {
          const Icon = tab.icon
          const isActive = activeTab === tab.key
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`
                flex items-center gap-2 px-3.5 py-2 rounded-md text-sm font-medium transition-all duration-150
                ${isActive
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 shadow-sm shadow-emerald-500/5'
                  : 'text-muted-foreground hover:text-foreground hover:bg-white/[0.03] border border-transparent'
                }
              `}
            >
              <Icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      <motion.div
        key={activeTab}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
      >
        {activeTab === 'networks' && <CrimeNetworksPanel clusters={clusters} />}
        {activeTab === 'repeaters' && <RepeatOffendersPanel offenders={repeatOffenders} />}
        {activeTab === 'linked' && <LinkedCasesPanel entries={linkedCases} />}
        {activeTab === 'cross' && <CrossDistrictPanel entries={crossDistrict} />}
      </motion.div>
    </div>
  )
}