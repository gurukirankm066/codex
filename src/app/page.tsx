'use client'

import { useState, useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Shield, BarChart3, TrendingUp, GitBranch, Target, FileText, Brain, Map, Clock,
  Radio, Lock, Eye
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import CrimeMapTab from '@/components/crimesight/crime-map-tab'
import DashboardTab from '@/components/crimesight/dashboard-tab'
import TrendsTab from '@/components/crimesight/trends-tab'
import NetworkTab from '@/components/crimesight/network-tab'
import MostWantedTab from '@/components/crimesight/most-wanted-tab'
import CasesTab from '@/components/crimesight/cases-tab'
import AIAnalysisTab from '@/components/crimesight/ai-analysis-tab'
import AIChatBar from '@/components/crimesight/ai-chat-bar'

const tabs = [
  { value: 'map', label: 'Geo Intelligence', icon: Map, shortLabel: 'GEO' },
  { value: 'dashboard', label: 'Command Center', icon: BarChart3, shortLabel: 'CMD' },
  { value: 'trends', label: 'Crime Analytics', icon: TrendingUp, shortLabel: 'ANL' },
  { value: 'network', label: 'Link Analysis', icon: GitBranch, shortLabel: 'LNK' },
  { value: 'most-wanted', label: 'Priority Targets', icon: Target, shortLabel: 'TGT' },
  { value: 'cases', label: 'FIR Registry', icon: FileText, shortLabel: 'FIR' },
  { value: 'ai', label: 'Predictive Intel', icon: Brain, shortLabel: 'AI' },
] as const

const tabComponents: Record<string, React.FC> = {
  map: CrimeMapTab,
  dashboard: DashboardTab,
  trends: TrendsTab,
  network: NetworkTab,
  'most-wanted': MostWantedTab,
  cases: CasesTab,
  ai: AIAnalysisTab,
}

function LiveClock() {
  const [t, setT] = useState('')
  useEffect(() => {
    const tick = () => setT(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }))
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return <>{t}</>
}

function LiveDate() {
  const [d, setD] = useState('')
  useEffect(() => {
    const tick = () => setD(new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }))
    tick()
    const id = setInterval(tick, 60000)
    return () => clearInterval(id)
  }, [])
  return <>{d}</>
}

