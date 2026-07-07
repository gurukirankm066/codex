'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { Target, Shield, UserX, Loader2, Search } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface Criminal {
  name: string
  caseCount: number
  openCases: number
  threatScore: number
  status: 'At Large' | 'In Custody'
  topCharges: string[]
  district: string
}

const rankGradients = [
  'from-amber-400 to-yellow-600',
  'from-slate-300 to-slate-500',
  'from-amber-600 to-amber-800',
]

export default function MostWantedTab() {
  const [criminals, setCriminals] = useState<Criminal[]>([])
  const [maxScore, setMaxScore] = useState(1)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    fetch('/api/most-wanted')
      .then(r => r.json())
      .then(d => { if (!cancelled) { setCriminals(d.criminals ?? []); setMaxScore(d.maxScore ?? 1); setLoading(false) } })
      .catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="size-6 text-emerald-400 animate-spin" />
        <p className="text-[12px] text-slate-500 tracking-wider uppercase">Loading Threat Index...</p>
      </div>
    )
  }

  const top3 = criminals.slice(0, 3)
  const rest = criminals.slice(3)

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Target className="size-5 text-red-400" />
          <h2 className="text-[15px] font-bold text-white tracking-[0.15em] uppercase">Priority Targets</h2>
          <Badge className="h-5 px-2 text-[9px] font-bold tracking-wider bg-red-500/15 text-red-400 border-red-500/30">CLASSIFIED</Badge>
        </div>
        <p className="text-[10px] text-slate-500">{criminals.length} subjects tracked</p>
      </motion.div>

      {/* Top 3 Cards */}
      {top3.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {top3.map((c, i) => (
            <motion.div
              key={c.name}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="relative bg-white/[0.02] border border-white/[0.06] rounded-xl p-5 hover:scale-[1.02] transition-transform"
            >
              {/* Rank badge */}
              <div className={`absolute -top-3 -left-2 w-8 h-8 rounded-lg bg-gradient-to-br ${rankGradients[i]} flex items-center justify-center text-[12px] font-black text-white shadow-lg`}>
                {i + 1}
              </div>
              <div className="mt-2">
                <p className="text-[14px] font-bold text-white mb-1">{c.name}</p>
                <p className="text-3xl font-black text-red-400 tabular-nums">{c.threatScore}</p>
                <p className="text-[9px] text-slate-500 uppercase tracking-wider mt-1">Threat Score</p>
                <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">{c.caseCount} cases</span>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${c.status === 'At Large' ? 'bg-red-500/15 text-red-400 border-red-500/30' : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'}`}>
                    {c.status === 'At Large' && <UserX className="size-2.5 inline mr-0.5" />}
                    {c.status === 'In Custody' && <Shield className="size-2.5 inline mr-0.5" />}
                    {c.status}
                  </span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Full Ranking Table */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden"
      >
        <div className="px-4 py-3 border-b border-white/[0.04] flex items-center gap-2">
          <Search className="size-3.5 text-slate-500" />
          <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">Full Ranking</span>
        </div>
        <div className="max-h-[500px] overflow-y-auto custom-scrollbar">
          <table className="w-full text-[11px]">
            <thead className="sticky top-0 bg-[#0d1321]">
              <tr className="text-slate-500 uppercase tracking-wider text-[9px]">
                <th className="text-left px-4 py-2 font-medium w-12">#</th>
                <th className="text-left px-3 py-2 font-medium">Subject</th>
                <th className="text-left px-3 py-2 font-medium hidden sm:table-cell">District</th>
                <th className="text-left px-3 py-2 font-medium">Threat</th>
                <th className="text-left px-3 py-2 font-medium hidden md:table-cell">Top Charges</th>
                <th className="text-right px-4 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.03]">
              {criminals.map((c, i) => {
                const pct = maxScore > 0 ? (c.threatScore / maxScore) * 100 : 0
                const barColor = pct > 70 ? 'bg-red-500' : pct > 40 ? 'bg-amber-500' : 'bg-emerald-500'
                return (
                  <tr key={c.name + i} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-2.5">
                      {i < 3 ? (
                        <span className={`inline-flex w-5 h-5 items-center justify-center rounded text-[10px] font-black text-white bg-gradient-to-br ${rankGradients[i]}`}>{i + 1}</span>
                      ) : (
                        <span className="text-slate-500 tabular-nums">{i + 1}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-300">{c.name}</td>
                    <td className="px-3 py-2.5 text-slate-500 hidden sm:table-cell">{c.district}</td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="tabular-nums text-slate-300 font-semibold w-6">{c.threatScore}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 hidden md:table-cell">
                      <div className="flex gap-1 flex-wrap">
                        {c.topCharges.slice(0, 2).map(ch => (
                          <Badge key={ch} variant="secondary" className="text-[9px] h-4 px-1.5">{ch}</Badge>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${c.status === 'At Large' ? 'bg-red-500/15 text-red-400 border-red-500/30' : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'}`}>
                        {c.status}
                      </span>
                    </td>
                  </tr>
                )
              })}
              {criminals.length === 0 && (
                <tr><td colSpan={6} className="text-center py-8 text-slate-600">No subjects tracked</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  )
}