'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Shield, BarChart3, TrendingUp, GitBranch, Target, FileText, Brain, Map, Clock,
  Radio, Lock, Eye, Search, AlertTriangle, Zap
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
import HelpWidget from '@/components/crimesight/help-widget'
import { useCrimeSightStore } from '@/lib/store'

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

// ═══════════════════════════════════════════════════════════════════════════════════════════
// FLOATING PARTICLES
// ═══════════════════════════════════════════════════════════════════════════════════════════

// Deterministic pseudo-random using golden ratio (no Math.random — avoids hydration mismatch)
function seeded(i: number, offset: number): number {
  const x = Math.sin(i * 9301 + offset * 49297 + 233280) * 0.5 + 0.5
  return x - Math.floor(x)
}

function ParticleField() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  if (!mounted) return null

  const particles = Array.from({ length: 25 }, (_, i) => ({
    id: i,
    left: `${seeded(i, 1) * 100}%`,
    size: 1 + seeded(i, 2) * 2,
    duration: 15 + seeded(i, 3) * 25,
    delay: seeded(i, 4) * 20,
    color: ['#10b981', '#22d3ee', '#8b5cf6', '#f59e0b'][Math.floor(seeded(i, 5) * 4)],
    anim: ['particle-float-1', 'particle-float-2', 'particle-float-3'][Math.floor(seeded(i, 6) * 3)],
    opacity: 0.2 + seeded(i, 7) * 0.4,
  }))

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
      {particles.map(p => (
        <div
          key={p.id}
          className="cyber-particle"
          style={{
            left: p.left,
            bottom: '-10px',
            width: `${p.size}px`,
            height: `${p.size}px`,
            backgroundColor: p.color,
            boxShadow: `0 0 ${p.size * 3}px ${p.color}`,
            animation: `${p.anim} ${p.duration}s linear ${p.delay}s infinite`,
            opacity: p.opacity,
          }}
        />
      ))}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════════════════
// TICKER MARQUEE
// ═══════════════════════════════════════════════════════════════════════════════════════════

function TickerMarquee({ items }: { items: { id: string; fir: string; district: string; crimeType: string; priority: string; status: string; date: string }[] }) {
  if (items.length === 0) return null

  const priorityColor: Record<string, string> = {
    Critical: 'text-red-400',
    High: 'text-amber-400',
    Medium: 'text-yellow-400',
    Low: 'text-slate-400',
  }

  const doubled = [...items, ...items]

  return (
    <div className="relative overflow-hidden h-6 bg-[#060a12] ticker-neon-border">
      <div className="absolute left-0 top-0 bottom-0 w-16 z-10 bg-gradient-to-r from-[#060a12] to-transparent pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-16 z-10 bg-gradient-to-l from-[#060a12] to-transparent pointer-events-none" />

      <div className="flex items-center h-full">
        <div className="flex items-center gap-1 px-3 shrink-0 border-r border-white/[0.06] h-full bg-red-500/10">
          <AlertTriangle className="size-3 text-red-400 neon-text-red" />
          <span className="text-[9px] font-bold text-red-400 uppercase tracking-wider neon-text-red">Live Feed</span>
        </div>

        <div className="overflow-hidden flex-1">
          <motion.div
            className="flex items-center gap-8 whitespace-nowrap"
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: items.length * 4, ease: 'linear', repeat: Infinity, repeatType: 'loop' }}
          >
            {doubled.map((item, i) => (
              <span key={`${item.id}-${i}`} className="flex items-center gap-2 text-[10px]">
                <span className="font-mono text-emerald-400/80 neon-text-emerald">{item.fir}</span>
                <span className="text-slate-600">·</span>
                <span className="text-slate-300">{item.crimeType}</span>
                <span className="text-slate-700">in</span>
                <span className="text-slate-400">{item.district}</span>
                <span className={`text-[9px] font-semibold ${priorityColor[item.priority] || 'text-slate-400'} ${
                  item.priority === 'Critical' ? 'neon-text-red' : item.priority === 'High' ? 'neon-text-amber' : ''
                }`}>
                  [{item.priority}]
                </span>
                <span className="text-slate-700">—</span>
              </span>
            ))}
          </motion.div>
        </div>
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════════════════════════════
// BOOT SEQUENCE — Dramatic cyberpunk boot
// ═══════════════════════════════════════════════════════════════════════════════════════════

const BOOT_LINES = [
  'INITIALIZING INTELLIGENCE MODULES...',
  'CONNECTING TO SCRB NETWORK...',
  'LOADING 150 ACTIVE CASES...',
  'THREAT ASSESSMENT: ONLINE',
  'SYSTEM READY',
]

