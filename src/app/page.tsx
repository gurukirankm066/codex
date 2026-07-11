'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Shield, BarChart3, TrendingUp, GitBranch, Target, FileText, Brain, Map, Clock,
  Radio, Lock, Search, AlertTriangle, Zap, Bell, Mic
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
import LoginScreen from '@/components/crimesight/login-screen'
import AlertsPanel from '@/components/crimesight/alerts-panel'
import CommandPalette from '@/components/crimesight/command-palette'
import VoiceFirModal from '@/components/crimesight/voice-fir-modal'
import IntelligenceBriefing from '@/components/crimesight/intelligence-briefing'
import AiReportModal from '@/components/crimesight/ai-report-modal'
import InvestigationTimeline from '@/components/crimesight/investigation-timeline'
import HelpWidget from '@/components/crimesight/help-widget'
import SuspectDossier from '@/components/crimesight/suspect-dossier'
import { toast } from 'sonner'
import { useCrimeSightStore } from '@/lib/store'
import { KSP_CASES, KSP_TOTAL_SUSPECTS, KSP_REPEAT_OFFENDERS, KSP_TOTAL_CASES } from '@/lib/ksp-data'

// KSP-Scale Intelligence Metrics
const KSP_ACTIVE_FIRS = KSP_CASES.filter(c => c.status !== 'Closed').length

const GEOJSON_TO_DB: Record<string, string> = {
  'Bagalkot': 'Bagalkote',
  'Bangalore Rural': 'Bengaluru Rural',
  'Bangalore Urban': 'Bengaluru Urban',
  'Belgaum': 'Belagavi',
  'Bellary': 'Ballari',
  'Bijapur': 'Vijayapura',
  'Chamrajnagar': 'Chamarajanagar',
  'Chikmagalur': 'Chikkamagaluru',
  'Dakshin Kannad': 'Dakshina Kannada',
  'Gulbarga': 'Kalaburagi',
  'Mysore': 'Mysuru',
  'Shimoga': 'Shivamogga',
  'Tumkur': 'Tumakuru',
  'Uttar Kannand': 'Uttara Kannada',
  'Chikkaballapur': 'Chikkaballapur',
  'Ramanagara': 'Ramanagara',
  'Yadgir': 'Yadgir',
  'Vijayanagara': 'Vijayanagara',
}

