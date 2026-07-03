'use client'

import { useEffect, useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import CaseCrackerModal from '@/components/crimesight/case-cracker-modal'
import VoiceFirModal from '@/components/crimesight/voice-fir-modal'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Plus,
  Search,
  Loader2,
  ShieldAlert,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  FileText,
  Clock,
  MapPin,
  AlertTriangle,
  Filter,
  Mic,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

// ===================== Types =====================

interface CaseRow {
  ROWID: string
  fir_number: string
  crime_type_name: string
  district_name: string
  case_status: string
  case_priority: string
  complaint_datetime: string
  [key: string]: unknown
}

interface Pagination {
  page: number
  limit: number
  total: number
  pages: number
}

interface DistrictOption {
  id: string
  name: string
}

interface CrimeTypeOption {
  ROWID: string
  crime_type_name: string
}

// ===================== Constants =====================

const STATUS_OPTIONS = [
  'All',
  'Open',
  'Under Investigation',
  'Charge Sheet Filed',
  'Closed',
]

const PRIORITY_OPTIONS = ['All', 'Critical', 'High', 'Medium', 'Low']

const COMPLAINT_MODES = ['Written', 'Oral', 'Online', 'Telephone', 'Email']

const statusStyles: Record<string, string> = {
  'Open': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-[0_0_8px_rgba(16,185,129,0.15)]',
  'Under Investigation': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'Charge Sheet Filed': 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  'Closed': 'bg-slate-500/15 text-slate-400 border-slate-500/30',
}

const priorityStyles: Record<string, string> = {
  'Critical': 'bg-red-500/15 text-red-400 border-red-500/30 shadow-[0_0_6px_rgba(239,68,68,0.15)]',
  'High': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'Medium': 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  'Low': 'bg-slate-500/15 text-slate-400 border-slate-500/30',
}

const priorityBorderStyles: Record<string, string> = {
  'Critical': 'border-l-red-500',
  'High': 'border-l-amber-500',
  'Medium': 'border-l-yellow-500',
  'Low': 'border-l-emerald-500',
}

function timeAgo(dateStr: string): string {
  if (!dateStr) return '-'
  const now = new Date()
  const date = new Date(dateStr.replace(' ', 'T').substring(0, 19))
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000)
  if (seconds < 0) return 'just now'
  if (seconds < 60) return 'just now'
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`
  if (seconds < 2592000) return `${Math.floor(seconds / 86400)}d ago`
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })
}

function formatDate(dateStr: string): string {
  if (!dateStr) return '-'
  const date = new Date(dateStr.replace(' ', 'T').substring(0, 19))
  return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

// ===================== Component =====================

export default function CasesTab() {
  const [cases, setCases] = useState<CaseRow[]>([])
  const [pagination, setPagination] = useState<Pagination | null>(null)
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [districtFilter, setDistrictFilter] = useState('all')
  const [crimeTypeFilter, setCrimeTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('All')
  const [priorityFilter, setPriorityFilter] = useState('All')
  const [page, setPage] = useState(1)
  const [districts, setDistricts] = useState<DistrictOption[]>([])
  const [crimeTypes, setCrimeTypes] = useState<CrimeTypeOption[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [selectedCase, setSelectedCase] = useState<CaseRow | null>(null)
  const [crackOpen, setCrackOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)
  const [voiceFirOpen, setVoiceFirOpen] = useState(false)
  const searchTimeout = useRef<ReturnType<typeof setTimeout>>()

  const [refreshKey, setRefreshKey] = useState(0)
  const [formDistrict, setFormDistrict] = useState('')
  const [formCrimeType, setFormCrimeType] = useState('')
  const [formComplaintMode, setFormComplaintMode] = useState('')
  const [formDescription, setFormDescription] = useState('')
  const [formLocation, setFormLocation] = useState('')
  const [formSuspectName, setFormSuspectName] = useState('')

  // Fetch cases
  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '12',
          search,
          district: districtFilter,
          crimeType: crimeTypeFilter,
          status: statusFilter === 'All' ? '' : statusFilter,
          priority: priorityFilter === 'All' ? '' : priorityFilter,
        })
        const res = await fetch(`/api/cases?${params}`)
        const data = await res.json()
        if (!cancelled) {
          setCases(data.cases || [])
          setPagination(data.pagination || null)
        }
      } catch {
        if (!cancelled) setCases([])
      }
      if (!cancelled) setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [page, search, districtFilter, crimeTypeFilter, statusFilter, priorityFilter, refreshKey])

  // Fetch filter options
  useEffect(() => {
    Promise.all([
      fetch('/api/districts').then(r => r.json()),
      fetch('/api/master/crime-type').then(r => r.json()),
    ]).then(([d, c]) => {
      setDistricts(Array.isArray(d) ? d : Array.isArray(d?.districts) ? d.districts : [])
      setCrimeTypes(Array.isArray(c) ? c : Array.isArray(c?.crimeTypes) ? c.crimeTypes : [])
    }).catch(() => {})
  }, [])

  // Search debounce
  const handleSearch = (value: string) => {
    setSearch(value)
    setPage(1)
    if (searchTimeout.current) clearTimeout(searchTimeout.current)
    searchTimeout.current = setTimeout(() => {}, 300)
  }

  const clearFilters = () => {
    setSearch('')
    setDistrictFilter('all')
    setCrimeTypeFilter('all')
    setStatusFilter('All')
    setPriorityFilter('All')
    setPage(1)
  }

  const hasActiveFilters = search || districtFilter !== 'all' || crimeTypeFilter !== 'all' || statusFilter !== 'All' || priorityFilter !== 'All'

  // Submit new FIR
  const handleSubmit = async () => {
    if (!formDistrict || !formCrimeType) return
    setSubmitting(true)
    try {
      await fetch('/api/cases', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          district_rowid: formDistrict,
          crime_type_rowid: formCrimeType,
          complaint_mode: formComplaintMode,
          case_priority: 'Medium',
          place_of_occurrence: formLocation,
        }),
      })
      setDialogOpen(false)
      resetForm()
      setPage(1)
      setRefreshKey(k => k + 1)
    } catch {
      // silently fail
    }
    setSubmitting(false)
  }

  const resetForm = () => {
    setFormDistrict('')
    setFormCrimeType('')
    setFormComplaintMode('')
    setFormDescription('')
    setFormLocation('')
    setFormSuspectName('')
  }

  const openDetail = (c: CaseRow) => {
    setSelectedCase(c)
    setDetailOpen(true)
  }

  // Pagination
  const pageNumbers = (() => {
    if (!pagination) return []
    const total = pagination.pages
    const current = pagination.page
    const pages: (number | string)[] = []
    if (total <= 7) {
      for (let i = 1; i <= total; i++) pages.push(i)
    } else {
      pages.push(1)
      if (current > 3) pages.push('...')
      for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) pages.push(i)
      if (current < total - 2) pages.push('...')
      pages.push(total)
    }
    return pages
  })()

  return (
    <div className="flex flex-col gap-3">
      {/* ─── FILTER BAR ─── */}
      <div className="glow-card rounded-xl px-4 py-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-slate-600" />
            <Input
              value={search}
              onChange={e => handleSearch(e.target.value)}
              placeholder="Search FIR #, district, crime type..."
              className="h-8 pl-8 bg-black/30 border-white/[0.06] font-mono text-xs text-slate-200 placeholder:text-slate-700 focus-visible:border-emerald-500/30 focus-visible:ring-emerald-500/10 rounded-md"
            />
          </div>

          {/* District filter */}
          <Select value={districtFilter} onValueChange={v => { setDistrictFilter(v); setPage(1) }}>
            <SelectTrigger className="w-[140px] h-8 bg-black/30 border-white/[0.06] text-[10px] text-slate-400 rounded-md">
              <MapPin className="size-3 mr-1 text-slate-600" />
              <SelectValue placeholder="District" />
            </SelectTrigger>
            <SelectContent className="bg-[#0a0f1a] border-white/[0.08]">
              <SelectItem value="all" className="text-xs">All Districts</SelectItem>
              {districts.map(d => (
                <SelectItem key={d.id} value={d.id} className="text-xs">{d.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Crime type filter */}
          <Select value={crimeTypeFilter} onValueChange={v => { setCrimeTypeFilter(v); setPage(1) }}>
            <SelectTrigger className="w-[140px] h-8 bg-black/30 border-white/[0.06] text-[10px] text-slate-400 rounded-md">
              <ShieldAlert className="size-3 mr-1 text-slate-600" />
              <SelectValue placeholder="Crime Type" />
            </SelectTrigger>
            <SelectContent className="bg-[#0a0f1a] border-white/[0.08]">
              <SelectItem value="all" className="text-xs">All Types</SelectItem>
              {crimeTypes.map(c => (
                <SelectItem key={c.ROWID} value={c.ROWID} className="text-xs">{c.crime_type_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status */}
          <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1) }}>
            <SelectTrigger className="w-[130px] h-8 bg-black/30 border-white/[0.06] text-[10px] text-slate-400 rounded-md">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="bg-[#0a0f1a] border-white/[0.08]">
              {STATUS_OPTIONS.map(s => (
                <SelectItem key={s} value={s} className="text-xs">{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Priority */}
          <Select value={priorityFilter} onValueChange={v => { setPriorityFilter(v); setPage(1) }}>
            <SelectTrigger className="w-[110px] h-8 bg-black/30 border-white/[0.06] text-[10px] text-slate-400 rounded-md">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent className="bg-[#0a0f1a] border-white/[0.08]">
              {PRIORITY_OPTIONS.map(p => (
                <SelectItem key={p} value={p} className="text-xs">{p}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Clear + New FIR */}
          <div className="flex items-center gap-2 ml-auto">
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 px-2 text-[9px] text-slate-500 hover:text-red-400 hover:bg-red-500/10">
                <X className="size-3 mr-1" />
                CLEAR
              </Button>
            )}
            <Button
              onClick={() => setVoiceFirOpen(true)}
              className="h-8 px-3 bg-slate-700 hover:bg-slate-600 text-white text-[10px] font-semibold tracking-wider rounded-md"
            >
              <Mic className="size-3.5 mr-1.5" />
              VOICE FIR
            </Button>
            <Button
              onClick={() => setDialogOpen(true)}
              className="h-8 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold tracking-wider rounded-md shadow-[0_0_12px_rgba(16,185,129,0.2)]"
            >
              <Plus className="size-3.5 mr-1.5" />
              NEW FIR
            </Button>
          </div>
        </div>

        {/* Result count */}
        <div className="flex items-center gap-2 mt-2 px-1">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500/60" />
          <span className="text-[9px] font-mono text-slate-600 tracking-wider">
            {loading ? 'SCANNING DATABASE...' : pagination ? `SHOWING ${((pagination.page - 1) * pagination.limit) + 1}–${Math.min(pagination.page * pagination.limit, pagination.total)} OF ${pagination.total} CASES` : 'NO RESULTS'}
          </span>
        </div>
      </div>

      {/* ─── TABLE AREA ─── */}
      <div className="glow-card rounded-xl overflow-hidden flex flex-col">
        {/* Table top accent line */}
        <div className="h-[2px] bg-gradient-to-r from-emerald-500/40 via-emerald-500/10 to-transparent shrink-0" />

        <div className="flex-1 overflow-auto custom-scrollbar">
          <table className="w-full">
            <thead className="sticky top-0 z-10">
              <tr className="bg-[#080d16] border-b border-white/[0.06]">
                {['FIR NUMBER', 'CRIME TYPE', 'DISTRICT', 'STATUS', 'PRIORITY', 'DATE', ''].map((h) => (
                  <th
                    key={h}
                    className={`text-[9px] font-bold tracking-[0.15em] text-slate-500 uppercase text-left px-3 py-2.5 whitespace-nowrap ${h === '' ? 'w-10' : ''}`}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                // Skeleton rows
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={`skel-${i}`} className="border-b border-white/[0.02]">
                    {Array.from({ length: 7 }).map((_, j) => (
                      <td key={j} className="px-3 py-3">
                        <div className="h-3 bg-white/[0.03] rounded animate-pulse" style={{ width: `${50 + Math.random() * 50}%` }} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : cases.length === 0 ? (
                <tr>
                  <td colSpan={7}>
                    <div className="flex flex-col items-center justify-center py-20 gap-3">
                      <FileText className="size-8 text-slate-800" />
                      <p className="text-[11px] tracking-[0.2em] text-slate-600 uppercase font-semibold">No Cases Found</p>
                      <p className="text-[10px] text-slate-700">Adjust filters or file a new FIR</p>
                    </div>
                  </td>
                </tr>
              ) : (
                <AnimatePresence>
                  {cases.map((c, i) => {
                    const pBorder = priorityBorderStyles[c.case_priority] || 'border-l-transparent'
                    return (
                      <motion.tr
                        key={c.ROWID}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.02, duration: 0.2 }}
                        className={`border-b border-white/[0.02] border-l-2 ${pBorder} cursor-pointer transition-colors hover:bg-white/[0.02] group`}
                        onClick={() => openDetail(c)}
                      >
                        <td className="px-3 py-2.5">
                          <span className="text-[11px] font-mono text-emerald-400/90 tracking-wider">{c.fir_number || '-'}</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="text-[11px] text-slate-300">{c.crime_type_name || '-'}</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            <MapPin className="size-2.5 text-slate-600" />
                            {c.district_name || '-'}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex items-center text-[9px] px-1.5 py-0.5 rounded border font-medium ${statusStyles[c.case_status] || 'bg-slate-500/15 text-slate-400 border-slate-500/30'}`}>
                            {c.case_status === 'Open' && <span className="w-1 h-1 rounded-full bg-emerald-400 mr-1 animate-pulse" />}
                            {c.case_status || '-'}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-flex items-center text-[9px] px-1.5 py-0.5 rounded border font-medium ${priorityStyles[c.case_priority] || 'bg-slate-500/15 text-slate-400 border-slate-500/30'}`}>
                            {c.case_priority === 'Critical' && <AlertTriangle className="size-2.5 mr-0.5" />}
                            {c.case_priority || '-'}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="text-[10px] text-slate-500 font-mono" title={formatDate(c.complaint_datetime)}>
                            {timeAgo(c.complaint_datetime)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={e => { e.stopPropagation(); openDetail(c) }}
                              className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors"
                            >
                              <Eye className="size-3" />
                            </button>
                            <button
                              onClick={e => { e.stopPropagation(); setSelectedCase(c); setCrackOpen(true) }}
                              className="w-6 h-6 rounded flex items-center justify-center text-slate-600 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                              title="Crack this case"
                            >
                              <Search className="size-3" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    )
                  })}
                </AnimatePresence>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination && pagination.pages > 1 && (
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-white/[0.04] bg-[#080d16]/50 shrink-0">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={pagination.page <= 1}
              className="flex items-center gap-1 px-2.5 py-1 text-[10px] tracking-wider text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="size-3" />
              PREV
            </button>

            <div className="flex items-center gap-1">
              {pageNumbers.map((p, i) =>
                typeof p === 'string' ? (
                  <span key={`dots-${i}`} className="text-[10px] text-slate-600 px-1">...</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p)}
                    className={`w-7 h-7 rounded text-[10px] font-mono font-medium transition-colors ${
                      p === pagination.page
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shadow-[0_0_8px_rgba(16,185,129,0.15)]'
                        : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.04]'
                    }`}
                  >
                    {p}
                  </button>
                )
              )}
            </div>

            <button
              onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
              disabled={pagination.page >= pagination.pages}
              className="flex items-center gap-1 px-2.5 py-1 text-[10px] tracking-wider text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              NEXT
              <ChevronRight className="size-3" />
            </button>
          </div>
        )}
      </div>

      {/* ═══ NEW FIR DIALOG ═══ */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="bg-[#0a0f1a] border-white/[0.08] max-w-lg">
          <div className="h-1 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-t-lg -mt-6 -mx-6 mb-4" />
          <DialogHeader>
            <DialogTitle className="text-xs font-bold tracking-[0.2em] text-emerald-400 uppercase flex items-center gap-2">
              <FileText className="size-4" />
              File New FIR — Case Registration
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 mt-2">
            {/* Incident Details */}
            <div>
              <p className="text-[9px] tracking-[0.2em] text-slate-500 uppercase font-semibold mb-2 flex items-center gap-1.5">
                <div className="w-4 h-px bg-emerald-500/30" />
                Incident Details
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-[9px] tracking-wider text-slate-500 uppercase mb-1">District *</Label>
                  <Select value={formDistrict} onValueChange={setFormDistrict}>
                    <SelectTrigger className="h-8 bg-black/40 border-white/[0.06] text-xs text-slate-300 rounded">
                      <SelectValue placeholder="Select district" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0a0f1a] border-white/[0.08]">
                      {districts.map(d => (
                        <SelectItem key={d.id} value={d.id} className="text-xs">{d.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-[9px] tracking-wider text-slate-500 uppercase mb-1">Crime Type *</Label>
                  <Select value={formCrimeType} onValueChange={setFormCrimeType}>
                    <SelectTrigger className="h-8 bg-black/40 border-white/[0.06] text-xs text-slate-300 rounded">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent className="bg-[#0a0f1a] border-white/[0.08]">
                      {crimeTypes.map(c => (
                        <SelectItem key={c.ROWID} value={c.ROWID} className="text-xs">{c.crime_type_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Location */}
            <div>
              <p className="text-[9px] tracking-[0.2em] text-slate-500 uppercase font-semibold mb-2 flex items-center gap-1.5">
                <div className="w-4 h-px bg-emerald-500/30" />
                Location & Suspect
              </p>
              <div className="space-y-3">
                <div>
                  <Label className="text-[9px] tracking-wider text-slate-500 uppercase mb-1">Location</Label>
                  <Input
                    value={formLocation}
                    onChange={e => setFormLocation(e.target.value)}
                    placeholder="Incident location..."
                    className="h-8 bg-black/40 border-white/[0.06] text-xs text-slate-300 font-mono placeholder:text-slate-700 rounded"
                  />
                </div>
                <div>
                  <Label className="text-[9px] tracking-wider text-slate-500 uppercase mb-1">Suspect Name</Label>
                  <Input
                    value={formSuspectName}
                    onChange={e => setFormSuspectName(e.target.value)}
                    placeholder="Known suspect..."
                    className="h-8 bg-black/40 border-white/[0.06] text-xs text-slate-300 font-mono placeholder:text-slate-700 rounded"
                  />
                </div>
              </div>
            </div>

            {/* Description */}
            <div>
              <p className="text-[9px] tracking-[0.2em] text-slate-500 uppercase font-semibold mb-2 flex items-center gap-1.5">
                <div className="w-4 h-px bg-emerald-500/30" />
                Description
              </p>
              <Textarea
                value={formDescription}
                onChange={e => setFormDescription(e.target.value)}
                placeholder="Incident description..."
                className="min-h-[60px] bg-black/40 border-white/[0.06] text-xs text-slate-300 font-mono placeholder:text-slate-700 rounded resize-none"
              />
            </div>

            {/* Complaint Mode */}
            <div>
              <Label className="text-[9px] tracking-wider text-slate-500 uppercase mb-1">Complaint Mode</Label>
              <Select value={formComplaintMode} onValueChange={setFormComplaintMode}>
                <SelectTrigger className="h-8 bg-black/40 border-white/[0.06] text-xs text-slate-300 rounded">
                  <SelectValue placeholder="Select mode" />
                </SelectTrigger>
                <SelectContent className="bg-[#0a0f1a] border-white/[0.08]">
                  {COMPLAINT_MODES.map(m => (
                    <SelectItem key={m} value={m} className="text-xs">{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                onClick={() => { setDialogOpen(false); resetForm() }}
                className="text-[10px] text-slate-500 hover:text-slate-300"
              >
                CANCEL
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={submitting || !formDistrict || !formCrimeType}
                className="h-8 px-4 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold tracking-wider rounded shadow-[0_0_12px_rgba(16,185,129,0.2)]"
              >
                {submitting ? <Loader2 className="size-3.5 mr-1.5 animate-spin" /> : <FileText className="size-3.5 mr-1.5" />}
                SUBMIT FIR
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ═══ CASE DETAIL DIALOG ═══ */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="bg-[#0a0f1a] border-white/[0.08] max-w-md">
          {selectedCase && (
            <>
              <div className="h-1 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-t-lg -mt-6 -mx-6 mb-4" />
              <DialogHeader>
                <DialogTitle className="text-xs font-bold tracking-[0.2em] text-emerald-400 uppercase flex items-center gap-2">
                  <Eye className="size-4" />
                  Case File — {selectedCase.fir_number}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-3 mt-2">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { label: 'FIR NUMBER', value: selectedCase.fir_number, icon: FileText },
                    { label: 'CRIME TYPE', value: selectedCase.crime_type_name, icon: ShieldAlert },
                    { label: 'DISTRICT', value: selectedCase.district_name, icon: MapPin },
                    { label: 'DATE', value: formatDate(selectedCase.complaint_datetime), icon: Clock },
                  ].map(item => (
                    <div key={item.label} className="bg-white/[0.02] rounded-lg p-2.5">
                      <p className="text-[8px] tracking-[0.15em] text-slate-600 font-semibold mb-1 flex items-center gap-1">
                        <item.icon className="size-2.5" />
                        {item.label}
                      </p>
                      <p className="text-xs text-slate-300 font-medium">{item.value || '-'}</p>
                    </div>
                  ))}
                </div>

                <div className="flex gap-2">
                  <div className="flex-1">
                    <p className="text-[8px] tracking-[0.15em] text-slate-600 font-semibold mb-1.5">STATUS</p>
                    <span className={`inline-flex items-center text-[10px] px-2 py-1 rounded border font-medium ${statusStyles[selectedCase.case_status] || ''}`}>
                      {selectedCase.case_status === 'Open' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse" />}
                      {selectedCase.case_status || '-'}
                    </span>
                  </div>
                  <div className="flex-1">
                    <p className="text-[8px] tracking-[0.15em] text-slate-600 font-semibold mb-1.5">PRIORITY</p>
                    <span className={`inline-flex items-center text-[10px] px-2 py-1 rounded border font-medium ${priorityStyles[selectedCase.case_priority] || ''}`}>
                      {selectedCase.case_priority === 'Critical' && <AlertTriangle className="size-3 mr-1" />}
                      {selectedCase.case_priority || '-'}
                    </span>
                  </div>
                </div>

                {/* CRACK THIS CASE button */}
                <Button
                  onClick={() => { setDetailOpen(false); setCrackOpen(true) }}
                  className="w-full h-11 bg-red-600/90 hover:bg-red-600 text-white font-bold tracking-[0.15em] text-xs rounded-lg shadow-[0_0_20px_rgba(239,68,68,0.25)] border border-red-500/30 mt-2 transition-all hover:shadow-[0_0_30px_rgba(239,68,68,0.4)]"
                >
                  <Search className="size-4 mr-2" />
                  CRACK THIS CASE
                </Button>
                <p className="text-[9px] text-slate-600 text-center -mt-1">AI-powered investigation engine — analyzes all 500 cases</p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {crackOpen && selectedCase && (
        <CaseCrackerModal
          caseId={selectedCase.ROWID}
          fir={selectedCase.fir_number}
          crimeType={selectedCase.crime_type_name}
          district={selectedCase.district_name}
          onClose={() => setCrackOpen(false)}
        />
      )}

      <VoiceFirModal
        open={voiceFirOpen}
        onClose={() => setVoiceFirOpen(false)}
        onFirCreated={() => { setRefreshKey(k => k + 1); setPage(1) }}
      />
    </div>
  )
}