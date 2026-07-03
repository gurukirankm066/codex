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
  Clock,
  AlertTriangle,
  Radio,
  Users,
  Snowflake,
  Monitor,
  Download,
  Presentation,
} from 'lucide-react'
import CommandCenterMode from '@/components/crimesight/command-center-mode'
import CrimeMapTab from '@/components/crimesight/crime-map-tab'
import NetworkTab from '@/components/crimesight/network-tab'
import AIIntelTab from '@/components/crimesight/ai-intel-tab'
import TrendsTab from '@/components/crimesight/trends-tab'
import CasesTab from '@/components/crimesight/cases-tab'
import OfficerIntelTab from '@/components/crimesight/officer-intel-tab'
import PredictivePatrolTab from '@/components/crimesight/predictive-patrol-tab'
import ColdCaseTab from '@/components/crimesight/cold-case-tab'
import AIChatBar from '@/components/crimesight/ai-chat-bar'
import PrototypeDeck from '@/components/crimesight/prototype-deck'

const tabs = [
  { value: 'map', label: 'Crime Map', icon: Map },
  { value: 'network', label: 'Network', icon: Network },
  { value: 'ai', label: 'AI Analysis', icon: Brain },
  { value: 'trends', label: 'Trends', icon: BarChart3 },
  { value: 'cases', label: 'Cases', icon: FileText },
  { value: 'patrol', label: 'Patrol', icon: Radio },
  { value: 'officers', label: 'Officers', icon: Users },
  { value: 'coldcases', label: 'Cold Cases', icon: Snowflake },
] as const

const tabComponents: Record<string, React.FC> = {
  map: CrimeMapTab,
  network: NetworkTab,
  ai: AIIntelTab,
  trends: TrendsTab,
  cases: CasesTab,
  patrol: PredictivePatrolTab,
  officers: OfficerIntelTab,
  coldcases: ColdCaseTab,
}

/* ── Counter Animation ── */
function Counter({ value }: { value: number }) {
  const [d, setD] = useState(0)
  useEffect(() => {
    if (value === 0) return
    let n = 0
    const step = Math.max(Math.ceil(value / 40), 1)
    const id = setInterval(() => {
      n += step
      if (n >= value) { setD(value); clearInterval(id) }
      else setD(n)
    }, 25)
    return () => clearInterval(id)
  }, [value])
  return <>{d.toLocaleString()}</>
}

/* ── Live Clock ── */
function LiveClock() {
  const [t, setT] = useState('')
  useEffect(() => {
    const tick = () => setT(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }))
    tick(); const id = setInterval(tick, 1000); return () => clearInterval(id)
  }, [])
  return <>{t}</>
}

/* ── Boot Screen ── */
function BootScreen({ onDone }: { onDone: () => void }) {
  const [pct, setPct] = useState(0)
  const [done, setDone] = useState(false)
  const ref = useRef(false)

  // Skip boot animation if already booted
  useEffect(() => {
    try {
      if (sessionStorage.getItem('crimesight-booted')) {
        onDone()
        return
      }
    } catch {}
    const id = setInterval(() => setPct(p => { const n = p + 4; return n >= 100 ? 100 : n }), 50)
    const t = setTimeout(() => { clearInterval(id); setPct(100); setDone(true) }, 1300)
    return () => { clearInterval(id); clearTimeout(t) }
  }, [onDone])

  useEffect(() => {
    if (done && !ref.current) { ref.current = true; setTimeout(onDone, 400) }
  }, [done, onDone])

  return (
    <div className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#030712] transition-opacity duration-300 ${done ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
      <Shield className="size-10 text-emerald-500 mb-6" />
      <h1 className="text-2xl font-bold tracking-widest text-white mb-2">CRIMESIGHT <span className="text-emerald-500">AI</span></h1>
      <p className="text-xs text-slate-500 tracking-wider mb-8">Karnataka State Police</p>
      <div className="w-48 h-1 bg-white/5 rounded-full overflow-hidden">
        <div className="h-full bg-emerald-500 rounded-full transition-all duration-100" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-[10px] text-slate-600 mt-3 tracking-wider font-mono">LOADING SYSTEMS… {pct}%</p>
    </div>
  )
}