const tabs = [
  { value: 'map', label: 'Geo Intelligence', icon: Map, shortLabel: 'GEO' },
  { value: 'dashboard', label: 'Command Center', icon: BarChart3, shortLabel: 'CMD' },
  { value: 'trends', label: 'Statistical Cell', icon: TrendingUp, shortLabel: 'STAT' },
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

function LastSyncedIndicator() {
  const [lastSync, setLastSync] = useState(Date.now())

  useEffect(() => {
    const id = setInterval(() => setLastSync(Date.now()), 12000)
    return () => clearInterval(id)
  }, [])

  const secondsAgo = Math.floor((Date.now() - lastSync) / 1000)
  const display = secondsAgo < 5 ? 'Just now' : secondsAgo < 60 ? `${secondsAgo}s ago` : `${Math.floor(secondsAgo / 60)}m ago`

  return (
    <span className="text-slate-500 hidden sm:inline flex items-center gap-1.5">
      <span className="relative flex size-1.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-50" />
        <span className="relative inline-flex rounded-full size-1.5 bg-emerald-500" />
      </span>
      <span className="text-slate-400 text-[10px]">Synced {display}</span>
    </span>
  )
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

function TickerMarquee({ items }: { items: { id: string; fir: string; district: string; crimeType: string; priority: string; status: string; date: string }[] }) {
  if (items.length === 0) return null

  const priorityColor: Record<string, string> = {
    Critical: 'text-red-400',
    High: 'text-amber-400',
    Medium: 'text-yellow-400',
    Low: 'text-slate-400',
  }

  const doubled = [...items, ...items]

  const priorityDot: Record<string, string> = {
    Critical: 'bg-red-500', High: 'bg-amber-500', Medium: 'bg-yellow-500', Low: 'bg-slate-500',
  }

  return (
    <div className="relative overflow-hidden h-7 bg-[#060a12] border-t border-white/[0.05]">
      <div className="absolute left-0 top-0 bottom-0 w-10 z-10 bg-gradient-to-r from-[#060a12] to-transparent pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-10 z-10 bg-gradient-to-l from-[#060a12] to-transparent pointer-events-none" />

      <div className="flex items-center h-full">
        <div className="flex items-center gap-1.5 px-3 shrink-0 border-r border-white/[0.06] h-full bg-white/[0.02]">
          <AlertTriangle className="size-3 text-red-400" />
          <span className="text-[9px] font-bold text-red-400 uppercase tracking-wider">Live</span>
        </div>

        <div className="overflow-hidden flex-1">
          <motion.div
            className="flex items-center gap-6 whitespace-nowrap"
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: items.length * 6, ease: 'linear', repeat: Infinity, repeatType: 'loop' }}
          >
            {doubled.map((item, i) => (
              <span key={`${item.id}-${i}`} className="flex items-center gap-1.5 text-[11px]">
                <span className={`size-1.5 rounded-full shrink-0 ${priorityDot[item.priority] || 'bg-slate-500'}`} />
                <span className="text-slate-200 font-medium">{item.crimeType}</span>
                <span className="text-slate-600">—</span>
                <span className="text-slate-400">{item.district}</span>
                <span className="text-slate-700 mx-1">·</span>
              </span>
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  )
}

export default function Home() {
  const { activeTab, setActiveTab: storeSetActiveTab, setTickerItems, tickerItems, selectedFirId, dossierOpen, dossierSuspectName, dossierSourceFir, closeDossier } = useCrimeSightStore()
  const [authenticated, setAuthenticated] = useState(false)
  const [authUser, setAuthUser] = useState('')
  const [stats, setStats] = useState<Record<string, number>>({})
  const [newAlerts, setNewAlerts] = useState(0)
  const [showAlerts, setShowAlerts] = useState(false)
  const [showCommandPalette, setShowCommandPalette] = useState(false)
  const [showVoiceFir, setShowVoiceFir] = useState(false)
  const [showBriefing, setShowBriefing] = useState(false)
  const [showAiReport, setShowAiReport] = useState(false)
  const [showTimeline, setShowTimeline] = useState(false)
  const prevTabRef = useRef(activeTab)

  // ⌘K / Ctrl+K shortcut for command palette
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setShowCommandPalette(prev => !prev)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  // Fetch dashboard stats
  useEffect(() => {
    fetch('/api/dashboard')
      .then(r => r.json())
      .then(d => setStats(d?.stats ?? {}))
      .catch(() => {})
  }, [])

  // Fetch ticker data
  useEffect(() => {
    fetch('/api/ticker')
      .then(r => r.json())
      .then(d => {
        if (d.incidents?.length) setTickerItems(d.incidents)
      })
      .catch(() => {})
  }, [setTickerItems])

  // Simulated live feed
  useEffect(() => {
    const interval = setInterval(() => {
      setNewAlerts(prev => prev + 1)
    }, 45000)
    return () => clearInterval(interval)
  }, [])

  // Live Intelligence Simulation
  useEffect(() => {
    if (!authenticated) return

    const LIVE_ALERTS = [
      { title: 'Chain Snatching', district: 'Bengaluru Urban', fir: 'FIR-2026-00347', priority: 'High' },
      { title: 'Vehicle Theft', district: 'Mysuru', fir: 'FIR-2026-00348', priority: 'Medium' },
      { title: 'Robbery', district: 'Kalaburagi', fir: 'FIR-2026-00349', priority: 'Critical' },
      { title: 'Burglary', district: 'Davanagere', fir: 'FIR-2026-00350', priority: 'High' },
      { title: 'Assault', district: 'Belagavi', fir: 'FIR-2026-00351', priority: 'Medium' },
      { title: 'Cyber Crime', district: 'Bengaluru Urban', fir: 'FIR-2026-00352', priority: 'High' },
      { title: 'Narcotics Seizure', district: 'Dakshina Kannada', fir: 'FIR-2026-00353', priority: 'Critical' },
      { title: 'Cheating', district: 'Shivamogga', fir: 'FIR-2026-00354', priority: 'Low' },
    ]

    let alertIndex = 0
    const intervalRef: { current: ReturnType<typeof setInterval> | null } = { current: null }

    const showNextAlert = () => {
      const alert = LIVE_ALERTS[alertIndex % LIVE_ALERTS.length]
      const priorityColor = alert.priority === 'Critical' ? 'text-red-400' : alert.priority === 'High' ? 'text-amber-400' : 'text-slate-300'

      toast.custom(() => (
        <div className="flex items-start gap-3 bg-[#111827] border border-white/[0.08] rounded-lg px-4 py-3 shadow-xl shadow-black/40 min-w-[320px]">
          <div className={`size-2 rounded-full mt-1.5 shrink-0 ${alert.priority === 'Critical' ? 'bg-red-500 animate-pulse' : alert.priority === 'High' ? 'bg-amber-500' : 'bg-slate-500'}`} />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">New Intelligence Alert</p>
            <p className={`text-[13px] font-semibold ${priorityColor} mt-0.5`}>{alert.title} — {alert.district}</p>
            <p className="text-[11px] text-slate-400 mt-0.5 font-mono">{alert.fir}</p>
          </div>
          <span className="text-[9px] text-slate-600 shrink-0">now</span>
        </div>
      ), { duration: 4000, position: 'top-right' })

      alertIndex++
      setNewAlerts(prev => prev + 1)
    }

    const initialTimeout = setTimeout(() => {
      showNextAlert()
      intervalRef.current = setInterval(() => {
        showNextAlert()
      }, 35000 + Math.random() * 15000)
    }, 15000)

    return () => {
      clearTimeout(initialTimeout)
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [authenticated])

  // Reset new alert count when user views Command Center
  useEffect(() => {
    if (activeTab === 'dashboard' && prevTabRef.current === 'dashboard') queueMicrotask(() => setNewAlerts(0))
    prevTabRef.current = activeTab
  }, [activeTab])

  const handleTabChange = useCallback((tab: string) => {
    storeSetActiveTab(tab as typeof activeTab)
  }, [storeSetActiveTab])

  const Active = tabComponents[activeTab]

  // Login gate
  if (!authenticated) {
    return <LoginScreen onAuthenticated={(user) => { setAuthenticated(true); setAuthUser(user) }} />
  }

  return (
    <div className="h-screen flex flex-col bg-[#0a0f1a] relative" suppressHydrationWarning>
      <div className="ambient-glow" />
      <motion.div
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="contents"
      >
        {/* Header */}
        <header className="shrink-0 bg-[#060a12]/95 backdrop-blur-sm border-b border-white/[0.06] relative z-10">
          {/* Tier 1: Organization Branding */}
          <div className="flex items-center justify-between px-4 lg:px-6 h-11">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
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
                      className="h-4 px-1.5 text-[9px] font-bold tracking-wider text-emerald-400 border-emerald-500/25 bg-emerald-500/8 flex items-center gap-1"
                    >
                      <span className="relative flex size-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full size-1.5 bg-emerald-500" />
                      </span>
                      LIVE
                    </Badge>
                  </div>
                  <p className="text-[10px] text-slate-500 tracking-wide">
                    State Crime Records Bureau, Bengaluru
                  </p>
                </div>
              </div>
            </div>

            {/* Center: KPIs — Active FIRs is primary */}
            <div className="hidden lg:flex items-center gap-4">
              <button onClick={() => handleTabChange('dashboard')} className="flex items-center gap-2 hover:opacity-80 transition-opacity group">
                <div className="text-right">
                  <p className="text-[9px] text-slate-500 uppercase tracking-wider font-medium">Active FIRs</p>
                  <div className="flex items-baseline gap-1">
                    <p className="text-[15px] font-bold tabular-nums text-amber-400">{KSP_ACTIVE_FIRS.toLocaleString()}</p>
                    <p className="text-[9px] text-slate-600">of {KSP_TOTAL_CASES.toLocaleString()}</p>
                  </div>
                </div>
                <div className="size-2 rounded-full bg-amber-500" />
              </button>
              <div className="w-px h-5 bg-white/[0.06]" />
              {[
                { label: 'Suspects', value: KSP_TOTAL_SUSPECTS.toLocaleString(), color: 'text-cyan-400/80', dot: 'bg-cyan-500', tab: 'network' as const },
                { label: 'Repeat Off.', value: KSP_REPEAT_OFFENDERS.length.toLocaleString(), color: 'text-rose-400/80', dot: 'bg-rose-500', tab: 'most-wanted' as const },
              ].map(s => (
                <button
                  key={s.label}
                  onClick={() => handleTabChange(s.tab)}
                  className="flex items-center gap-1.5 hover:opacity-80 transition-opacity"
                >
                  <div className="text-right">
                    <p className="text-[8px] text-slate-600 uppercase tracking-wider font-medium">{s.label}</p>
                    <p className={`text-[11px] font-semibold tabular-nums ${s.color}`}>{s.value}</p>
                  </div>
                  <div className={`size-1.5 rounded-full ${s.dot}`} />
                </button>
              ))}
            </div>

            {/* Right: Bell + Mic + Search + Classification + Clock */}
            <div className="flex items-center gap-2">
              {/* Alerts Bell */}
              <button
                onClick={() => setShowAlerts(prev => !prev)}
                className="relative flex items-center justify-center h-7 w-7 rounded-md text-slate-500 hover:text-amber-400 hover:bg-white/[0.03] transition-colors"
                aria-label="Toggle alerts panel"
              >
                <Bell className="size-3.5" />
                {newAlerts > 0 && (
                  <div className="absolute -top-0.5 -right-0.5 size-2 bg-red-500 animate-pulse rounded-full" />
                )}
              </button>

              {/* Voice FIR */}
              <button
                onClick={() => setShowVoiceFir(true)}
                className="flex items-center gap-1.5 h-7 px-2 rounded-md text-[10px] text-slate-500 hover:text-emerald-400 hover:bg-white/[0.03] transition-colors"
                aria-label="Open Voice FIR"
              >
                <Mic className="size-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Voice FIR</span>
              </button>

              {/* Intelligence Briefing */}
              <button
                onClick={() => setShowBriefing(true)}
                className="flex items-center gap-1.5 h-7 px-2 rounded-md text-[10px] text-amber-400 hover:text-amber-300 hover:bg-amber-500/5 transition-colors"
                aria-label="Open Intelligence Briefing"
              >
                <Brain className="size-3.5 text-amber-400" />
                <span className="hidden sm:inline">Briefing</span>
              </button>

              {/* Search / Command Palette */}
              {/* Search / Command Palette */}
              <button
                onClick={() => { setShowCommandPalette(prev => !prev) }}
                className="flex items-center gap-1.5 h-7 px-2 rounded-md text-[10px] text-slate-500 hover:text-emerald-400 hover:bg-white/[0.03] transition-colors"
              >
                <Search className="size-3" />
                <span className="hidden sm:inline">Search</span>
                <kbd className="hidden md:inline text-[8px] bg-white/5 border border-white/10 rounded px-1 py-0.5 text-slate-600 ml-1">⌘K</kbd>
              </button>
              <Badge
                variant="outline"
                className="hidden sm:flex h-5 px-2 text-[9px] font-bold tracking-wider text-amber-400 border-amber-500/25 bg-amber-500/5 items-center gap-1"
              >
                <Lock className="size-2.5" />
                RESTRICTED
              </Badge>
              <div className="flex items-center gap-1.5 text-slate-500">
                <Clock className="size-3 text-emerald-500/50" />
                <span className="text-[11px] font-mono tabular-nums text-slate-400"><LiveClock /></span>
                {authUser && (
                  <>
                    <span className="text-slate-700 mx-1">|</span>
                    <span className="text-[9px] text-emerald-500/50 uppercase tracking-wider">{authUser}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Tier 2: Platform + Navigation */}
          <div className="flex items-center justify-between px-4 lg:px-6 border-t border-white/[0.04]">
            <div className="flex items-center gap-3 py-0.5">
              <div className="flex items-center gap-1.5">
                <Zap className="size-3 text-emerald-400" />
                <span className="text-[11px] font-bold text-emerald-400 tracking-wide">
                  CrimeSight
                </span>
                <span className="text-[9px] text-emerald-600/70 font-mono">v2.0.1</span>
              </div>
              <span className="text-[10px] text-slate-700">·</span>
              <span className="text-[10px] text-slate-500"><LiveDate /></span>
            </div>

            <nav className="flex items-center gap-1" aria-label="Main navigation">
              {tabs.map(tab => {
                const active = activeTab === tab.value
                return (
                  <button
                    key={tab.value}
                    onClick={() => handleTabChange(tab.value)}
                    className={`
                      relative flex items-center gap-1.5 px-3.5 h-9 text-[11px] font-medium
                      transition-all duration-200 rounded-lg
                      ${active
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.03]'
                      }
                    `}
                    role="tab"
                    aria-selected={active}
                  >
                    <tab.icon className={`size-3 ${active ? 'text-emerald-400' : ''}`} />
                    <span className="hidden md:inline">{tab.label}</span>
                    <span className="md:hidden text-[9px] font-bold tracking-wider">{tab.shortLabel}</span>
                  </button>
                )
              })}
            </nav>
          </div>
        </header>

        {/* Ticker Marquee */}
        <TickerMarquee items={tickerItems} />

        {/* Main Content */}
        <main className="flex-1 min-h-0 overflow-y-auto custom-scrollbar relative z-[2]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="p-4 lg:p-6 max-w-[1600px] mx-auto w-full"
            >
              <Active />
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Alerts Panel */}
        <AlertsPanel
          open={showAlerts}
          onClose={() => setShowAlerts(false)}
          onNavigate={(tab) => { storeSetActiveTab(tab as any); setShowAlerts(false) }}
          alertCount={3 + newAlerts}
        />

        {/* Command Palette */}
        <CommandPalette
          open={showCommandPalette}
          onClose={() => setShowCommandPalette(false)}
          onNavigate={(tab) => { storeSetActiveTab(tab as any) }}
          onOpenChat={() => { setShowCommandPalette(false) }}
          onClearFilter={() => {}}
          activeTab={activeTab}
        />

        {/* Voice FIR Modal */}
        <VoiceFirModal
          open={showVoiceFir}
          onClose={() => setShowVoiceFir(false)}
        />

        {/* Intelligence Briefing */}
        <IntelligenceBriefing
          open={showBriefing}
          onClose={() => setShowBriefing(false)}
        />

        {/* AI Report Modal — only render when explicitly opened with a valid case */}
        {showAiReport && selectedFirId && (
          <AiReportModal
            caseRowid={selectedFirId}
            onClose={() => setShowAiReport(false)}
          />
        )}

        {/* Investigation Timeline — wrapped in a dialog when opened */}
        {showTimeline && selectedFirId && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setShowTimeline(false)}
          >
            <div
              className="w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-xl border border-white/[0.06] bg-[#0a0f1a] p-5 custom-scrollbar"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-white">Investigation Timeline</h3>
                <button onClick={() => setShowTimeline(false)} className="text-slate-500 hover:text-white text-sm">✕</button>
              </div>
              <InvestigationTimeline events={[]} />
            </div>
          </div>
        )}

        {/* Help Widget */}
        <HelpWidget />

        {/* Suspect Dossier Panel */}
        <SuspectDossier
          open={dossierOpen}
          onClose={closeDossier}
          suspectName={dossierSuspectName}
          sourceCaseFir={dossierSourceFir}
        />

        {/* Footer — single row with AI chat */}
        <footer className="shrink-0 relative z-10 border-t border-white/[0.06] bg-[#060a12]/95 backdrop-blur-sm">
          <div className="flex items-center gap-3 px-4 lg:px-6 py-1.5">
            <div className="flex items-center gap-1.5 shrink-0">
              <Radio className="size-2.5 text-emerald-500/60" />
              <span className="text-[9px] text-emerald-500/70 uppercase tracking-wider">SCRB Online</span>
            </div>
            <LastSyncedIndicator />
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <span className="text-[9px] text-slate-600">·</span>
              <span className="text-[9px] text-cyan-600/60">☁ Catalyst</span>
            </div>
            <div className="w-px h-4 bg-white/[0.06] shrink-0" />
            <div className="flex-1 min-w-0">
              <AIChatBar />
            </div>
          </div>
        </footer>
      </motion.div>
    </div>
  )
}