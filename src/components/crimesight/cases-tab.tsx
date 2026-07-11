'use client'

import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import {
  Search, Filter, ChevronDown, ChevronUp, FileText, MapPin,
  ChevronLeft, ChevronRight, Check, Shield, Network, X, Users, Search as SearchIcon
} from 'lucide-react'
import {
  DEMO_CASES, DEMO_DISTRICTS, DEMO_CRIME_TYPES,
  getDemoDistrictName, getDemoCrimeTypeName,
  DEMO_NARRATIVE_ARCS, getCaseNarrativeArc, getArcCases, getCaseSuspects,
  getCaseTimeline,
} from '@/lib/demo-data'
import InvestigationTimeline from '@/components/crimesight/investigation-timeline'
import CaseCrackerModal from '@/components/crimesight/case-cracker-modal'
import AiReportModal from '@/components/crimesight/ai-report-modal'
import { useCrimeSightStore } from '@/lib/store'

const ITEMS_PER_PAGE = 15

const PRIORITY_STYLES: Record<string, string> = {
  Critical: 'text-red-400 bg-red-500/10 border-red-500/20',
  High: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  Medium: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/20',
  Low: 'text-slate-400 bg-slate-500/10 border-slate-500/20',
}

const STATUS_STYLES: Record<string, string> = {
  Open: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  'Under Investigation': 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  Closed: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  'Charge Sheet Filed': 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
  'Transfer Pending': 'text-slate-400 bg-slate-500/10 border-slate-500/20',
}

const RISK_COLORS: Record<string, string> = {
  high: '#ef4444', medium: '#f59e0b', low: '#10b981',
}

const ARC_BADGE_STYLES: Record<string, string> = {
  'operation-black-lotus': 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  'majestic-pickpocket-ring': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  'kalaburagi-murder-series': 'bg-red-500/10 text-red-400 border-red-500/20',
}

const ARREST_STYLES: Record<string, string> = {
  'Arrested': 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
  'Absconding': 'text-red-400 bg-red-500/10 border-red-500/20',
  'Released on Bail': 'text-amber-400 bg-amber-500/10 border-amber-500/20',
}

function getRiskColor(score: number) {
  if (score >= 70) return 'high'
  if (score >= 40) return 'medium'
  return 'low'
}

