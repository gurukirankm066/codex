'use client'

import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import {
  Brain, AlertTriangle, Loader2, Activity,
  TrendingUp, TrendingDown, Minus
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

interface RiskSummary { critical: number; high: number; medium: number; low: number }
interface RiskScore { caseId: string; fir: string; score: number; level: string }

interface Anomaly {
  id: string
  type: string
  severity: string
  title: string
  description: string
  district: string
  metric: string
  timestamp: string
}

const levelConfig: Record<string, { border: string; badge: string; label: string }> = {
  Critical: { border: 'border-l-red-500', badge: 'bg-red-500/15 text-red-400 border-red-500/30', label: 'CRITICAL' },
  High: { border: 'border-l-amber-500', badge: 'bg-amber-500/15 text-amber-400 border-amber-500/30', label: 'HIGH' },
  Medium: { border: 'border-l-yellow-500', badge: 'bg-yellow-500/15 text-yellow-400 border-yellow-500/30', label: 'MEDIUM' },
  Low: { border: 'border-l-emerald-500', badge: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30', label: 'LOW' },
}

const severityDot: Record<string, string> = {
  critical: 'bg-red-500',
  warning: 'bg-amber-500',
  info: 'bg-sky-400',
}

const severityBadge: Record<string, string> = {
  critical: 'bg-red-500/15 text-red-400 border-red-500/30',
  warning: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  info: 'bg-sky-500/15 text-sky-400 border-sky-500/30',
}

/* ═══════════════════════════════════════════════════════════════
   COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function AIAnalysisTab() {
  const [summary, setSummary] = useState<RiskSummary | null>(null)
  const [scores, setScores] = useState<RiskScore[]>([])
  const [anomalies, setAnomalies] = useState<Anomaly[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetch('/api/ai/risk-scores').then(r => r.json()),
      fetch('/api/ai/anomalies').then(r => r.json()),
    ])
      .then(([riskData, anomalyData]) => {
        if (!cancelled) {
          setSummary(riskData.summary ?? null)
          setScores(riskData.scores ?? [])
          setAnomalies(anomalyData.anomalies ?? [])
          setLoading(false)
        }
      })
      .catch(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="size-6 text-emerald-400 animate-spin" />
        <p className="text-[12px] text-slate-500 tracking-wider uppercase">Analyzing Patterns...</p>
      </div>
    )
  }

  const summaryItems = summary ? [
    { label: 'Critical', count: summary.critical, color: 'text-red-400', dot: 'bg-red-500' },
    { label: 'High', count: summary.high, color: 'text-amber-400', dot: 'bg-amber-500' },
    { label: 'Medium', count: summary.medium, color: 'text-yellow-400', dot: 'bg-yellow-500' },
    { label: 'Low', count: summary.low, color: 'text-emerald-400', dot: 'bg-emerald-500' },
  ] : []

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Brain className="size-5 text-emerald-400" />
          <h2 className="text-[15px] font-bold text-white tracking-[0.15em] uppercase">Predictive Intelligence</h2>
          <Badge className="h-5 px-2 text-[9px] font-bold tracking-wider bg-emerald-500/15 text-emerald-400 border-emerald-500/30">AI DIVISION</Badge>
        </div>
        <Activity className="size-3.5 text-emerald-400 animate-pulse" />
      </motion.div>

      {/* Summary Strip */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {summaryItems.map(s => (
          <div key={s.label} className="flex items-center gap-2.5 bg-white/[0.02] border border-white/[0.06] rounded-lg px-4 py-3">
            <div className={`size-2 rounded-full ${s.dot}`} />
            <div>
              <p className="text-lg font-bold tabular-nums text-white">{s.count}</p>
              <p className="text-[9px] text-slate-500 uppercase tracking-wider">{s.label}</p>
            </div>
          </div>
        ))}
      </motion.div>

      {/* Risk Scores Grid */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-3">High-Risk Case Scores</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 max-h-[350px] overflow-y-auto custom-scrollbar">
          {scores.map((s, i) => {
            const cfg = levelConfig[s.level] || levelConfig.Low
            return (
              <motion.div
                key={s.caseId}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.02 * Math.min(i, 20) }}
                className={`bg-white/[0.02] border border-white/[0.06] border-l-2 ${cfg.border} rounded-xl p-4`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${cfg.badge}`}>{cfg.label}</span>
                  <span className="text-xl font-black text-white tabular-nums">{s.score}</span>
                </div>
                <p className="text-[10px] text-slate-500">Case ID: <span className="font-mono text-slate-400">{s.caseId.slice(0, 12)}</span></p>
              </motion.div>
            )
          })}
          {scores.length === 0 && (
            <div className="col-span-full text-center py-8 text-slate-600 text-[11px]">No high-risk cases detected</div>
          )}
        </div>
      </motion.div>

      {/* Anomaly Detection */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-white/[0.04] flex items-center gap-2">
          <AlertTriangle className="size-3.5 text-amber-400" />
          <span className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider">Anomaly Detection Log</span>
          <Badge className="ml-auto h-4 px-1.5 text-[9px] font-bold bg-amber-500/15 text-amber-400 border-amber-500/30">{anomalies.length}</Badge>
        </div>
        <div className="max-h-[350px] overflow-y-auto custom-scrollbar divide-y divide-white/[0.03]">
          {anomalies.map(a => (
            <div key={a.id} className="px-4 py-3 hover:bg-white/[0.02] transition-colors">
              <div className="flex items-center gap-2 mb-1">
                <div className={`size-2 rounded-full ${severityDot[a.severity] || severityDot.info}`} />
                <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${severityBadge[a.severity] || severityBadge.info}`}>
                  {a.severity.toUpperCase()}
                </span>
                <span className="text-[11px] font-medium text-slate-300">{a.title}</span>
              </div>
              <p className="text-[10px] text-slate-500 ml-4 mb-0.5">{a.description}</p>
              <div className="flex items-center gap-3 ml-4">
                <span className="text-[9px] text-slate-600">{a.district}</span>
                <span className="text-[9px] text-emerald-400/70 font-mono">{a.metric}</span>
              </div>
            </div>
          ))}
          {anomalies.length === 0 && (
            <div className="text-center py-8 text-slate-600 text-[11px]">No anomalies detected</div>
          )}
        </div>
      </motion.div>
    </div>
  )
}