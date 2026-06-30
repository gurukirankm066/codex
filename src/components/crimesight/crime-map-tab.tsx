'use client'

import { useEffect, useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  FileText, Search, UserCheck, Gavel, MapPin, Users,
  AlertTriangle, ShieldAlert, CheckCircle2, Loader2,
} from 'lucide-react'
import { motion } from 'framer-motion'

interface DashboardData {
  stats: { totalCases: number; activeInvestigations: number; arrests: number; chargesheets: number; districts: number; officers: number }
  alerts: Array<{ id: string; fir: string; district: string; crimeType: string; priority: string; status: string; date: string }>
}

const statConfig = [
  { key: 'totalCases' as const, label: 'Total FIRs', icon: FileText, border: 'border-emerald-500/30', glow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]', color: 'text-emerald-400' },
  { key: 'activeInvestigations' as const, label: 'Active Cases', icon: Search, border: 'border-cyan-500/30', glow: 'shadow-[0_0_20px_rgba(6,182,212,0.15)]', color: 'text-cyan-400' },
  { key: 'arrests' as const, label: 'Arrests Made', icon: UserCheck, border: 'border-emerald-500/30', glow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]', color: 'text-emerald-400' },
  { key: 'chargesheets' as const, label: 'Chargesheets', icon: Gavel, border: 'border-amber-500/30', glow: 'shadow-[0_0_20px_rgba(245,158,11,0.12)]', color: 'text-amber-400' },
  { key: 'districts' as const, label: 'Districts', icon: MapPin, border: 'border-emerald-500/30', glow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]', color: 'text-emerald-400' },
  { key: 'officers' as const, label: 'Officers', icon: Users, border: 'border-emerald-500/30', glow: 'shadow-[0_0_20px_rgba(16,185,129,0.15)]', color: 'text-emerald-400' },
]

const containerVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.06 } } }
const itemVariants = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } } }

function getSeverity(priority: string, status: string) {
  if (priority === 'Critical') return 'critical'
  if (priority === 'High' && status === 'Under Investigation') return 'critical'
  if (priority === 'High') return 'warning'
  if (status === 'Charge Sheet Filed' || status === 'Closed') return 'resolved'
  return 'warning'
}

const severityStyles = { critical: 'border-l-red-500 bg-red-500/5', warning: 'border-l-amber-500 bg-amber-500/5', resolved: 'border-l-emerald-500 bg-emerald-500/5' }
const severityBadge = { critical: 'bg-red-500/20 text-red-400 border-red-500/30', warning: 'bg-amber-500/20 text-amber-400 border-amber-500/30', resolved: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' }

export default function CrimeMapTab() {
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/dashboard').then(r => r.json()).then(d => { setData(d); setLoading(false) }).catch(() => setLoading(false))
  }, [])

  const stats = data?.stats

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible" className="flex flex-col lg:flex-row gap-4 h-full">
      <div className="flex-1 flex flex-col gap-4 min-w-0">
        {/* Map Placeholder */}
        <motion.div variants={itemVariants} className="flex-1 min-h-[280px]">
          <Card className="h-full bg-slate-900/80 border-slate-700/50 overflow-hidden">
            <CardContent className="p-0 h-full relative">
              <div className="absolute inset-0 bg-gradient-to-br from-slate-900 via-slate-800/50 to-slate-900 flex flex-col items-center justify-center gap-3">
                <div className="relative">
                  <div className="absolute inset-0 bg-emerald-500/10 rounded-full blur-3xl scale-150" />
                  <div className="relative w-20 h-20 rounded-full border-2 border-emerald-500/30 flex items-center justify-center">
                    <MapPin className="size-10 text-emerald-400" />
                  </div>
                </div>
                <div className="text-center relative z-10">
                  <p className="text-slate-300 text-lg font-semibold">Karnataka Crime Map</p>
                  <p className="text-slate-500 text-sm mt-1">Interactive geospatial crime visualization</p>
                </div>
                <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(circle,rgb(148_163_184)_1px,transparent_1px)] bg-[size:24px_24px]" />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Stat Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
          {statConfig.map(stat => (
            <Card key={stat.key} className={`bg-slate-900/80 border ${stat.border} ${stat.glow} hover:scale-[1.02] transition-transform duration-200 py-4`}>
              <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
                <stat.icon className={`size-5 ${stat.color}`} />
                <p className="text-2xl font-bold text-white tracking-tight">
                  {loading ? <Loader2 className="size-6 animate-spin text-slate-500" /> : (stats?.[stat.key]?.toLocaleString() ?? '—')}
                </p>
                <p className="text-xs text-slate-400 leading-tight">{stat.label}</p>
              </CardContent>
            </Card>
          ))}
        </motion.div>
      </div>

      {/* Recent Alerts */}
      <motion.div variants={itemVariants} className="w-full lg:w-80 xl:w-96 shrink-0">
        <Card className="h-full bg-slate-900/80 border-slate-700/50">
          <CardHeader className="pb-3 shrink-0">
            <CardTitle className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <AlertTriangle className="size-4 text-amber-400" />
              Recent Alerts
              {data?.alerts && <Badge variant="outline" className="ml-auto text-[10px] bg-red-500/20 text-red-400 border-red-500/30">{data.alerts.length}</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 min-h-0">
            <div className="h-full overflow-y-auto custom-scrollbar px-4 pb-4 space-y-2 max-h-96">
              {loading ? (
                <div className="flex items-center justify-center py-10"><Loader2 className="size-6 animate-spin text-slate-500" /></div>
              ) : data?.alerts?.map(alert => {
                const severity = getSeverity(alert.priority, alert.status)
                return (
                  <div key={alert.id} className={`border-l-4 ${severityStyles[severity]} rounded-r-lg p-3 transition-colors hover:bg-white/5 cursor-pointer`}>
                    <p className="text-sm text-slate-300 leading-snug">
                      <span className="text-slate-400 text-xs">{alert.crimeType}</span> — {alert.district}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{alert.fir}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${severityBadge[severity]}`}>
                        {alert.priority}
                      </Badge>
                      <span className="text-[11px] text-slate-500">{alert.date}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}