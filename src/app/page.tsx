'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Shield,
  Map,
  Network,
  Brain,
  BarChart3,
  FileText,
  Radio,
  Wifi,
  Clock,
  Zap,
  AlertTriangle,
} from 'lucide-react'
import CrimeMapTab from '@/components/crimesight/crime-map-tab'
import NetworkTab from '@/components/crimesight/network-tab'
import AIIntelTab from '@/components/crimesight/ai-intel-tab'
import TrendsTab from '@/components/crimesight/trends-tab'
import CasesTab from '@/components/crimesight/cases-tab'
import AIChatBar from '@/components/crimesight/ai-chat-bar'

/* ═══════════════════════════════════════════════════════════════
   TAB CONFIG
   ═══════════════════════════════════════════════════════════════ */

const tabs = [
  { value: 'map', label: 'Crime Map', icon: Map, shortLabel: 'MAP', badge: 0 },
  { value: 'network', label: 'Network Intel', icon: Network, shortLabel: 'NET', badge: 0 },
  { value: 'ai', label: 'AI Analysis', icon: Brain, shortLabel: 'AI', badge: 2 },
  { value: 'trends', label: 'Trend Analytics', icon: BarChart3, shortLabel: 'TRENDS', badge: 0 },
  { value: 'cases', label: 'Case Ops', icon: FileText, shortLabel: 'CASES', badge: 7 },
] as const

const tabComponents: Record<string, React.FC> = {
  map: CrimeMapTab,
  network: NetworkTab,
  ai: AIIntelTab,
  trends: TrendsTab,
  cases: CasesTab,
}

/* ═══════════════════════════════════════════════════════════════
   BOOT SEQUENCE DATA
   ═══════════════════════════════════════════════════════════════ */

const BOOT_MESSAGES = [
  'INITIALIZING NEURAL NETWORKS...',
  'CONNECTING TO INTELLIGENCE DATABASES...',
  'LOADING CRIME ANALYTICS MODULES...',
  'SYNCING 31 DISTRICT UNITS...',
  'SYSTEM ONLINE — WELCOME, COMMANDER',
]

const BOOT_TITLE = 'CRIMESIGHT AI'
const BOOT_SUBTITLE = 'KARNATAKA STATE POLICE — COMMAND CENTER'

/* ═══════════════════════════════════════════════════════════════
   DATA TICKER ITEMS — Fake live FIR data
   ═══════════════════════════════════════════════════════════════ */

const TICKER_ITEMS = [
  'FIR-2024-0891 • Bengaluru Urban • THEFT • 14:32',
  'FIR-2024-0890 • Mysuru • CYBERCRIME • 14:28',
  'FIR-2024-0889 • Belagavi • ASSAULT • 14:15',
  'FIR-2024-0888 • Dharwad • FRAUD • 13:58',
  'FIR-2024-0887 • Mangaluru • ROBBERY • 13:42',
  'FIR-2024-0886 • Kalaburagi • NARCOTICS • 13:30',
  'FIR-2024-0885 • Hubballi • VANDALISM • 13:18',
  'FIR-2024-0884 • Shivamogga • POACHING • 13:05',
  'FIR-2024-0883 • Tumakuru • BURGLARY • 12:52',
  'FIR-2024-0882 • Hassan • EXTORTION • 12:40',
  'FIR-2024-0881 • Udupi • HUMAN TRAFFICKING • 12:33',
  'FIR-2024-0880 • Chitradurga • ARSON • 12:20',
  'FIR-2024-0879 • Raichur • SMUGGLING • 12:08',
  'FIR-2024-0878 • Bidar • KIDNAPPING • 11:55',
]

/* ═══════════════════════════════════════════════════════════════
   ANIMATED NUMBER COUNTER
   ═══════════════════════════════════════════════════════════════ */

