'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Shield, BarChart3, TrendingUp, GitBranch, Target, FileText, Brain, Map, Clock,
  Radio, Lock, Eye, Search, AlertTriangle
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
// TICKER MARQUEE
// ═════════════════════════════════════════════════════════════════════════════════════════════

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
    <div className="relative overflow-hidden h-6 bg-[#060a12] border-t border-white/[0.03]">
      <div className="absolute left-0 top-0 bottom-0 w-16 z-10 bg-gradient-to-r from-[#060a12] to-transparent pointer-events-none" />
      <div className="absolute right-0 top-0 bottom-0 w-16 z-10 bg-gradient-to-l from-[#060a12] to-transparent pointer-events-none" />

      <div className="flex items-center h-full">
        <div className="flex items-center gap-1 px-3 shrink-0 border-r border-white/[0.06] h-full bg-red-500/5">
          <AlertTriangle className="size-3 text-red-400" />
          <span className="text-[9px] font-bold text-red-400 uppercase tracking-wider">Live Feed</span>
        </div>

        <div className="overflow-hidden flex-1">
          <motion.div
            className="flex items-center gap-8 whitespace-nowrap"
            animate={{ x: ['0%', '-50%'] }}
            transition={{ duration: items.length * 4, ease: 'linear', repeat: Infinity, repeatType: 'loop' }}
          >
            {doubled.map((item, i) => (
              <span key={`${item.id}-${i}`} className="flex items-center gap-2 text-[10px]">
                <span className="font-mono text-emerald-400/70">{item.fir}</span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300">{item.crimeType}</span>
                <span className="text-slate-600">in</span>
                <span className="text-slate-400">{item.district}</span>
                <span className={`text-[9px] font-semibold ${priorityColor[item.priority] || 'text-slate-400'}`}>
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

// ═══════════════════════════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═════════════════════════════════════════════════════════════════════════════════════════════

export default function Home() {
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

  // Simulated live feed — increment alert counter every 35-60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setNewAlerts(prev => prev + 1)
    }, 35000 + Math.random() * 25000)
    return () => clearInterval(interval)
  }, [])

  // Reset new alert count when user views Command Center — use ref to avoid cascading renders
  useEffect(() => {
    if (activeTab === 'dashboard' && prevTabRef.current === 'dashboard') queueMicrotask(() => setNewAlerts(0))
    prevTabRef.current = activeTab
  }, [activeTab])

  // Respond to cross-tab district navigation — NOTE: this effect references variables from crime-map-tab
  // that don't exist in page scope. Disabled for now.
  /*
  useEffect(() => {
    if (storeSelectedDistrict && mapStats.length > 0) {
      const districtName = getDemoDistrictName(storeSelectedDistrict)
      const geoName = Object.entries(GEOJSON_TO_DB).find(([_, db]) => db === districtName)?.[0] || districtName
      const match = mapStats.find(d => d.name === geoName || d.name === districtName)
      if (match) {
        setSelectedDistrict(match)
        setDrillDown(null)
        setDrillLoading(false)
        setSelectedFeature(null)
      }
      storeSetSelectedDistrict(null)
    }
  }, [storeSelectedDistrict, mapStats, storeSetSelectedDistrict])
  */

  const handleTabChange = useCallback((tab: string) => {
    storeSetActiveTab(tab as typeof activeTab)
  }, [storeSetActiveTab])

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
                    className="h-4 px-1.5 text-[9px] font-bold tracking-wider text-emerald-400 border-emerald-500/30 bg-emerald-500/5 flex items-center gap-1"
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
              { label: 'Critical Alerts', value: newAlerts > 0 ? `${3 + newAlerts} new` : '3 pending', color: 'text-red-400', dot: 'bg-red-500' },
              { label: 'Active Cases', value: (stats.activeInvestigations ?? 0).toLocaleString(), color: 'text-amber-400', dot: 'bg-amber-500' },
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
                <div className={`size-1.5 rounded-full ${s.dot} ${s.label === 'Critical Alerts' && newAlerts > 0 ? 'animate-pulse' : ''}`} />
              </button>
            ))}
          </div>

          {/* Right: Search + Classification + Clock */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setShowSearch(prev => !prev); setTimeout(() => searchInputRef.current?.focus(), 50) }}
              className="flex items-center gap-1.5 h-7 px-2 rounded-md text-[10px] text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-colors"
            >
              <Search className="size-3" />
              <span className="hidden sm:inline">Search</span>
              <kbd className="hidden md:inline text-[8px] bg-white/5 border border-white/10 rounded px-1 py-0.5 text-slate-600 ml-1">⌘K</kbd>
            </button>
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
                  onClick={() => handleTabChange(tab.value)}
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

      {/* ─── Ticker Marquee ─── */}
      <TickerMarquee items={tickerItems} />

      {/* ─── Main Content ─── */}
      <main className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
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
      <footer className="shrink-0">
        <div className="flex items-center justify-between px-4 lg:px-6 h-6 bg-[#060a12] border-t border-white/[0.04] text-[9px] text-slate-600 uppercase tracking-wider">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <Radio className="size-2.5 text-emerald-500" />
              <span>System Operational</span>
            </div>
            <div className="hidden sm:flex items-center gap-3">
              <span className="text-slate-700">|</span>
              <span>31 Districts Connected</span>
              <span className="text-slate-700">|</span>
              <span>107 Police Stations Online</span>
              {newAlerts > 0 && (
                <>
                  <span className="text-slate-700">|</span>
                  <span className="text-red-400">{newAlerts} new alerts since last check</span>
                </>
              )}
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-3">
            <span>CrimeSight AI v2.0</span>
            <span className="text-slate-700">|</span>
            <div className="flex items-center gap-1">
              <Eye className="size-2.5" />
              <span>Audited &mdash; SCRB</span>
            </div>
          </div>
        </div>

        <div className="border-t border-white/[0.06] bg-[#080c16] shrink-0">
          <AIChatBar />
        </div>
      </footer>
    </div>
  )
}