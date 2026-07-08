'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  FileWarning, Lock, Shield, Loader2, MapPin, AlertTriangle, BarChart3
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

interface Last24h {
  totalFIRs: number
  criticalCases: number
  activeInvestigations: number
  arrests: number
  chargesheets: number
}

interface TopDistrict { name: string; cases: number }

interface CriticalAlert {
  id: string
  fir: string
  district: string
  crimeType: string
  date: string
}

interface CrimeBreakdown { type: string; count: number }

/* ═══════════════════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function MorningBriefTab() {
  const [data, setData] = useState<{
    last24h: Last24h
    topDistricts: TopDistrict[]
    criticalAlerts: CriticalAlert[]
    crimeBreakdown: CrimeBreakdown[]
  } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    fetch('/api/briefing')
      .then(r => r.json())
      .then(d => { if (!cancelled) { setData(d); setLoading(false) } })
      .catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="size-6 text-emerald-400 animate-spin" />
        <p className="text-[12px] text-slate-500 tracking-wider uppercase">Preparing Intelligence Brief...</p>
      </div>
    )
  }

  if (!data) return null

  const { last24h, topDistricts, criticalAlerts, crimeBreakdown } = data
  const maxCrime = Math.max(...crimeBreakdown.map(c => c.count), 1)

  const kpis = [
    { label: 'FIRs (24h)', value: last24h.totalFIRs, icon: Shield, color: 'text-white' },
    { label: 'Critical Cases', value: last24h.criticalCases, icon: AlertTriangle, color: 'text-red-400' },
    { label: 'Active Investigations', value: last24h.activeInvestigations, icon: FileWarning, color: 'text-amber-400' },
    { label: 'Arrests (24h)', value: last24h.arrests, icon: Shield, color: 'text-emerald-400' },
    { label: 'Chargesheets (24h)', value: last24h.chargesheets, icon: FileWarning, color: 'text-sky-400' },
  ]

  return (
    <div className="flex flex-col gap-6">
      {/* Classification Banner */}
      <div className="flex items-center justify-between bg-red-500/[0.06] border-y border-red-500/15 px-4 py-2">
        <div className="flex items-center gap-2">
          <Lock className="size-3 text-red-400" />
          <Badge className="h-4 px-1.5 text-[8px] font-bold tracking-wider bg-red-500/20 text-red-400 border-red-500/30">RESTRICTED</Badge>
          <span className="text-[9px] text-red-400/70 tracking-wider">FOR AUTHORIZED PERSONNEL ONLY</span>
        </div>
        <span className="text-[10px] font-mono text-slate-500">
          {new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
        </span>
      </div>

      {/* Main Header */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3">
        <FileWarning className="size-5 text-emerald-400" />
        <h2 className="text-[15px] font-bold text-white tracking-[0.15em] uppercase">Morning Intelligence Brief</h2>
      </motion.div>
      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.05 }} className="text-[11px] text-slate-500 -mt-4">
        SCRB — Karnataka State Police · Daily Executive Summary
      </motion.p>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {kpis.map((kpi, i) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 + i * 0.04 }}
            className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4"
          >
            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">{kpi.label}</span>
            <p className={`text-2xl font-bold tabular-nums mt-1 ${kpi.color}`}>{kpi.value}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* District Hotspots — 2 cols */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
          className="lg:col-span-2 bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-white/[0.04] flex items-center gap-2">
            <MapPin className="size-3.5 text-emerald-400" />
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">District Hotspots</span>
          </div>
          <div className="p-3">
            {topDistricts.map((d, i) => (
              <div key={d.name} className="flex items-center gap-3 py-2 border-b border-white/[0.03] last:border-0">
                <span className="text-[11px] font-bold text-slate-500 w-5">{i + 1}.</span>
                <span className="text-[11px] text-slate-300 flex-1">{d.name}</span>
                <span className="text-[12px] font-bold text-white tabular-nums">{d.cases}</span>
              </div>
            ))}
            {topDistricts.length === 0 && (
              <p className="text-center py-6 text-slate-600 text-[11px]">No district data</p>
            )}
          </div>
        </motion.div>

        {/* Critical Alerts — 3 cols */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-3 bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-white/[0.04] flex items-center gap-2">
            <AlertTriangle className="size-3.5 text-red-400" />
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">Critical Overnight Alerts</span>
            <Badge className="ml-auto h-4 px-1.5 text-[9px] font-bold bg-red-500/15 text-red-400 border-red-500/30">{criticalAlerts.length}</Badge>
          </div>
          <div className="max-h-[300px] overflow-y-auto custom-scrollbar divide-y divide-white/[0.03]">
            {criticalAlerts.map(a => (
              <div key={a.id} className="px-4 py-3 border-l-2 border-l-red-500">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-mono text-slate-400">{a.fir}</span>
                  <Badge className="h-4 px-1.5 text-[8px] font-bold bg-red-500/15 text-red-400 border-red-500/30">CRITICAL</Badge>
                </div>
                <p className="text-[10px] text-slate-500">
                  <MapPin className="size-2.5 inline mr-0.5" />{a.district} · {a.crimeType} · {a.date}
                </p>
              </div>
            ))}
            {criticalAlerts.length === 0 && (
              <p className="text-center py-6 text-slate-600 text-[11px]">No critical cases in the last 7 days</p>
            )}
          </div>
        </motion.div>
      </div>

      {/* Crime Breakdown */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-white/[0.04] flex items-center gap-2">
          <BarChart3 className="size-3.5 text-emerald-400" />
          <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">Offence Classification</span>
        </div>
        <div className="p-4 space-y-2.5">
          {crimeBreakdown.slice(0, 8).map(c => {
            const pct = maxCrime > 0 ? (c.count / maxCrime) * 100 : 0
            return (
              <div key={c.type} className="flex items-center gap-3">
                <span className="text-[10px] text-slate-400 w-32 shrink-0 truncate">{c.type}</span>
                <div className="flex-1 h-2 rounded-full bg-white/[0.04] overflow-hidden">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-400" style={{ width: `${pct}%` }} />
                </div>
                <span className="text-[10px] text-white tabular-nums font-semibold w-10 text-right">{c.count}</span>
              </div>
            )
          })}
          {crimeBreakdown.length === 0 && (
            <p className="text-center py-4 text-slate-600 text-[11px]">No breakdown data</p>
          )}
        </div>
      </motion.div>
    </div>
  )
}