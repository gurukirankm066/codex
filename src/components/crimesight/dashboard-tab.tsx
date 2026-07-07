'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Shield, Eye, Users, FileText, MapPin, UserCheck,
  AlertTriangle, Loader2, Radio, ArrowUpRight
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

interface Stats {
  totalCases: number
  activeInvestigations: number
  arrests: number
  chargesheets: number
  districts: number
  officers: number
}

interface AlertRow {
  id: string
  fir: string
  district: string
  crimeType: string
  priority: string
  status: string
  date: string
}

interface RecentCase {
  id: string
  fir: string
  district: string
  crimeType: string
  status: string
  priority: string
  date: string
}

interface DashboardData {
  stats: Stats
  alerts: AlertRow[]
  hasRepeatAlerts: boolean
  recentCases: RecentCase[]
}

const statusColors: Record<string, string> = {
  Open: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Under Investigation': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'Charge Sheet Filed': 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  Closed: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
}

const priorityColors: Record<string, string> = {
  Critical: 'bg-red-500/15 text-red-400 border-red-500/30',
  High: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  Medium: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30',
  Low: 'bg-slate-500/15 text-slate-400 border-slate-500/30',
}

/* ═══════════════════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function DashboardTab() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    fetch('/api/dashboard')
      .then(r => r.json())
      .then(d => { if (!cancelled) { setData(d); setLoading(false) } })
      .catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="size-6 text-emerald-400 animate-spin" />
        <p className="text-[12px] text-slate-500 tracking-wider uppercase">Loading Command Center...</p>
      </div>
    )
  }

  if (!data) return null

  const { stats, alerts, recentCases } = data

  const kpis = [
    { label: 'Total FIRs', value: stats.totalCases, icon: Shield, color: 'text-white', accent: 'bg-white/5' },
    { label: 'Active Cases', value: stats.activeInvestigations, icon: Eye, color: 'text-amber-400', accent: 'bg-amber-500/5' },
    { label: 'Arrests', value: stats.arrests, icon: Users, color: 'text-emerald-400', accent: 'bg-emerald-500/5' },
    { label: 'Chargesheets', value: stats.chargesheets, icon: FileText, color: 'text-sky-400', accent: 'bg-sky-500/5' },
    { label: 'Districts', value: stats.districts, icon: MapPin, color: 'text-emerald-400', accent: 'bg-emerald-500/5' },
    { label: 'Officers', value: stats.officers, icon: UserCheck, color: 'text-slate-300', accent: 'bg-slate-500/5' },
  ]

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center gap-3">
          <Radio className="size-5 text-emerald-400" />
          <h2 className="text-[15px] font-bold text-white tracking-[0.15em] uppercase">Command Center</h2>
          <Badge className="h-5 px-2 text-[9px] font-bold tracking-wider bg-emerald-500/15 text-emerald-400 border-emerald-500/30 flex items-center gap-1">
            <span className="relative flex size-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full size-1.5 bg-emerald-500" />
            </span>
            LIVE
          </Badge>
        </div>
        <span className="text-[10px] text-slate-600 tabular-nums">{new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
      </motion.div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        {kpis.map((kpi, i) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, duration: 0.4 }}
            className={`rounded-xl border border-white/[0.06] p-4 ${kpi.accent}`}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">{kpi.label}</span>
              <kpi.icon className={`size-3.5 ${kpi.color} opacity-60`} />
            </div>
            <p className={`text-2xl font-bold tabular-nums ${kpi.color}`}>
              {(kpi.value ?? 0).toLocaleString()}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Recent Cases Table — 3 cols */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="lg:col-span-3 bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-white/[0.04] flex items-center gap-2">
            <ArrowUpRight className="size-3.5 text-emerald-400" />
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">Recent FIR Registrations</span>
          </div>
          <div className="max-h-[400px] overflow-y-auto custom-scrollbar">
            <table className="w-full text-[11px]">
              <thead className="sticky top-0 bg-[#0d1321]">
                <tr className="text-slate-500 uppercase tracking-wider text-[9px]">
                  <th className="text-left px-4 py-2 font-medium">FIR Number</th>
                  <th className="text-left px-3 py-2 font-medium">District</th>
                  <th className="text-left px-3 py-2 font-medium hidden sm:table-cell">Crime Type</th>
                  <th className="text-left px-3 py-2 font-medium">Status</th>
                  <th className="text-right px-4 py-2 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {recentCases.map(c => (
                  <tr key={c.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-2.5 font-mono text-slate-300">{c.fir}</td>
                    <td className="px-3 py-2.5 text-slate-400">{c.district}</td>
                    <td className="px-3 py-2.5 text-slate-400 hidden sm:table-cell">{c.crimeType}</td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-flex text-[9px] px-1.5 py-0.5 rounded border font-medium ${statusColors[c.status] || statusColors.Closed}`}>
                        {c.status}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums text-slate-500">{c.date}</td>
                  </tr>
                ))}
                {recentCases.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-8 text-slate-600">No recent cases</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </motion.div>

        {/* Priority Alerts — 2 cols */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="lg:col-span-2 bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-white/[0.04] flex items-center gap-2">
            <AlertTriangle className="size-3.5 text-red-400" />
            <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">Priority Alerts</span>
            <Badge className="ml-auto h-4 px-1.5 text-[9px] font-bold bg-red-500/15 text-red-400 border-red-500/30">{alerts.length}</Badge>
          </div>
          <div className="max-h-[400px] overflow-y-auto custom-scrollbar p-3 space-y-2">
            {alerts.map(a => (
              <div
                key={a.id}
                className={`rounded-lg border-l-2 p-3 bg-white/[0.01] ${
                  a.priority === 'Critical' ? 'border-l-red-500' : 'border-l-amber-500'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${priorityColors[a.priority] || priorityColors.Low}`}>
                    {a.priority}
                  </span>
                  <span className="text-[10px] text-slate-600">{a.date}</span>
                </div>
                <p className="text-[11px] font-medium text-slate-300 mb-0.5">FIR: {a.fir}</p>
                <p className="text-[10px] text-slate-500">
                  <MapPin className="size-2.5 inline mr-1" />{a.district} · {a.crimeType}
                </p>
              </div>
            ))}
            {alerts.length === 0 && (
              <div className="text-center py-8 text-slate-600 text-[11px]">No priority alerts</div>
            )}
          </div>
        </motion.div>
      </div>
    </div>
  )
}