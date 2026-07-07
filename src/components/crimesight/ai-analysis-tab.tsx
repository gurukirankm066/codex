'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import {
  Brain, AlertTriangle, Shield, TrendingUp, MapPin, Zap, BarChart3, Activity
} from 'lucide-react'
import { DEMO_CASES, getDemoDistrictName, getDemoCrimeTypeName } from '@/lib/demo-data'

const DEMO_ANOMALIES = [
  { id: 1, severity: 'Critical', type: 'Spike', district: 'd-bengaluru-urban', metric: 'Theft cases', description: '42% increase in theft cases in Bengaluru Urban over the past 7 days, exceeding 3σ threshold', timestamp: '2 hours ago' },
  { id: 2, severity: 'Critical', type: 'Pattern', district: 'd-mysuru', metric: 'Vehicle Theft', description: 'Recurring vehicle theft pattern detected near Mysore Palace Area — 5 incidents in 14 days, all between 10PM–2AM', timestamp: '4 hours ago' },
  { id: 3, severity: 'Warning', type: 'Spike', district: 'd-belagavi', metric: 'Cyber Crime', description: 'Cyber crime complaints up 28% in Belagavi district, correlated with new online fraud scheme targeting elderly', timestamp: '6 hours ago' },
  { id: 4, severity: 'Warning', type: 'Outlier', district: 'd-dakshina-kannada', metric: 'Narcotics', description: 'Unusual spike in narcotics cases — 3 seizures in 48 hours, suggesting new supply route activation', timestamp: '8 hours ago' },
  { id: 5, severity: 'Info', type: 'Pattern', district: 'd-tumakuru', metric: 'Chain Snatching', description: 'Chain snatching incidents cluster near bus stands during evening hours — possible organized group operating', timestamp: '10 hours ago' },
  { id: 6, severity: 'Warning', type: 'Spike', district: 'd-shivamogga', metric: 'Assault', description: 'Assault cases increased 35% in Shivamogga over past 10 days, linked to festival season tensions', timestamp: '12 hours ago' },
  { id: 7, severity: 'Info', type: 'Pattern', district: 'd-bengaluru-rural', metric: 'Burglary', description: 'Burglary pattern detected — daytime residential break-ins in 3 neighboring villages within 5km radius', timestamp: '14 hours ago' },
  { id: 8, severity: 'Critical', type: 'Outlier', district: 'd-kalaburagi', metric: 'Robbery', description: 'Armed robbery at 3 different locations on NH-65 within 72 hours — possible highway robbery gang', timestamp: '16 hours ago' },
  { id: 9, severity: 'Info', type: 'Pattern', district: 'd-hassan', metric: 'Cheating', description: 'Land fraud complaint pattern — 4 cases filed against same property developer in Hassan district', timestamp: '18 hours ago' },
  { id: 10, severity: 'Warning', type: 'Spike', district: 'd-dharwad', metric: 'Road Accident', description: 'Road accidents up 22% on Dharwad–Belagavi highway stretch, correlated with increased truck traffic', timestamp: '20 hours ago' },
]