/* ── Main Page ── */
export default function Home() {
  const [booted, setBooted] = useState(false)
  const [showDeck, setShowDeck] = useState(false)
  const [activeTab, setActiveTab] = useState('map')
  const [commandCenter, setCommandCenter] = useState(false)
  const [stats, setStats] = useState<{ totalCases: number; activeInvestigations: number; arrests: number; chargesheets: number } | null>(null)

  const handleBoot = useCallback(() => {
    try { sessionStorage.setItem('crimesight-booted', '1') } catch {}
    setBooted(true)
  }, [])

  useEffect(() => {
    if (!booted) return
    fetch('/api/dashboard').then(r => r.json()).then(d => setStats(d?.stats ?? null)).catch(() => {})
  }, [booted])

  /* ── Keyboard: F key toggles command center ── */
  useEffect(() => {
    if (!booted) return
    const handleKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return
      if (e.key === 'f' || e.key === 'F') {
        e.preventDefault()
        setCommandCenter(prev => !prev)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [booted])

  const Active = tabComponents[activeTab]

  return (
    <div className="h-screen flex flex-col bg-[#030712] text-slate-200">
      {/* Boot */}
      <AnimatePresence>{!booted && <BootScreen onDone={handleBoot} />}</AnimatePresence>

      {/* Prototype Deck */}
      {showDeck && <PrototypeDeck onClose={() => setShowDeck(false)} />}

      {/* Command Center Mode */}
      {booted && commandCenter && (
        <CommandCenterMode onExit={() => setCommandCenter(false)} />
      )}

      {/* Header (hidden in command center) */}
      {booted && !commandCenter && (
        <motion.header
          initial={false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="shrink-0 border-b border-white/[0.06]"
        >
          {/* Top bar */}
          <div className="flex items-center justify-between h-13 px-4 lg:px-6">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <Shield className="size-4 text-emerald-500" />
              </div>
              <div>
                <h1 className="text-sm font-bold tracking-wider text-white leading-none">
                  CRIME<span className="text-emerald-500">SIGHT</span>
                </h1>
                <p className="text-[9px] text-slate-600 tracking-wider mt-0.5">KSP Datathon 2026</p>
              </div>
            </div>

            {/* Stats */}
            <div className="hidden md:flex items-center gap-6">
              {[
                { label: 'Total FIRs', value: stats?.totalCases ?? 0, color: 'text-white' },
                { label: 'Active', value: stats?.activeInvestigations ?? 0, color: 'text-amber-400' },
                { label: 'Arrests', value: stats?.arrests ?? 0, color: 'text-emerald-400' },
                { label: 'Chargesheets', value: stats?.chargesheets ?? 0, color: 'text-cyan-400' },
              ].map(s => (
                <div key={s.label} className="text-right">
                  <p className="text-[9px] text-slate-500 uppercase tracking-wider">{s.label}</p>
                  <p className={`text-lg font-bold tabular-nums leading-tight ${s.color}`}>
                    <Counter value={s.value} />
                  </p>
                </div>
              ))}
            </div>

            {/* Right */}
            <div className="flex items-center gap-4 text-slate-500">
              <a
                href="/CrimeSight_AI_PRD_Final.pdf"
                download
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-white/[0.08] hover:border-cyan-500/30 hover:bg-cyan-500/5 transition-colors group"
                title="Download PRD"
                aria-label="Download Product Requirements Document"
              >
                <Download className="size-3.5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                <span className="hidden sm:inline text-[10px] font-medium tracking-wider text-slate-500 group-hover:text-cyan-400 transition-colors">PRD</span>
              </a>
              <button
                onClick={() => setShowDeck(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-white/[0.08] hover:border-amber-500/30 hover:bg-amber-500/5 transition-colors group"
                title="Prototype Deck (PDF)"
                aria-label="Open Prototype Deck"
              >
                <Presentation className="size-3.5 text-slate-500 group-hover:text-amber-400 transition-colors" />
                <span className="hidden sm:inline text-[10px] font-medium tracking-wider text-slate-500 group-hover:text-amber-400 transition-colors">DECK</span>
              </button>
              <button
                onClick={() => setCommandCenter(true)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-white/[0.08] hover:border-emerald-500/30 hover:bg-emerald-500/5 transition-colors group"
                title="Command Center Mode (F)"
                aria-label="Enter Command Center Mode"
              >
                <Monitor className="size-3.5 text-slate-500 group-hover:text-emerald-400 transition-colors" />
                <span className="hidden sm:inline text-[10px] font-medium tracking-wider text-slate-500 group-hover:text-emerald-400 transition-colors">CC</span>
              </button>
              <div className="hidden sm:flex items-center gap-1.5">
                <div className="relative flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                  <div className="absolute w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping opacity-60" />
                </div>
                <span className="text-[10px] font-medium tracking-wider">LIVE</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Clock className="size-3" />
                <span className="text-[11px] font-mono tabular-nums"><LiveClock /></span>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <nav className="flex items-center px-4 lg:px-6 border-t border-white/[0.04]" aria-label="Main navigation">
            {tabs.map(tab => {
              const active = activeTab === tab.value
              return (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={`
                    relative flex items-center gap-2 px-4 h-10 text-xs font-medium
                    transition-colors duration-200
                    ${active ? 'text-emerald-400' : 'text-slate-500 hover:text-slate-300'}
                  `}
                  role="tab"
                  aria-selected={active}
                >
                  <tab.icon className="size-3.5" />
                  <span>{tab.label}</span>
                  {active && (
                    <motion.div
                      layoutId="tab-line"
                      className="absolute bottom-0 left-3 right-3 h-px bg-emerald-500"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                </button>
              )
            })}
          </nav>
        </motion.header>
      )}

      {/* Main Content (hidden in command center) */}
      {booted && !commandCenter && (
      <main className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="p-4 lg:p-6"
          >
            <Active />
          </motion.div>
        </AnimatePresence>
      </main>
      )}

      {/* Bottom AI Bar (hidden in command center) */}
      {booted && !commandCenter && (
        <footer className="shrink-0 border-t border-white/[0.06]">
          <AIChatBar />
        </footer>
      )}
    </div>
  )
}