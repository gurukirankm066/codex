'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Search, Filter, ChevronDown, ChevronUp, FileText, MapPin,
  ChevronLeft, ChevronRight
} from 'lucide-react'
import {
  DEMO_CASES, DEMO_DISTRICTS, DEMO_CRIME_TYPES,
  getDemoDistrictName, getDemoCrimeTypeName
} from '@/lib/demo-data'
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
  const { selectedFirId, navigateToDistrict } = useCrimeSightStore()

  // When navigated from another tab, selectedFirId takes precedence for expansion
  const effectiveExpandedRow = selectedFirId || expandedRow

  const filtered = useMemo(() => {
    let data = [...DEMO_CASES]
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
  }, [search, districtFilter, statusFilter, priorityFilter])

  const totalPages = Math.ceil(filtered.length / ITEMS_PER_PAGE)
  const paged = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE)

  const uniqueDistricts = useMemo(() =>
    [...new Set(DEMO_CASES.map(c => c.district_rowid))].map(id => ({ id, name: getDemoDistrictName(id) })).sort((a, b) => a.name.localeCompare(b.name)),
  [])
  const uniqueStatuses = ['Open', 'Under Investigation', 'Closed', 'Charge Sheet Filed', 'Transfer Pending']
  const uniquePriorities = ['Critical', 'High', 'Medium', 'Low']

  return (
    <div>
      <div className="section-header flex items-center justify-between">
        <span>FIR Registry</span>
        <span className="text-[10px] text-slate-500 normal-case tracking-normal font-normal">{filtered.length} cases</span>
      </div>

      <div className="flex flex-col lg:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-slate-500" />
          <Input
            placeholder="Search FIR number, crime type, location..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
            className="pl-9 h-8 text-xs bg-white/5 border-white/10"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <select value={districtFilter} onChange={e => { setDistrictFilter(e.target.value); setPage(1) }}
            className="h-8 text-xs bg-white/5 border border-white/10 rounded-md px-2 text-slate-300 appearance-none cursor-pointer">
            <option value="all">All Districts</option>
            {uniqueDistricts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}
            className="h-8 text-xs bg-white/5 border border-white/10 rounded-md px-2 text-slate-300 appearance-none cursor-pointer">
            <option value="all">All Status</option>
            {uniqueStatuses.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={priorityFilter} onChange={e => { setPriorityFilter(e.target.value); setPage(1) }}
            className="h-8 text-xs bg-white/5 border border-white/10 rounded-md px-2 text-slate-300 appearance-none cursor-pointer">
            <option value="all">All Priority</option>
            {uniquePriorities.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
      </div>

      <div className="glass-card overflow-hidden">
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
                <th className="hidden lg:table-cell">Date</th>
                <th className="hidden lg:table-cell w-28">Risk Score</th>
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
                          className="text-xs text-slate-400 hover:text-emerald-400 transition-colors flex items-center gap-1"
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
                        <Badge variant="outline" className={`text-[10px] px-1.5 ${PRIORITY_STYLES[c.case_priority] || ''}`}>
                          {c.case_priority}
                        </Badge>
                      </td>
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
                  <p className="text-slate-500 mb-1">AI Risk Score</p>
                  <p className="font-bold" style={{ color: RISK_COLORS[getRiskColor(c.ai_risk_score || 0)] }}>{c.ai_risk_score}/100</p>
                </div>
              </div>
              {c.ai_summary && (
                <div className="mt-3 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/10">
                  <p className="text-[10px] text-emerald-400 font-semibold uppercase tracking-wider mb-1">AI Assessment</p>
                  <p className="text-xs text-slate-300 leading-relaxed">{c.ai_summary}</p>
                </div>
              )}
            </motion.div>
          )
        })()}
      </div>

      <div className="flex items-center justify-between mt-4 text-xs">
        <span className="text-slate-500">
          Showing {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, filtered.length)} of {filtered.length}
        </span>
        <div className="flex gap-1">
          <Button variant="outline" size="sm" className="h-7 px-2" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
            <ChevronLeft className="size-3" /> Prev
          </Button>
          <Button variant="outline" size="sm" className="h-7 px-2" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
            Next <ChevronRight className="size-3" />
          </Button>
        </div>
      </div>
    </div>
  )
}