export default function CasesTab() {
  const [search, setSearch] = useState('')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const [crackCase, setCrackCase] = useState<{ caseId: string; fir: string; crimeType: string; district: string } | null>(null)
  const [reportCase, setReportCase] = useState<number | null>(null)
  const {
    selectedFirId, navigateToDistrict,
    activeNarrativeArc, setActiveNarrativeArc, clearArcSelection,
    navigateToArcNetwork, navigateToSuspect,
  } = useCrimeSightStore()

  // When navigated from another tab, selectedFirId takes precedence for expansion
  const effectiveExpandedRow = selectedFirId || expandedRow

  // Reset page when arc filter changes (store-driven, not user-initiated)
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setPage(1) }, [activeNarrativeArc])

  const activeArc = activeNarrativeArc ? DEMO_NARRATIVE_ARCS.find(a => a.id === activeNarrativeArc) ?? null : null

  const filtered = useMemo(() => {
    // Start with arc-filtered set if an arc is active
    let data = activeNarrativeArc ? getArcCases(activeNarrativeArc) : [...DEMO_CASES]
    if (search) {
      const q = search.toLowerCase()
      data = data.filter(c =>
        c.fir_number.toLowerCase().includes(q) ||
        getDemoCrimeTypeName(c.crime_type_rowid).toLowerCase().includes(q) ||
        c.place_of_occurrence.toLowerCase().includes(q)
      )
    }
    if (districtFilter !== 'all') data = data.filter(c => c.district_rowid === districtFilter)
    if (statusFilter !== 'all') data = data.filter(c => c.case_status === statusFilter)
    if (priorityFilter !== 'all') data = data.filter(c => c.case_priority === priorityFilter)
    return data
  }, [search, districtFilter, statusFilter, priorityFilter, activeNarrativeArc])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)
  const paged = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  const uniqueDistricts = useMemo(() =>
    [...new Set(DEMO_CASES.map(c => c.district_rowid))].map(id => ({ id, name: getDemoDistrictName(id) })).sort((a, b) => a.name.localeCompare(b.name)),
  [])
  const uniqueStatuses = ['Open', 'Under Investigation', 'Closed', 'Charge Sheet Filed', 'Transfer Pending']
  const uniquePriorities = ['Critical', 'High', 'Medium', 'Low']
  const showArcColumn = paged.some(c => getCaseNarrativeArc(c.ROWID) !== null)

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <FileText className="size-4 text-emerald-400" />
          <h2 className="text-[13px] font-semibold text-slate-300 tracking-[0.12em] uppercase">
            FIR Registry
          </h2>
        </div>
        <span className="text-[10px] text-slate-500 tabular-nums">
          {filtered.length} cases
        </span>
      </div>

      <div className="flex flex-col lg:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-500" />
          <Input
            placeholder="Search FIR no., IPC section, or location…"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="pl-9 h-9 text-xs bg-white/[0.03] border-white/[0.08] focus:border-emerald-500/30 rounded-lg transition-all"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-8 text-xs bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/15 text-slate-300 justify-between min-w-[140px] font-normal">
                <span className="truncate">{districtFilter === 'all' ? 'All Districts' : getDemoDistrictName(districtFilter)}</span>
                <ChevronDown className="size-3 text-slate-500 ml-1.5 shrink-0" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[200px] p-1 bg-[#111827] border-white/10" align="start">
              <div className="max-h-60 overflow-y-auto custom-scrollbar">
                <button
                  onClick={() => { setDistrictFilter('all'); setPage(1) }}
                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md flex items-center justify-between ${districtFilter === 'all' ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  All Districts
                  {districtFilter === 'all' && <Check className="size-3" />}
                </button>
                {uniqueDistricts.map(d => (
                  <button
                    key={d.id}
                    onClick={() => { setDistrictFilter(d.id); setPage(1) }}
                    className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md flex items-center justify-between ${districtFilter === d.id ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-300 hover:bg-white/5'}`}
                  >
                    {d.name}
                    {districtFilter === d.id && <Check className="size-3" />}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-8 text-xs bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/15 text-slate-300 justify-between min-w-[140px] font-normal">
                <span className="truncate">{statusFilter === 'all' ? 'All Status' : statusFilter}</span>
                <ChevronDown className="size-3 text-slate-500 ml-1.5 shrink-0" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[200px] p-1 bg-[#111827] border-white/10" align="start">
              <div className="max-h-60 overflow-y-auto custom-scrollbar">
                <button
                  onClick={() => { setStatusFilter('all'); setPage(1) }}
                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md flex items-center justify-between ${statusFilter === 'all' ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  All Status
                  {statusFilter === 'all' && <Check className="size-3" />}
                </button>
                {uniqueStatuses.map(s => (
                  <button
                    key={s}
                    onClick={() => { setStatusFilter(s); setPage(1) }}
                    className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md flex items-center justify-between ${statusFilter === s ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-300 hover:bg-white/5'}`}
                  >
                    {s}
                    {statusFilter === s && <Check className="size-3" />}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-8 text-xs bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/15 text-slate-300 justify-between min-w-[140px] font-normal">
                <span className="truncate">{priorityFilter === 'all' ? 'All Priority' : priorityFilter}</span>
                <ChevronDown className="size-3 text-slate-500 ml-1.5 shrink-0" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[200px] p-1 bg-[#111827] border-white/10" align="start">
              <div className="max-h-60 overflow-y-auto custom-scrollbar">
                <button
                  onClick={() => { setPriorityFilter('all'); setPage(1) }}
                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md flex items-center justify-between ${priorityFilter === 'all' ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  All Priority
                  {priorityFilter === 'all' && <Check className="size-3" />}
                </button>
                {uniquePriorities.map(p => (
                  <button
                    key={p}
                    onClick={() => { setPriorityFilter(p); setPage(1) }}
                    className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md flex items-center justify-between ${priorityFilter === p ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-300 hover:bg-white/5'}`}
                  >
                    {p}
                    {priorityFilter === p && <Check className="size-3" />}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className="h-8 text-xs bg-white/5 border-white/10 hover:bg-white/8 hover:border-white/15 text-slate-300 justify-between min-w-[170px] font-normal">
                <span className="truncate">{activeArc ? activeArc.name : 'All Operations'}</span>
                <ChevronDown className="size-3 text-slate-500 ml-1.5 shrink-0" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[240px] p-1 bg-[#111827] border-white/10" align="start">
              <div className="max-h-60 overflow-y-auto custom-scrollbar">
                <button
                  onClick={() => { clearArcSelection(); setPage(1) }}
                  className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md flex items-center justify-between ${!activeNarrativeArc ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-300 hover:bg-white/5'}`}
                >
                  All Operations
                  {!activeNarrativeArc && <Check className="size-3" />}
                </button>
                {DEMO_NARRATIVE_ARCS.map(arc => (
                  <button
                    key={arc.id}
                    onClick={() => { setActiveNarrativeArc(arc.id); setPage(1) }}
                    className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md flex items-center justify-between ${activeNarrativeArc === arc.id ? 'bg-emerald-500/10 text-emerald-400' : 'text-slate-300 hover:bg-white/5'}`}
                  >
                    <span className="truncate">{arc.name}</span>
                    {activeNarrativeArc === arc.id && <Check className="size-3 shrink-0" />}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {activeArc && (
        <div className={`flex items-center justify-between gap-3 px-3.5 py-2 mb-3 rounded-lg border ${
          activeArc.status === 'CRITICAL — Active Manhunt'
            ? 'bg-red-500/5 border-red-500/20'
            : 'bg-amber-500/5 border-amber-500/20'
        }`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-2 h-2 rounded-full shrink-0 ${
              activeArc.status === 'CRITICAL — Active Manhunt' ? 'bg-red-500' : 'bg-amber-500'
            }`} />
            <span className="text-[11px] text-slate-300 truncate">
              {activeArc.name} — {activeArc.caseIds.length} linked FIR{activeArc.caseIds.length !== 1 ? 's' : ''}
            </span>
          </div>
          <button
            onClick={clearArcSelection}
            className="shrink-0 flex items-center gap-1 text-[10px] text-slate-500 hover:text-slate-300 transition-colors"
          >
            Clear Filter <X className="size-3" />
          </button>
        </div>
      )}

      <div className="glass-card overflow-hidden border-t border-emerald-500/10">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="table-dossier w-full">
            <thead>
              <tr>
                <th className="w-8"></th>
                <th>FIR Number</th>
                <th>Crime Type</th>
                <th className="hidden md:table-cell">District</th>
                <th>Status</th>
                <th>Priority</th>
                {showArcColumn && <th>Operation</th>}
                <th className="hidden lg:table-cell">Date</th>
                <th className="hidden lg:table-cell w-28">Priority Index</th>
              </tr>
            </thead>
            <tbody>
              <AnimatePresence>
                {paged.map((c, i) => {
                  const expanded = effectiveExpandedRow === c.ROWID
                  const riskColor = getRiskColor(c.ai_risk_score || 0)
                  return (
                    <motion.tr
                      key={c.ROWID}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                      className="cursor-pointer hover:bg-white/[0.02]"
                      onClick={() => setExpandedRow(expanded ? null : c.ROWID)}
                    >
                      <td className="text-slate-600">
                        {expanded ? <ChevronUp className="size-3" /> : <ChevronDown className="size-3" />}
                      </td>
                      <td>
                        <span className="font-mono text-xs text-emerald-400">{c.fir_number}</span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          <span className="text-xs">{getDemoCrimeTypeName(c.crime_type_rowid)}</span>
                        </div>
                      </td>
                      <td className="hidden md:table-cell">
                        <button
                          onClick={(e) => { e.stopPropagation(); navigateToDistrict(c.district_rowid) }}
                          className="text-xs text-slate-400 hover:text-emerald-300 transition-colors flex items-center gap-1"
                        >
                          <MapPin className="size-2.5" />
                          {getDemoDistrictName(c.district_rowid)}
                        </button>
                      </td>
                      <td>
                        <Badge variant="outline" className={`text-[10px] px-1.5 ${STATUS_STYLES[c.case_status] || ''}`}>
                          {c.case_status}
                        </Badge>
                      </td>
                      <td>
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-1.5 ${PRIORITY_STYLES[c.case_priority] || ''}`}
                        >
                          {c.case_priority}
                        </Badge>
                      </td>
                      {showArcColumn && (
                        <td>
                          {(() => {
                            const arc = getCaseNarrativeArc(c.ROWID)
                            if (!arc) return <span className="text-[10px] text-slate-600">—</span>
                            return (
                              <Badge variant="outline" className={`text-[9px] px-1.5 whitespace-nowrap ${ARC_BADGE_STYLES[arc.id] || 'bg-slate-500/10 text-slate-400 border-slate-500/20'}`}>
                                {arc.name}
                              </Badge>
                            )
                          })()}
                        </td>
                      )}
                      <td className="hidden lg:table-cell">
                        <span className="text-xs text-slate-500">
                          {c.complaint_datetime?.split(' ')[0] || '—'}
                        </span>
                      </td>
                      <td className="hidden lg:table-cell">
                        <div className="flex items-center gap-2">
                          <div className="threat-bar flex-1">
                            <div className="threat-bar-fill" style={{ width: `${c.ai_risk_score || 0}%`, background: RISK_COLORS[riskColor] }} />
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 w-6 text-right">{c.ai_risk_score || 0}</span>
                        </div>
                      </td>
                    </motion.tr>
                  )
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>

        {effectiveExpandedRow && (() => {
          const c = DEMO_CASES.find(x => x.ROWID === effectiveExpandedRow)
          if (!c) return null
          return (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="border-t border-white/[0.06] p-4 bg-white/[0.02]"
              onClick={e => e.stopPropagation()}
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-slate-500 mb-1">FIR Number</p>
                  <p className="font-mono text-emerald-400">{c.fir_number}</p>
                </div>
                <div>
                  <p className="text-slate-500 mb-1">Place of Occurrence</p>
                  <p className="text-slate-300">{c.place_of_occurrence}</p>
                </div>
                <div>
                  <p className="text-slate-500 mb-1">Complaint Mode</p>
                  <p className="text-slate-300">{c.complaint_mode}</p>
                </div>
                <div>
                  <p className="text-slate-500 mb-1">Occurrence</p>
                  <p className="text-slate-300">{c.occurrence_datetime || '—'}</p>
                </div>
                <div>
                  <p className="text-slate-500 mb-1">Complaint</p>
                  <p className="text-slate-300">{c.complaint_datetime || '—'}</p>
                </div>
                <div>
                  <p className="text-slate-500 mb-1">Case Priority Index (CPI)</p>
                  <p className="font-bold" style={{ color: RISK_COLORS[getRiskColor(c.ai_risk_score || 0)] }}>{c.ai_risk_score}/100</p>
                </div>
                <div className="hidden md:block">
                  <p className="text-slate-500 mb-1">Investigation Status</p>
                  <p className="text-slate-300">{c.case_status === 'Closed' ? 'Case disposed' : c.case_status === 'Under Investigation' ? 'IO assigned, investigation in progress' : c.case_status === 'Charge Sheet Filed' ? 'Chargesheet filed before Hon\'ble Court' : c.case_status}</p>
                </div>
              </div>
              {c.ai_summary && (
                <div className="mt-3 p-3.5 rounded-lg bg-emerald-500/5 border border-emerald-500/15">
                  <p className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                    <Shield className="size-3" />
                    SCRB Intelligence Note
                  </p>
                  <p className="text-xs text-slate-300 leading-relaxed">{c.ai_summary}</p>
                </div>
              )}
              {(() => {
                const caseSuspects = getCaseSuspects(c.ROWID)
                if (caseSuspects.length === 0) return null
                return (
                  <div className="mt-3 p-3.5 rounded-lg bg-white/[0.02] border border-white/[0.06]">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <Users className="size-3" />
                      Linked Suspects
                    </p>
                    <div className="space-y-2">
                      {caseSuspects.map(s => (
                        <div key={s.ROWID} className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2 min-w-0">
                            <button
                              onClick={() => navigateToSuspect(s.suspect_name)}
                              className="text-xs text-emerald-400 hover:text-emerald-300 transition-colors truncate"
                            >
                              {s.suspect_name}
                            </button>
                            {s.is_repeat_offender && (
                              <Badge variant="outline" className="text-[8px] px-1 py-0 bg-amber-500/10 text-amber-400 border-amber-500/20 whitespace-nowrap">
                                Repeat Offender
                              </Badge>
                            )}
                          </div>
                          <Badge variant="outline" className={`text-[9px] px-1.5 shrink-0 ${ARREST_STYLES[s.arrest_status] || 'text-slate-400 bg-slate-500/10 border-slate-500/20'}`}>
                            {s.arrest_status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })()}
              {(() => {
                const timelineEvents = getCaseTimeline(c.ROWID)
                if (timelineEvents.length === 0) return null
                return (
                  <div className="mt-3 p-3.5 rounded-lg bg-white/[0.02] border border-white/[0.06]">
                    <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mb-2.5">
                      Investigation Timeline
                    </p>
                    <InvestigationTimeline events={timelineEvents} />
                  </div>
                )
              })()}
              <div className="flex items-center gap-2 pt-2 mt-3 border-t border-white/[0.04]">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCrackCase({
                    caseId: c.ROWID,
                    fir: c.fir_number,
                    crimeType: getDemoCrimeTypeName(c.crime_type_rowid),
                    district: getDemoDistrictName(c.district_rowid),
                  })}
                  className="h-7 px-3 text-[10px] border-red-500/20 text-red-400 hover:bg-red-500/10 hover:text-red-300 hover:border-red-500/30"
                >
                  <SearchIcon className="size-3 mr-1.5" />
                  Case Cracker
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setReportCase(parseInt(c.ROWID.replace('case-', ''), 10))}
                  className="h-7 px-3 text-[10px] border-amber-500/20 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300 hover:border-amber-500/30"
                >
                  <FileText className="size-3 mr-1.5" />
                  Generate Report
                </Button>
                {(() => {
                  const arc = getCaseNarrativeArc(c.ROWID)
                  if (!arc) return null
                  return (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => navigateToArcNetwork(arc.id)}
                      className="h-7 px-3 text-[10px] border-white/10 hover:bg-emerald-500/10 hover:border-emerald-500/30 text-slate-300 hover:text-emerald-300 ml-auto"
                    >
                      <Network className="size-3 mr-1.5" />
                      View in Network
                    </Button>
                  )
                })()}
              </div>
            </motion.div>
          )
        })()}
      </div>

      <div className="flex items-center justify-between mt-4 text-xs">
        <span className="text-slate-400 tabular-nums">
          Showing {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, filtered.length)} of {filtered.length} FIRs (CCTNS)
        </span>
        <div className="flex gap-1.5">
          <Button variant="outline" size="sm" className="h-7 px-3 text-[10px] border-white/10 hover:bg-emerald-500/10 hover:border-emerald-500/30" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
            <ChevronLeft className="size-3 mr-1" /> Prev
          </Button>
          <Button variant="outline" size="sm" className="h-7 px-3 text-[10px] border-white/10 hover:bg-emerald-500/10 hover:border-emerald-500/30" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
            Next <ChevronRight className="size-3 ml-1" />
          </Button>
        </div>
      </div>
      <div className="flex items-center justify-between mt-3 pt-2 border-t border-white/[0.04]">
        <span className="text-[9px] text-slate-600">Data sourced from CCTNS / SCRB Crime Database</span>
        <span className="text-[9px] text-slate-600 tabular-nums">Last sync: {new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false })} hrs</span>
      </div>

      {crackCase && (
        <CaseCrackerModal
          caseId={crackCase.caseId}
          fir={crackCase.fir}
          crimeType={crackCase.crimeType}
          district={crackCase.district}
          onClose={() => setCrackCase(null)}
        />
      )}
      {reportCase !== null && (
        <AiReportModal
          caseId={reportCase}
          onClose={() => setReportCase(null)}
        />
      )}
    </div>
  )
}