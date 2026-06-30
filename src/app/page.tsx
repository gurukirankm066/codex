'use client'

import { useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Shield,
  Map,
  Network,
  Brain,
  BarChart3,
  FileText,
  Activity,
  Radio,
} from 'lucide-react'
import CrimeMapTab from '@/components/crimesight/crime-map-tab'
import NetworkTab from '@/components/crimesight/network-tab'
import AIIntelTab from '@/components/crimesight/ai-intel-tab'
import TrendsTab from '@/components/crimesight/trends-tab'
import CasesTab from '@/components/crimesight/cases-tab'
import AIChatBar from '@/components/crimesight/ai-chat-bar'

const tabs = [
  { value: 'map', label: 'Crime Map', icon: Map },
  { value: 'network', label: 'Network', icon: Network },
  { value: 'ai', label: 'AI Intel', icon: Brain },
  { value: 'trends', label: 'Trends', icon: BarChart3 },
  { value: 'cases', label: 'Cases', icon: FileText },
] as const

const pageVariants = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
}

const tabComponents: Record<string, React.FC> = {
  map: CrimeMapTab,
  network: NetworkTab,
  ai: AIIntelTab,
  trends: TrendsTab,
  cases: CasesTab,
}

export default function Home() {
  const [activeTab, setActiveTab] = useState('map')

  const ActiveComponent = tabComponents[activeTab]

  return (
    <div className="h-screen flex flex-col bg-slate-950 text-white overflow-hidden">
      {/* Custom scrollbar styles */}
      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgb(51 65 85 / 0.5);
          border-radius: 9999px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgb(71 85 105 / 0.7);
        }
      `}</style>

      {/* Header */}
      <header className="shrink-0 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-sm">
        {/* Top bar */}
        <div className="flex items-center justify-between px-4 lg:px-6 py-3">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute -inset-1 bg-emerald-500/20 rounded-lg blur-sm" />
              <div className="relative bg-slate-900 border border-emerald-500/30 rounded-lg p-2">
                <Shield className="size-5 text-emerald-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white">
                  CRIMESIGHT
                  <span className="text-emerald-400 ml-1">AI</span>
                </h1>
                <Badge
                  variant="outline"
                  className="text-[10px] font-normal text-emerald-400/80 border-emerald-500/30 bg-emerald-500/5 hidden sm:inline-flex"
                >
                  LIVE
                </Badge>
              </div>
              <p className="text-xs text-slate-500 tracking-wide">
                Karnataka State Police — Command Center
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500">
              <Radio className="size-3 text-emerald-400 animate-pulse" />
              <span>System Online</span>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-xs text-slate-500">
              <Activity className="size-3 text-cyan-400" />
              <span>31 Districts Connected</span>
            </div>
            <div className="text-xs text-slate-600 tabular-nums">
              {new Date().toLocaleDateString('en-IN', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })}
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <nav className="px-4 lg:px-6" aria-label="Main navigation">
          <div className="flex items-center gap-0 border-b border-slate-800/60">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.value
              return (
                <button
                  key={tab.value}
                  onClick={() => setActiveTab(tab.value)}
                  className={`
                    relative h-10 px-4 gap-2 flex items-center text-sm font-medium
                    transition-all duration-200 border-b-2 -mb-px
                    ${
                      isActive
                        ? 'text-emerald-400 border-emerald-400'
                        : 'text-slate-500 border-transparent hover:text-slate-300 hover:border-slate-600'
                    }
                  `}
                  aria-selected={isActive}
                  role="tab"
                >
                  <tab.icon className="size-4" />
                  <span className="hidden sm:inline">{tab.label}</span>
                </button>
              )
            })}
          </div>
        </nav>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 overflow-hidden px-4 lg:px-6 py-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            variants={pageVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="h-full"
          >
            <ActiveComponent />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom AI Chat Bar */}
      <div className="shrink-0">
        <AIChatBar />
      </div>
    </div>
  )
}