function AnimatedCounter({ value, duration = 1.5 }: { value: number; duration?: number }) {
  const [display, setDisplay] = useState(0)
  useEffect(() => {
    let start = 0
    const end = value
    if (end === 0) return
    const stepTime = Math.max(Math.floor((duration * 1000) / end), 16)
    const timer = setInterval(() => {
      start += Math.ceil(end / (duration * 60))
      if (start >= end) {
        setDisplay(end)
        clearInterval(timer)
      } else {
        setDisplay(start)
      }
    }, stepTime)
    return () => clearInterval(timer)
  }, [value, duration])
  return <>{display.toLocaleString()}</>
}

/* ═══════════════════════════════════════════════════════════════
   LIVE CLOCK
   ═══════════════════════════════════════════════════════════════ */

function LiveClock() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const tick = () => {
      const now = new Date()
      setTime(
        now.toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }),
      )
    }
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])
  return <>{time}</>
}

/* ═══════════════════════════════════════════════════════════════
   QUICK STATS BAR — Bigger, more dramatic
   ═══════════════════════════════════════════════════════════════ */

interface QuickStats {
  totalCases: number
  activeInvestigations: number
  arrests: number
  chargesheets: number
}

function QuickStatsBar({ stats }: { stats: QuickStats | null }) {
  const items = [
    {
      label: 'FIRs',
      value: stats?.totalCases ?? 0,
      color: 'text-emerald-400',
      accent: 'rgba(16,185,129,0.12)',
      glow: 'rgba(16,185,129,0.3)',
      icon: Radio,
    },
    {
      label: 'ACTIVE',
      value: stats?.activeInvestigations ?? 0,
      color: 'text-amber-400',
      accent: 'rgba(245,158,11,0.1)',
      glow: 'rgba(245,158,11,0.3)',
      icon: AlertTriangle,
    },
    {
      label: 'ARRESTS',
      value: stats?.arrests ?? 0,
      color: 'text-cyan-400',
      accent: 'rgba(34,211,238,0.1)',
      glow: 'rgba(34,211,238,0.3)',
      icon: Shield,
    },
    {
      label: 'CHARGESHEETS',
      value: stats?.chargesheets ?? 0,
      color: 'text-emerald-300',
      accent: 'rgba(110,231,183,0.1)',
      glow: 'rgba(110,231,183,0.25)',
      icon: FileText,
    },
  ]

  return (
    <div className="flex items-center gap-2">
      {items.map((item, i) => (
        <div
          key={item.label}
          className="relative flex items-center gap-2.5 px-4 py-1.5 rounded-lg transition-all duration-300 hover:scale-105"
          style={{ background: item.accent }}
        >
          {/* Subtle left accent line */}
          <div
            className="absolute left-0 top-1/2 -translate-y-1/2 w-[2px] h-5 rounded-full"
            style={{ background: item.glow, boxShadow: `0 0 6px ${item.glow}` }}
          />
          <item.icon className="size-3.5 opacity-40" style={{ color: item.glow }} />
          <div className="flex flex-col leading-none">
            <span className="text-[8px] font-bold tracking-[0.15em] text-slate-500 mb-0.5">
              {item.label}
            </span>
            <span className={`text-lg font-bold tabular-nums ${item.color} counter-glow`}>
              <AnimatedCounter value={item.value} />
            </span>
          </div>
        </div>
      ))}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   DATA TICKER — Scrolling FIR feed
   ═══════════════════════════════════════════════════════════════ */

function DataTicker() {
  const doubled = [...TICKER_ITEMS, ...TICKER_ITEMS]
  return (
    <div className="relative h-5 overflow-hidden bg-emerald-500/[0.02] border-y border-white/[0.03]">
      <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#030712] to-transparent z-10 pointer-events-none" />
      <div className="absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#030712] to-transparent z-10 pointer-events-none" />
      <div className="data-ticker-track h-full items-center gap-8">
        {doubled.map((item, i) => (
          <span
            key={i}
            className="flex items-center gap-1.5 whitespace-nowrap text-[10px] font-mono tracking-wider px-4"
          >
            <span className="inline-block w-1 h-1 rounded-full bg-emerald-500/40" />
            <span className="text-emerald-400/50">{item}</span>
          </span>
        ))}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   BOOT SCREEN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

function BootScreen({ onComplete }: { onComplete: () => void }) {
  const [phase, setPhase] = useState<'title' | 'subtitle' | 'messages' | 'complete'>('title')
  const [revealedChars, setRevealedChars] = useState(0)
  const [visibleMessages, setVisibleMessages] = useState(0)
  const [progress, setProgress] = useState(0)
  const [fadeOut, setFadeOut] = useState(false)
  const completedRef = useRef(false)

  // Phase 1: Typewriter title reveal
  useEffect(() => {
    if (phase !== 'title') return
    if (revealedChars < BOOT_TITLE.length) {
      const t = setTimeout(() => setRevealedChars((c) => c + 1), 60)
      return () => clearTimeout(t)
    } else {
      const t = setTimeout(() => setPhase('subtitle'), 300)
      return () => clearTimeout(t)
    }
  }, [phase, revealedChars])

  // Phase 2: Subtitle fade in
  useEffect(() => {
    if (phase !== 'subtitle') return
    const t = setTimeout(() => setPhase('messages'), 600)
    return () => clearTimeout(t)
  }, [phase])

  // Phase 3: Messages appear one by one + progress bar
  useEffect(() => {
    if (phase !== 'messages') return

    const progressInterval = setInterval(() => {
      setProgress((p) => {
        const next = p + (100 / 50) // fill over ~50 ticks
        return next >= 100 ? 100 : next
      })
    }, 50)

    const msgInterval = setInterval(() => {
      setVisibleMessages((v) => {
        const next = v + 1
        if (next >= BOOT_MESSAGES.length) {
          clearInterval(msgInterval)
          clearInterval(progressInterval)
          setProgress(100)
          setTimeout(() => setPhase('complete'), 400)
        }
        return next
      })
    }, 400)

    return () => {
      clearInterval(progressInterval)
      clearInterval(msgInterval)
    }
  }, [phase])

  // Phase 4: Complete — fade out
  useEffect(() => {
    if (phase !== 'complete') return
    if (completedRef.current) return
    completedRef.current = true
    const t = setTimeout(() => {
      setFadeOut(true)
      setTimeout(onComplete, 500)
    }, 500)
    return () => clearTimeout(t)
  }, [phase, onComplete])

  return (
    <motion.div
      className={`boot-screen ${fadeOut ? 'opacity-0' : 'opacity-100'}`}
      style={{ transition: 'opacity 0.5s ease' }}
      animate={fadeOut ? { opacity: 0 } : { opacity: 1 }}
    >
      {/* Main title — typewriter */}
      <div className="relative z-10 mb-3">
        <h1
          className="text-3xl sm:text-4xl md:text-5xl font-black tracking-[0.15em] text-emerald-400"
          style={{
            textShadow:
              '0 0 20px rgba(16,185,129,0.4), 0 0 60px rgba(16,185,129,0.15), 0 0 120px rgba(16,185,129,0.05)',
          }}
        >
          {BOOT_TITLE.slice(0, revealedChars)}
          {revealedChars < BOOT_TITLE.length && (
            <span className="inline-block w-[3px] h-[0.85em] bg-emerald-400 ml-1 align-middle animate-pulse" />
          )}
        </h1>
      </div>

      {/* Subtitle */}
      {phase !== 'title' && (
        <motion.p
          initial={{ opacity: 0, y: 8, filter: 'blur(4px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="text-[10px] sm:text-xs font-medium tracking-[0.25em] text-slate-500 mb-10"
        >
          {BOOT_SUBTITLE}
        </motion.p>
      )}

      {/* Progress bar */}
      {phase !== 'title' && (
        <motion.div
          initial={{ opacity: 0, scaleX: 0.8 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.4 }}
          className="boot-progress mb-8"
        >
          <div className="boot-progress-fill" style={{ width: `${progress}%` }} />
          <div className="boot-progress-glow" style={{ left: `calc(${progress}% - 20px)` }} />
        </motion.div>
      )}

      {/* Boot messages */}
      <div className="relative z-10 flex flex-col items-center gap-1.5 min-h-[140px]">
        {BOOT_MESSAGES.slice(0, visibleMessages).map((msg, i) => (
          <motion.span
            key={msg}
            initial={{ opacity: 0, x: -12, filter: 'blur(4px)' }}
            animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className={`boot-text ${i === BOOT_MESSAGES.length - 1 && phase === 'complete' ? 'text-emerald-300' : ''}`}
            style={
              i === BOOT_MESSAGES.length - 1 && phase === 'complete'
                ? { textShadow: '0 0 10px rgba(16,185,129,0.5)' }
                : {}
            }
          >
            <span className="text-emerald-700 mr-2">&gt;</span>
            {msg}
            {i === BOOT_MESSAGES.length - 1 && phase === 'complete' && (
              <span className="ml-1 text-emerald-400">✓</span>
            )}
          </motion.span>
        ))}
        {/* Blinking cursor after messages */}
        {visibleMessages < BOOT_MESSAGES.length && (
          <span className="boot-text h-4">
            <span className="text-emerald-700 mr-2">&gt;</span>
            <span
              className="inline-block w-[7px] h-[14px] bg-emerald-500/60 animate-pulse align-middle"
              style={{ marginTop: '1px' }}
            />
          </span>
        )}
      </div>
    </motion.div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════════════════ */

export default function Home() {
  // Only show boot once per session
  const [booted, setBooted] = useState(false)
  const [showMain, setShowMain] = useState(false)
  const [activeTab, setActiveTab] = useState('map')
  const [quickStats, setQuickStats] = useState<QuickStats | null>(null)

  const handleBootComplete = useCallback(() => {
    try { sessionStorage.setItem('crimesight-booted', '1') } catch {}
    setBooted(true)
    setTimeout(() => setShowMain(true), 100)
  }, [])

  // Fetch dashboard stats
  useEffect(() => {
    if (!showMain) return
    fetch('/api/dashboard')
      .then((r) => r.json())
      .then((d) => setQuickStats(d.stats))
      .catch(() => {})
  }, [showMain])

  const ActiveComponent = tabComponents[activeTab]

  return (
    <>
      {/* ═══ BOOT SCREEN ═══ */}
      <AnimatePresence>
        {!booted && <BootScreen onComplete={handleBootComplete} />}
      </AnimatePresence>

      {/* ═══ MAIN COMMAND CENTER ═══ */}
      {showMain && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
          className="h-screen flex flex-col bg-[#030712] text-white cmd-grid-bg particle-field relative"
        >
          {/* Scanline overlay */}
          <div className="scanlines absolute inset-0 pointer-events-none z-50" />

          {/* Ambient corner glows */}
          <div className="ambient-glow-tl" />
          <div className="ambient-glow-br" />
          <div className="ambient-glow-tr" />

          {/* ═══════ HEADER ═══════ */}
          <header className="shrink-0 relative z-10">
            {/* Top Bar */}
            <div className="flex items-center justify-between px-4 lg:px-6 h-14 border-b border-white/[0.04]">
              {/* Left: Brand */}
              <div className="flex items-center gap-3">
                <div className="brand-glow relative flex items-center justify-center w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/25">
                  <Shield className="size-[18px] text-emerald-400" />
                </div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-base font-black tracking-[0.12em] text-white">
                    CRIME<span className="text-emerald-400">SIGHT</span>
                  </h1>
                  <span className="text-[9px] font-bold tracking-[0.2em] text-emerald-400/80 bg-emerald-500/15 px-2 py-0.5 rounded border border-emerald-500/20">
                    AI
                  </span>
                  <span className="hidden lg:inline text-[10px] text-slate-600 tracking-[0.15em] border-l border-white/[0.06] pl-3 ml-1 font-medium">
                    KARNATAKA STATE POLICE
                  </span>
                </div>
              </div>

              {/* Center: Quick Stats */}
              <div className="hidden md:flex items-center">
                <QuickStatsBar stats={quickStats} />
              </div>

              {/* Right: Status */}
              <div className="flex items-center gap-5">
                <div className="hidden sm:flex items-center gap-1.5">
                  <div className="pulse-ring">
                    <div className="w-2 h-2 rounded-full bg-emerald-400" />
                  </div>
                  <span className="text-[10px] text-emerald-500/70 font-bold tracking-[0.15em]">
                    LIVE
                  </span>
                </div>
                <div className="hidden lg:flex items-center gap-1.5 text-slate-600">
                  <Wifi className="size-3 text-emerald-500/50" />
                  <span className="text-[10px] tracking-[0.15em] font-medium">31 UNITS</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500">
                  <Clock className="size-3.5" />
                  <span className="text-xs font-mono tabular-nums tracking-wider">
                    <LiveClock />
                  </span>
                </div>
              </div>
            </div>

            {/* Data flow line */}
            <div className="data-flow h-px w-full" />

            {/* Tab Navigation */}
            <nav className="px-4 lg:px-6" aria-label="Main navigation">
              <div className="flex items-center gap-0 h-11">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.value
                  return (
                    <button
                      key={tab.value}
                      onClick={() => setActiveTab(tab.value)}
                      className={`
                        relative h-full px-4 lg:px-5 flex items-center gap-2 text-xs font-medium tracking-wide
                        transition-all duration-300 group
                        ${isActive ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'}
                      `}
                      aria-selected={isActive}
                      role="tab"
                    >
                      <tab.icon
                        className={`size-3.5 transition-all duration-300 ${
                          isActive
                            ? 'text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]'
                            : 'text-slate-600 group-hover:text-slate-400'
                        }`}
                      />
                      <span className="hidden sm:inline">{tab.label}</span>
                      <span className="sm:hidden text-[10px] font-semibold tracking-widest">
                        {tab.shortLabel}
                      </span>

                      {/* Notification badge */}
                      {tab.badge > 0 && (
                        <span className="tab-badge">{tab.badge}</span>
                      )}

                      {/* Active tab indicator */}
                      {isActive && (
                        <motion.div
                          layoutId="tab-indicator"
                          className="absolute bottom-0 left-2 right-2 h-[2px] bg-emerald-400 rounded-full"
                          style={{
                            boxShadow:
                              '0 0 8px rgba(16,185,129,0.6), 0 0 24px rgba(16,185,129,0.2), 0 0 48px rgba(16,185,129,0.08)',
                          }}
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                        />
                      )}
                    </button>
                  )
                })}

                {/* Right side indicator */}
                <div className="ml-auto flex items-center gap-2 pr-1">
                  <Zap className="size-3 text-emerald-500/40" />
                  <span className="text-[9px] text-slate-600 tracking-[0.15em] font-bold">
                    AI ENABLED
                  </span>
                </div>
              </div>
            </nav>
          </header>

          {/* ═══ DATA TICKER ═══ */}
          <DataTicker />

          {/* ═══ MAIN CONTENT ═══ */}
          <main className="flex-1 min-h-0 overflow-y-auto relative z-10 radar-sweep custom-scrollbar">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
                className="px-4 lg:px-6 py-3"
              >
                <ActiveComponent />
              </motion.div>
            </AnimatePresence>
          </main>

          {/* ═══ BOTTOM AI BAR ═══ */}
          <div className="shrink-0 relative z-10">
            <div className="data-flow h-px w-full" />
            <div className="grid-glow-line" />
            <AIChatBar />
          </div>
        </motion.div>
      )}
    </>
  )
}