function BootSequence({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'booting' | 'fading' | 'done'>('booting')
  const [currentLine, setCurrentLine] = useState(0)
  const [displayedChars, setDisplayedChars] = useState(0)
  const [progress, setProgress] = useState(0)
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  useEffect(() => {
    if (phase !== 'booting') return

    const line = BOOT_LINES[currentLine]

    if (currentLine >= BOOT_LINES.length) {
      const timer = setTimeout(() => setPhase('fading'), 400)
      return () => clearTimeout(timer)
    }

    if (displayedChars < line.length) {
      const timer = setTimeout(() => {
        setDisplayedChars(prev => prev + 1)
        setProgress(((currentLine + displayedChars / line.length) / BOOT_LINES.length) * 100)
      }, 30)
      return () => clearTimeout(timer)
    } else {
      const timer = setTimeout(() => {
        setCurrentLine(prev => prev + 1)
        setDisplayedChars(0)
      }, 180)
      return () => clearTimeout(timer)
    }
  }, [phase, currentLine, displayedChars])

  useEffect(() => {
    if (phase === 'fading') {
      const timer = setTimeout(() => {
        setPhase('done')
        onComplete()
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [phase, onComplete])

  if (phase === 'done') return null

  return (
    <AnimatePresence>
      {phase !== 'done' && (
        <motion.div
          className="fixed inset-0 z-50 bg-[#0a0f1a] flex items-center justify-center"
          initial={{ opacity: 1 }}
          animate={{ opacity: phase === 'fading' ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Background particles for boot */}
          {mounted ? (
            <div className="absolute inset-0 overflow-hidden">
              {Array.from({ length: 30 }).map((_, i) => (
                <div
                  key={i}
                  className="cyber-particle"
                  style={{
                    left: `${seeded(i, 10) * 100}%`,
                    top: `${seeded(i, 11) * 100}%`,
                    width: `${1 + seeded(i, 12) * 2}px`,
                    height: `${1 + seeded(i, 13) * 2}px`,
                    backgroundColor: '#10b981',
                    boxShadow: '0 0 4px #10b981',
                    opacity: 0.15 + seeded(i, 14) * 0.25,
                    animation: `particle-float-1 ${10 + seeded(i, 15) * 20}s linear ${seeded(i, 16) * 10}s infinite`,
                  }}
                />
              ))}
            </div>
          ) : null}

          <div className="relative flex flex-col items-center gap-6">
            {/* Animated shield icon with glow ring */}
            <div className="relative">
              <div
                className="absolute -inset-4 rounded-full border border-emerald-500/20"
                style={{ animation: 'radar-pulse 2s ease-in-out infinite' }}
              />
              <div
                className="absolute -inset-8 rounded-full border border-emerald-500/10"
                style={{ animation: 'radar-pulse 2s ease-in-out infinite 0.5s' }}
              />
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center bg-emerald-500/10 border border-emerald-500/30"
                style={{ animation: 'boot-glow-pulse 2s ease-in-out infinite' }}
              >
                <Shield className="size-8 text-emerald-400 neon-text-emerald" />
              </div>
            </div>

            {/* Title with glitch effect */}
            <div className="text-center">
              <h1
                className="text-2xl font-black uppercase tracking-[0.3em] text-emerald-400 glitch-text neon-text-emerald"
                data-text="CRIMESIGHT AI"
              >
                CRIMESIGHT AI
              </h1>
              <div className="text-[11px] uppercase tracking-[0.5em] text-slate-500 mt-1 font-medium">
                v2.0 // OPERATIONS CENTER
              </div>
            </div>

            {/* Boot progress bar */}
            <div className="w-64 h-1 rounded-full bg-white/[0.06] overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 via-cyan-400 to-emerald-500"
                style={{ width: `${progress}%`, boxShadow: '0 0 10px rgba(16, 185, 129, 0.5)' }}
                transition={{ duration: 0.15 }}
              />
            </div>

            {/* Terminal lines */}
            <div className="flex flex-col gap-1 font-mono text-[11px]">
              {BOOT_LINES.map((line, idx) => {
                const isTyping = idx === currentLine && phase === 'booting'
                const isDone = idx < currentLine || (idx === currentLine && displayedChars >= line.length && phase === 'booting')
                const isLastLine = idx === BOOT_LINES.length - 1
                const showBlink = isLastLine && isDone && phase === 'booting'

                return (
                  <div key={idx} className="flex items-center gap-0 h-4">
                    <span className="text-emerald-500 mr-1">&gt;</span>
                    <span className="text-slate-400">
                      {isDone
                        ? line
                        : isTyping
                          ? line.slice(0, displayedChars)
                          : ''
                      }
                      {showBlink && (
                        <span
                          className="inline-block w-[7px] h-[14px] bg-emerald-400 ml-0.5 align-middle"
                          style={{ animation: 'cursor-blink 1s step-end infinite' }}
                        />
                      )}
                    </span>
                    {isDone && !showBlink && (
                      <span className="text-emerald-500 ml-2 text-[9px]">OK</span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default function Home() {
  const [booted, setBooted] = useState(false)
  const [clientReady, setClientReady] = useState(false)
  useEffect(() => { setClientReady(true) }, [])
  const { activeTab, setActiveTab: storeSetActiveTab, setTickerItems, tickerItems, selectedDistrict: storeSelectedDistrict, setSelectedDistrict: storeSetSelectedDistrict, navigateToDistrict: storeNavDistrict } = useCrimeSightStore()
  const [stats, setStats] = useState<Record<string, number>>({})
  const [newAlerts, setNewAlerts] = useState(0)
  const [showSearch, setShowSearch] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const searchInputRef = useRef<HTMLInputElement>(null)
  const prevTabRef = useRef(activeTab)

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

  // Reset new alert count when user views Command Center
  useEffect(() => {
    if (activeTab === 'dashboard' && prevTabRef.current === 'dashboard') queueMicrotask(() => setNewAlerts(0))
    prevTabRef.current = activeTab
  }, [activeTab])

  const handleTabChange = useCallback((tab: string) => {
    storeSetActiveTab(tab as typeof activeTab)
  }, [storeSetActiveTab])

  const Active = tabComponents[activeTab]

  if (!clientReady || !booted) {
    if (!clientReady) return <div className="h-screen bg-[#0a0f1a]" />
    return <BootSequence onComplete={() => setBooted(true)} />
  }

  return (
    <div className="h-screen flex flex-col bg-[#0a0f1a] ops-atmosphere relative" suppressHydrationWarning>
    <motion.div
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="contents"
    >
        {/* Particle Field */}
        <ParticleField />

        {/* Visible Ambient Glow Orbs */}
        <div className="ambient-glow w-[500px] h-[500px] bg-emerald-500/[0.07] top-20 left-10" style={{ animation: 'drift-1 20s ease-in-out infinite' }} />
        <div className="ambient-glow w-[400px] h-[400px] bg-cyan-500/[0.05] bottom-40 right-20" style={{ animation: 'drift-2 25s ease-in-out infinite' }} />
        <div className="ambient-glow w-[350px] h-[350px] bg-violet-500/[0.04] top-1/2 left-1/2" style={{ animation: 'drift-3 30s ease-in-out infinite' }} />

        {/* ─── Top Bar: Government Header ─── */}
        <header className="shrink-0 bg-[#060a12]/90 backdrop-blur-sm border-b border-emerald-500/10 relative z-10">
        {/* Tier 1: Organization Branding */}
        <div className="flex items-center justify-between px-4 lg:px-6 h-12">
          <div className="flex items-center gap-3">
            <div
              className="flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30"
              style={{ boxShadow: '0 0 15px rgba(16, 185, 129, 0.15)' }}
            >
              <Shield className="size-4 text-emerald-400 neon-text-emerald" />
            </div>
            <div className="flex items-center gap-2.5">
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-[13px] font-bold text-white tracking-wide uppercase">
                    Karnataka State Police
                  </h1>
                  <Badge
                    variant="outline"
                    className="h-4 px-1.5 text-[9px] font-bold tracking-wider text-emerald-400 border-emerald-500/30 bg-emerald-500/10 flex items-center gap-1"
                    style={{ boxShadow: '0 0 8px rgba(16, 185, 129, 0.2)' }}
                  >
                    <span className="relative flex size-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                      <span className="relative inline-flex rounded-full size-1.5 bg-emerald-500" />
                    </span>
                    LIVE
                  </Badge>
                </div>
                <p className="text-[10px] text-slate-500 tracking-wide">
                  State Crime Records Bureau &mdash; SCRB
                </p>
              </div>
            </div>
          </div>

          {/* Center: Actionable Intelligence KPIs */}
          <div className="hidden lg:flex items-center gap-5">
            {[
              { label: 'Critical Alerts', value: newAlerts > 0 ? `${3 + newAlerts} new` : '3 pending', color: 'text-red-400 neon-text-red', dot: 'bg-red-500' },
              { label: 'Active Cases', value: (stats.activeInvestigations ?? 0).toLocaleString(), color: 'text-amber-400 neon-text-amber', dot: 'bg-amber-500' },
              { label: 'Absconders', value: '12', color: 'text-rose-400', dot: 'bg-rose-500' },
              { label: 'Total FIRs', value: (stats.totalCases ?? 0).toLocaleString(), color: 'text-slate-300', dot: 'bg-slate-500' },
            ].map(s => (
              <button
                key={s.label}
                onClick={() => s.label === 'Active Cases' ? handleTabChange('dashboard') : s.label === 'Absconders' ? handleTabChange('most-wanted') : null}
                className="flex items-center gap-2.5 group cursor-default hover:opacity-80 transition-opacity"
              >
                <div className="text-right">
                  <p className="text-[9px] text-slate-600 uppercase tracking-wider font-medium">{s.label}</p>
                  <p className={`text-[13px] font-bold tabular-nums ${s.color}`}>{s.value}</p>
                </div>
                <div className={`size-1.5 rounded-full ${s.dot} ${s.label === 'Critical Alerts' && newAlerts > 0 ? 'animate-pulse' : ''}`}
                  style={{ boxShadow: `0 0 6px ${s.dot === 'bg-red-500' ? 'rgba(239,68,68,0.5)' : s.dot === 'bg-amber-500' ? 'rgba(245,158,11,0.5)' : 'transparent'}` }}
                />
              </button>
            ))}
          </div>

          {/* Right: Search + Classification + Clock */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setShowSearch(prev => !prev); setTimeout(() => searchInputRef.current?.focus(), 50) }}
              className="flex items-center gap-1.5 h-7 px-2 rounded-md text-[10px] text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/5 transition-colors"
            >
              <Search className="size-3" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline text-[8px] bg-white/5 border border-white/10 rounded px-1 py-0.5 text-slate-600 ml-1">⌘K</kbd>
            </button>
            <Badge
              variant="outline"
              className="hidden sm:flex h-5 px-2 text-[9px] font-bold tracking-wider text-amber-400 border-amber-500/30 bg-amber-500/5 items-center gap-1"
              style={{ boxShadow: '0 0 8px rgba(245, 158, 11, 0.1)' }}
            >
              <Lock className="size-2.5" />
              RESTRICTED
            </Badge>
            <div className="flex items-center gap-1.5 text-slate-500">
              <Clock className="size-3 text-emerald-500/60" />
              <span className="text-[11px] font-mono tabular-nums text-emerald-400/70"><LiveClock /></span>
            </div>
          </div>
        </div>

        {/* Tier 2: Platform + Navigation */}
        <div className="flex items-center justify-between px-4 lg:px-6 border-t border-white/[0.04]">
          <div className="flex items-center gap-3 py-0.5">
            <div className="flex items-center gap-1.5">
              <Zap className="size-3 text-emerald-400 neon-text-emerald" />
              <span
                className="text-[11px] font-bold text-emerald-400 tracking-wide glitch-text"
                data-text="CrimeSight AI"
              >
                CrimeSight AI
              </span>
              <span className="text-[9px] text-emerald-600 font-mono">v2.0</span>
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
                    transition-all duration-300 rounded-lg
                    ${active
                      ? 'neon-tab-active'
                      : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.03]'
                    }
                  `}
                  role="tab"
                  aria-selected={active}
                >
                  <tab.icon className={`size-3 ${active ? 'text-emerald-300' : ''}`} />
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="md:hidden text-[9px] font-bold tracking-wider">{tab.shortLabel}</span>
                </button>
              )
            })}
          </nav>
        </div>
        </header>

        {/* ─── Ticker Marquee ─── */}
        <TickerMarquee items={tickerItems} />

        {/* ─── Main Content ─── */}
        <main className="flex-1 min-h-0 overflow-y-auto custom-scrollbar relative z-[2]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="p-4 lg:p-6 max-w-[1600px] mx-auto w-full"
          >
            <Active />
          </motion.div>
        </AnimatePresence>
        </main>

        {/* ─── Global Help Widget ─── */}
        <HelpWidget />

        {/* ─── System Status Footer ─── */}
        <footer className="shrink-0 relative z-10">
        <div className="flex items-center justify-between px-4 lg:px-6 h-5 bg-[#060a12]/90 backdrop-blur-sm border-t border-emerald-500/10 text-[9px] text-slate-600 uppercase tracking-wider">
          <div className="flex items-center gap-1">
            <Radio className="size-2.5 text-emerald-500" style={{ filter: 'drop-shadow(0 0 3px rgba(16,185,129,0.5))' }} />
            <span className="text-emerald-500/70">System Operational</span>
          </div>
          <div className="hidden sm:flex items-center gap-3">
            <span className="text-emerald-600">CrimeSight AI v2.0</span>
            <span className="text-slate-700">·</span>
            <div className="flex items-center gap-1">
              <Eye className="size-2.5 text-emerald-500/50" />
              <span>Audited &mdash; SCRB</span>
            </div>
          </div>
        </div>

        <div className="border-t border-emerald-500/10 bg-[#080c16]/90 backdrop-blur-sm shrink-0">
          <AIChatBar />
        </div>
        </footer>
    </motion.div>
    </div>
  )
}