export default function Home() {
  const [activeTab, setActiveTab] = useState('map')
  const [stats, setStats] = useState<Record<string, number>>({})

  useEffect(() => {
    fetch('/api/dashboard')
      .then(r => r.json())
      .then(d => setStats(d?.stats ?? {}))
      .catch(() => {})
  }, [])

  const Active = tabComponents[activeTab]

  return (
    <div className="h-screen flex flex-col bg-[#0a0f1a]">
      {/* ─── Top Bar: Government Header ─── */}
      <header className="shrink-0 bg-[#060a12] border-b border-white/[0.06]">
        {/* Tier 1: Organization Branding */}
        <div className="flex items-center justify-between px-4 lg:px-6 h-12">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-8 h-8 rounded-md bg-emerald-500/10 border border-emerald-500/20">
              <Shield className="size-4 text-emerald-400" />
            </div>
            <div className="flex items-center gap-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-[13px] font-bold text-white tracking-wide uppercase">
                    Karnataka State Police
                  </h1>
                  <Badge
                    variant="outline"
                    className="h-4 px-1.5 text-[9px] font-bold tracking-wider text-emerald-400 border-emerald-500/30 bg-emerald-500/5"
                  >
                    LIVE
                  </Badge>
                </div>
                <p className="text-[10px] text-slate-500 tracking-wide">
                  State Crime Records Bureau &mdash; SCRB
                </p>
              </div>
            </div>
          </div>

          {/* Center: Live KPIs */}
          <div className="hidden lg:flex items-center gap-6">
            {[
              { label: 'Total FIRs', value: stats.totalCases ?? 0, color: 'text-white', delta: '+12.4%', up: true },
              { label: 'Active Cases', value: stats.activeInvestigations ?? 0, color: 'text-amber-400', delta: '-3.1%', up: false },
              { label: 'Arrests Made', value: stats.arrests ?? 0, color: 'text-emerald-400', delta: '+8.7%', up: true },
              { label: 'Chargesheets', value: stats.chargesheets ?? 0, color: 'text-cyan-400', delta: '+5.2%', up: true },
            ].map(s => (
              <div key={s.label} className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-[9px] text-slate-600 uppercase tracking-wider font-medium">{s.label}</p>
                  <p className={`text-base font-bold tabular-nums ${s.color}`}>
                    {(s.value ?? 0).toLocaleString()}
                  </p>
                </div>
                <div className={`text-[10px] font-medium px-1.5 py-0.5 rounded ${
                  s.up
                    ? 'text-emerald-400 bg-emerald-500/10'
                    : 'text-red-400 bg-red-500/10'
                }`}>
                  {s.delta}
                </div>
              </div>
            ))}
          </div>

          {/* Right: Classification + Clock */}
          <div className="flex items-center gap-3">
            <Badge
              variant="outline"
              className="hidden sm:flex h-5 px-2 text-[9px] font-bold tracking-wider text-amber-400 border-amber-500/30 bg-amber-500/5 items-center gap-1"
            >
              <Lock className="size-2.5" />
              RESTRICTED
            </Badge>
            <div className="flex items-center gap-1.5 text-slate-500">
              <Clock className="size-3" />
              <span className="text-[11px] font-mono tabular-nums"><LiveClock /></span>
            </div>
          </div>
        </div>

        {/* Tier 2: Platform + Navigation */}
        <div className="flex items-center justify-between px-4 lg:px-6 border-t border-white/[0.04]">
          <div className="flex items-center gap-3 py-0.5">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[11px] font-semibold text-slate-300 tracking-wide">CrimeSight AI</span>
            </div>
            <span className="text-[10px] text-slate-600">|</span>
            <span className="text-[10px] text-slate-500">KSP Datathon 2026</span>
            <span className="text-[10px] text-slate-600">|</span>
            <span className="text-[10px] text-slate-500"><LiveDate /></span>
          </div>

          <nav className="flex items-center" aria-label="Main navigation">
            {tabs.map(tab => {
              const active = activeTab === tab.value
              return (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={`
                    relative flex items-center gap-1.5 px-3 h-9 text-[11px] font-medium
                    transition-all duration-200
                    ${active
                      ? 'text-emerald-400'
                      : 'text-slate-500 hover:text-slate-300'
                    }
                  `}
                  role="tab"
                  aria-selected={active}
                >
                  <tab.icon className="size-3" />
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="md:hidden text-[9px] font-bold tracking-wider">{tab.shortLabel}</span>
                  {active && (
                    <motion.div
                      layoutId="tab-indicator"
                      className="absolute bottom-0 left-1 right-1 h-0.5 bg-emerald-400 rounded-full"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      {/* ─── Main Content ─── */}
      <main className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className={activeTab === 'map' ? 'h-full' : 'p-4 lg:p-6 max-w-[1400px] mx-auto w-full'}
          >
            <Active />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ─── System Status Footer ─── */}
      <footer className="shrink-0">
        <div className="flex items-center justify-between px-4 lg:px-6 h-6 bg-[#060a12] border-t border-white/[0.04] text-[9px] text-slate-600 uppercase tracking-wider">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <Radio className="size-2.5 text-emerald-500" />
              <span>System Operational</span>
            </div>
            <span className="text-slate-700">|</span>
            <span>31 Districts Connected</span>
            <span className="text-slate-700">|</span>
            <span>107 Police Stations Online</span>
          </div>
          <div className="flex items-center gap-3">
            <span>CrimeSight AI v2.0</span>
            <span className="text-slate-700">|</span>
            <div className="flex items-center gap-1">
              <Eye className="size-2.5" />
              <span>Audited &mdash; SCRB</span>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.06] bg-[#080c16]">
          <AIChatBar />
        </div>
      </footer>
    </div>
  )
}