const SEVERITY_STYLES: Record<string, { border: string; badge: string; icon: string }> = {
  Critical: { border: 'border-l-red-500', badge: 'text-red-400 bg-red-500/10 border-red-500/20', icon: 'text-red-400' },
  Warning: { border: 'border-l-amber-500', badge: 'text-amber-400 bg-amber-500/10 border-amber-500/20', icon: 'text-amber-400' },
  Info: { border: 'border-l-cyan-500', badge: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20', icon: 'text-cyan-400' },
}

const PREDICTIONS = [
  { icon: TrendingUp, title: 'Next Week Forecast', value: '156 ± 18 cases', detail: 'Expected 8% decrease from current week based on seasonal trend analysis', color: 'text-emerald-400' },
  { icon: MapPin, title: 'Emerging Hotspot', value: 'Bellary District', detail: 'Predictive model indicates 23% probability of increased criminal activity in mining belt areas', color: 'text-amber-400' },
  { icon: Zap, title: 'Pattern Alert', value: 'Weekend Vehicle Theft', detail: 'Vehicle theft shows 3.2x increase on Saturday nights 10PM–2AM across 6 districts', color: 'text-red-400' },
  { icon: Activity, title: 'Resource Recommendation', value: 'Deploy 12 units', detail: 'Recommend additional night patrol units in Bengaluru Urban South and Mysuru Rural sectors', color: 'text-cyan-400' },
]

export default function AIAnalysisTab() {
  const [scanning, setScanning] = useState(false)
  const [scanProgress, setScanProgress] = useState(0)
  const [anomaliesVisible, setAnomaliesVisible] = useState(false)

  const riskDistribution = useMemo(() => {
    let high = 0, medium = 0, low = 0
    DEMO_CASES.forEach(c => {
      const s = c.ai_risk_score || 0
      if (s >= 70) high++
      else if (s >= 40) medium++
      else low++
    })
    return { high, medium, low, total: DEMO_CASES.length }
  }, [])

  const topRiskCases = useMemo(() =>
    [...DEMO_CASES].sort((a, b) => (b.ai_risk_score || 0) - (a.ai_risk_score || 0)).slice(0, 5),
  [])

  const handleScan = () => {
    setScanning(true)
    setScanProgress(0)
    setAnomaliesVisible(false)
    const interval = setInterval(() => {
      setScanProgress(p => {
        if (p >= 100) {
          clearInterval(interval)
          setScanning(false)
          setAnomaliesVisible(true)
          return 100
        }
        return p + 2
      })
    }, 40)
  }

  return (
    <div>
      {/* Section 1: Anomaly Detection */}
      <div className="section-header flex items-center justify-between">
        <span>Anomaly Detection</span>
      </div>

      <div className="flex items-center gap-4 mb-6">
        <Button
          onClick={handleScan}
          disabled={scanning}
          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 font-medium"
        >
          <Brain className="size-4" />
          {scanning ? 'Scanning...' : 'Run Analysis'}
        </Button>
        {scanning && (
          <div className="flex-1 max-w-md">
            <Progress value={scanProgress} className="h-1.5" />
            <p className="text-[10px] text-slate-500 mt-1">Analyzing {DEMO_CASES.length} cases across 31 districts...</p>
          </div>
        )}
        {anomaliesVisible && (
          <Badge variant="outline" className="text-emerald-400 border-emerald-500/20 bg-emerald-500/5 text-[10px]">
            {DEMO_ANOMALIES.length} anomalies detected
          </Badge>
        )}
      </div>

      <AnimatePresence>
        {anomaliesVisible && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-8"
          >
            {DEMO_ANOMALIES.map((a, i) => {
              const style = SEVERITY_STYLES[a.severity]
              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  className={`glass-card p-4 border-l-2 ${style.border}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className={`size-3.5 ${style.icon}`} />
                      <Badge variant="outline" className={`text-[9px] px-1.5 ${style.badge}`}>{a.severity}</Badge>
                      <Badge variant="outline" className="text-[9px] px-1.5 text-slate-400 border-slate-500/20 bg-slate-500/5">{a.type}</Badge>
                    </div>
                    <span className="text-[9px] text-slate-600">{a.timestamp}</span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed mb-2">{a.description}</p>
                  <div className="flex items-center gap-3 text-[10px] text-slate-500">
                    <span className="flex items-center gap-1"><MapPin className="size-2.5" />{getDemoDistrictName(a.district)}</span>
                    <span>•</span>
                    <span>{a.metric}</span>
                  </div>
                </motion.div>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Section 2: Risk Assessment */}
      <div className="section-header flex items-center justify-between mt-8">
        <span>Risk Assessment</span>
        <span className="text-[10px] text-slate-500 normal-case tracking-normal font-normal">{DEMO_CASES.length} cases analyzed</span>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-4">
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold text-red-400 tabular-nums">{riskDistribution.high}</p>
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mt-1">High Risk (70+)</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold text-amber-400 tabular-nums">{riskDistribution.medium}</p>
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mt-1">Medium Risk (40-69)</p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-2xl font-bold text-emerald-400 tabular-nums">{riskDistribution.low}</p>
          <p className="text-[10px] text-slate-500 uppercase tracking-wider mt-1">Low Risk (&lt;40)</p>
        </div>
      </div>

      <div className="glass-card p-1 mb-4 flex h-3 rounded-full overflow-hidden">
        <div className="bg-red-500 transition-all" style={{ width: `${(riskDistribution.high / riskDistribution.total) * 100}%` }} />
        <div className="bg-amber-500 transition-all" style={{ width: `${(riskDistribution.medium / riskDistribution.total) * 100}%` }} />
        <div className="bg-emerald-500 transition-all" style={{ width: `${(riskDistribution.low / riskDistribution.total) * 100}%` }} />
      </div>

      <div className="space-y-2 mb-8">
        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-medium mb-3">Top 5 Highest Risk Cases</p>
        {topRiskCases.map((c, i) => (
          <motion.div
            key={c.ROWID}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card p-3 flex items-center gap-4"
          >
            <span className="text-[10px] text-slate-600 font-mono w-4">#{i + 1}</span>
            <span className="font-mono text-xs text-emerald-400 w-36 shrink-0">{c.fir_number}</span>
            <span className="text-xs text-slate-300 flex-1">{getDemoCrimeTypeName(c.crime_type_rowid)}</span>
            <span className="text-xs text-slate-500 hidden md:block">{getDemoDistrictName(c.district_rowid)}</span>
            <div className="flex items-center gap-2 w-32 shrink-0">
              <div className="threat-bar flex-1">
                <div
                  className="threat-bar-fill"
                  style={{
                    width: `${c.ai_risk_score || 0}%`,
                    background: (c.ai_risk_score || 0) >= 70 ? '#ef4444' : (c.ai_risk_score || 0) >= 40 ? '#f59e0b' : '#10b981'
                  }}
                />
              </div>
              <span className="text-[10px] font-mono text-slate-400 w-6 text-right">{c.ai_risk_score}</span>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Section 3: Predictive Insights */}
      <div className="section-header flex items-center justify-between mt-8">
        <span>Predictive Insights</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {PREDICTIONS.map((p, i) => (
          <motion.div
            key={p.title}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass-card p-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                <p.icon className={`size-4 ${p.color}`} />
              </div>
              <div>
                <p className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">{p.title}</p>
                <p className={`text-sm font-bold mt-0.5 ${p.color}`}>{p.value}</p>
                <p className="text-[11px] text-slate-400 leading-relaxed mt-1">{p.detail}</p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}