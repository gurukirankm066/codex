'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { HelpCircle, X, Send, Sparkles, RotateCcw, MessageCircle } from 'lucide-react'
import { useCrimeSightStore } from '@/lib/store'

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

interface HelpMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
}

interface QuickAction {
  label: string
  color: string
  question: string
  answer: string
}

/* ═══════════════════════════════════════════════════════════════
   TAB LABELS (context-aware welcome)
   ═══════════════════════════════════════════════════════════════ */

const TAB_LABELS: Record<string, string> = {
  map: 'Geo Intelligence',
  dashboard: 'Command Center',
  trends: 'Crime Analytics',
  network: 'Link Analysis',
  'most-wanted': 'Priority Targets',
  cases: 'FIR Registry',
  ai: 'Predictive Intel',
}

/* ═══════════════════════════════════════════════════════════════
   QUICK ACTIONS — pre-built FAQ (instant, zero latency)
   ═══════════════════════════════════════════════════════════════ */

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: 'Understanding the Graph',
    color: '#10b981',
    question: 'What do the shapes and colors in the Intelligence Graph mean?',
    answer: `The Intelligence Graph maps every entity as a traversable node:\n\n• **Circles** (colored) = Suspects — red = absconding, green = arrested, amber = released on bail, blue = in custody\n• **Rounded rectangles** = FIR Cases — color reflects priority (red = Critical, amber = High, yellow = Medium)\n• **Diamonds** (blue) = Districts where crimes occurred\n• **Hexagons** (amber) = Officers who made arrests\n• **Pills** (colored) = Crime types\n\n**Node size** indicates connectedness — larger nodes have more links. Green lines between suspects mean they share a case (co-accused). Click any node to open its full dossier.`,
  },
  {
    label: 'Search & Navigate',
    color: '#60a5fa',
    question: 'How do I search and navigate the graph?',
    answer: `**Search:** Type a suspect name, FIR number, or officer name in the search bar (top-left). Results appear in a dropdown — click one to fly directly to that node.\n\n**Navigation:**\n• **Scroll** (mouse wheel) to zoom in/out\n• **Click + drag** on empty space to pan the canvas\n• **Click + drag** a node to reposition it\n• **Click** any node to select it and view its dossier on the right\n• **Click** empty space to deselect\n• **Filter pills** (top-right) toggle entity types on/off to isolate patterns`,
  },
  {
    label: 'AI Risk Score',
    color: '#f59e0b',
    question: 'What does the AI Risk Score mean?',
    answer: `The **AI Risk Score** (0-100) is assigned to every FIR case based on:\n\n• Crime severity and IPC section\n• Suspect profile (repeat offender, absconding status)\n• Geographic pattern (cross-district involvement)\n• Case age and investigation velocity\n\n**>= 70** = High risk — prioritize for immediate attention\n**40-69** = Moderate — monitor investigation progress\n**< 40** = Standard — normal investigation timeline\n\nThe score is visible in the case dossier panel when you click a FIR node, or in the FIR Registry.`,
  },
  {
    label: 'Geo Intelligence Map',
    color: '#38bdf8',
    question: 'How do I use the Geo Intelligence map?',
    answer: `The **Geo Intelligence** tab shows an interactive choropleth map of all 31 Karnataka districts.\n\n• **Color intensity** on each district reflects total crime volume\n• **Hover** any district for a quick stats tooltip (cases, arrests, absconders)\n• **Click** a district to drill down — see crime type breakdown, top FIR cases, and linked suspects\n• Use the **date range filter** to analyze crime patterns over specific time periods\n\nThis is your primary tool for identifying geographic hotspots and resource allocation.`,
  },
  {
    label: 'FIR Registry',
    color: '#a78bfa',
    question: 'How do I use the FIR Registry?',
    answer: `The **FIR Registry** is your complete searchable case database.\n\n• **Search** by FIR number, suspect name, or location using the search bar\n• **Filter** by case status (Open, Under Investigation, Closed, Charge Sheet Filed), priority, crime type, or district\n• **Click** any FIR row to expand full case details: linked suspects, arrest records, investigating officer, and AI assessment\n• **Sort** any column by clicking the column header\n\nUse this tab when you need to look up a specific case or filter the entire database.`,
  },
  {
    label: 'Repeat Offenders',
    color: '#ef4444',
    question: 'How does the system track repeat offenders?',
    answer: `CrimeSight automatically flags **repeat offenders** across multiple tabs:\n\n• **Link Analysis > Repeat Offenders** sub-tab — full table with search, showing repeat count, crime types, districts, and arrest status\n• **Intelligence Graph** — repeat offenders appear as larger nodes with a dashed red ring around them\n• **Link Analysis > Cross-District** sub-tab — suspects operating across multiple districts\n\nIn the graph, green lines between suspects indicate they are co-accused in the same case, helping you identify criminal networks.`,
  },
]

/* ═══════════════════════════════════════════════════════════════
   HELP WIDGET
   ═══════════════════════════════════════════════════════════════ */

export default function HelpWidget() {
  const { activeTab } = useCrimeSightStore()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<HelpMessage[]>([])
  const [input, setInput] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom
  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight
      }
    })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages, isTyping, scrollToBottom])

  // Focus input when panel opens
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 300)
    }
  }, [isOpen])

  // Show quick actions when only welcome message exists
  const showQuickActions = messages.length <= 1

  // Handle quick action click — instant answer, no API call
  const handleQuickAction = useCallback((action: QuickAction) => {
    const userMsg: HelpMessage = {
      id: `q-${Date.now()}`,
      role: 'user',
      content: action.question,
    }
    setMessages(prev => [...prev, userMsg])
    // Small delay for natural UX feel
    setTimeout(() => {
      const aiMsg: HelpMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: action.answer,
      }
      setMessages(prev => [...prev, aiMsg])
    }, 250)
  }, [])

  // Handle custom question → AI API
  const handleSend = useCallback(async () => {
    const trimmed = input.trim()
    if (!trimmed || isTyping) return

    const userMsg: HelpMessage = {
      id: `q-${Date.now()}`,
      role: 'user',
      content: trimmed,
    }
    setMessages(prev => [...prev, userMsg])
    setInput('')
    setIsTyping(true)

    try {
      const history = messages.slice(-4).map(m => ({
        role: m.role === 'assistant' ? 'assistant' : 'user',
        content: m.content,
      }))

      const res = await fetch('/api/ai/help', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmed, history, currentTab: TAB_LABELS[activeTab] || activeTab }),
      })

      const data = await res.json()
      const aiMsg: HelpMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: data.answer || 'Unable to process that question. Please try rephrasing.',
      }
      setMessages(prev => [...prev, aiMsg])
    } catch {
      const aiMsg: HelpMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content: 'Connection issue. Please check your network and try again.',
      }
      setMessages(prev => [...prev, aiMsg])
    }
    setIsTyping(false)
    inputRef.current?.focus()
  }, [input, isTyping, messages, activeTab])

  // Reset conversation
  const handleReset = useCallback(() => {
    setMessages([])
    setIsTyping(false)
    setInput('')
    setTimeout(() => inputRef.current?.focus(), 100)
  }, [])

  // Toggle panel
  const togglePanel = useCallback(() => {
    setIsOpen(prev => !prev)
  }, [])

  // Build welcome message based on current tab
  const welcomeMessage = `Welcome to CrimeSight AI. You are currently on the **${TAB_LABELS[activeTab] || activeTab}** tab.\n\nI can help you navigate the platform, understand features, and answer questions. Tap a topic below or type your question.`

  return (
    <>
      {/* ── Floating Action Button ── */}
      <motion.button
        onClick={togglePanel}
        className={`fixed bottom-28 sm:bottom-8 right-4 sm:right-6 z-50 w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition-colors ${
          isOpen
            ? 'bg-white/10 border border-white/10 backdrop-blur-sm'
            : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/25'
        }`}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        aria-label="Open help assistant"
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.div key="close" initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <X className="w-5 h-5 text-white" />
            </motion.div>
          ) : (
            <motion.div key="open" initial={{ rotate: 90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: -90, opacity: 0 }} transition={{ duration: 0.15 }}>
              <HelpCircle className="w-5 h-5 text-white" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Help label */}
        {!isOpen && (
          <span className="absolute right-full mr-3 top-1/2 -translate-y-1/2 whitespace-nowrap text-[11px] font-medium text-slate-400 bg-[#111827] border border-white/[0.08] rounded-md px-2.5 py-1 hidden lg:flex items-center gap-1.5 pointer-events-none shadow-lg">
            <MessageCircle className="w-3 h-3 text-emerald-400" />
            Help
          </span>
        )}
      </motion.button>

      {/* ── Chat Panel ── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-32 sm:bottom-[5.5rem] right-2 sm:right-6 z-50 w-[380px] max-w-[calc(100vw-0.75rem)] rounded-xl overflow-hidden shadow-2xl shadow-black/40 border border-white/[0.08]"
            style={{
              maxHeight: 'min(520px, calc(100vh - 8rem))',
              background: '#0d1117',
            }}
          >
            {/* ── Panel Header ── */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06] bg-[#0a0f1a]/80 backdrop-blur-sm shrink-0">
              <div className="flex items-center gap-2">
                <div className="flex items-center justify-center w-6 h-6 rounded-md bg-emerald-500/15 border border-emerald-500/20">
                  <Sparkles className="w-3 h-3 text-emerald-400" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-white tracking-wide">CrimeSight AI</p>
                  <p className="text-[9px] text-slate-500 tracking-wide">Platform Assistant</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 1 && (
                  <button
                    onClick={handleReset}
                    className="p-1.5 rounded-md hover:bg-white/5 text-slate-600 hover:text-slate-300 transition-colors"
                    title="Reset conversation"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
                <button
                  onClick={togglePanel}
                  className="p-1.5 rounded-md hover:bg-white/5 text-slate-600 hover:text-slate-300 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* ── Messages + Quick Actions ── */}
            <div
              ref={scrollRef}
              className="overflow-y-auto custom-scrollbar"
              style={{ maxHeight: 'calc(min(520px, calc(100vh - 8rem)) - 108px)' }}
            >
              <div className="p-3 space-y-3">
                {/* Welcome message */}
                {messages.length === 0 && (
                  <div className="flex justify-start">
                    <div className="max-w-[90%]">
                      <div className="chat-msg-ai px-3 py-2.5">
                        <p className="text-[12px] leading-relaxed whitespace-pre-line">
                          {welcomeMessage}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Quick Actions */}
                {showQuickActions && (
                  <div className="grid grid-cols-2 gap-1.5 pb-1">
                    {QUICK_ACTIONS.map(action => (
                      <button
                        key={action.label}
                        onClick={() => handleQuickAction(action)}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06] hover:bg-white/[0.06] hover:border-white/[0.1] transition-all duration-150 text-left group"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: action.color }}
                        />
                        <span className="text-[11px] text-slate-300 group-hover:text-white transition-colors leading-tight">
                          {action.label}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Chat Messages */}
                {messages.map(msg => (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.15 }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className="max-w-[90%]">
                      {msg.role === 'assistant' && (
                        <p className="text-[9px] font-mono text-emerald-500/60 mb-1 ml-1 uppercase tracking-wider">
                          Assistant
                        </p>
                      )}
                      <div
                        className={
                          msg.role === 'user'
                            ? 'chat-msg-user px-3 py-2'
                            : 'chat-msg-ai px-3 py-2.5'
                        }
                      >
                        <p className="text-[12px] leading-relaxed whitespace-pre-line">
                          {msg.content}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                ))}

                {/* Typing Indicator */}
                {isTyping && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex justify-start"
                  >
                    <div>
                      <p className="text-[9px] font-mono text-emerald-500/60 mb-1 ml-1 uppercase tracking-wider">
                        Assistant
                      </p>
                      <div className="chat-msg-ai px-4 py-2.5 flex items-center gap-2">
                        <span className="text-[10px] font-mono text-emerald-400 uppercase tracking-wider">
                          Analyzing
                        </span>
                        <span className="flex gap-1">
                          <span
                            className="typing-dot inline-block size-1 rounded-full bg-emerald-400"
                            style={{ animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '0s' }}
                          />
                          <span
                            className="typing-dot inline-block size-1 rounded-full bg-emerald-400"
                            style={{ animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '0.16s' }}
                          />
                          <span
                            className="typing-dot inline-block size-1 rounded-full bg-emerald-400"
                            style={{ animation: 'bounce 1.4s infinite ease-in-out both', animationDelay: '0.32s' }}
                          />
                        </span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            </div>

            {/* ── Input Bar ── */}
            <div className="flex items-center gap-2 px-3 py-2.5 border-t border-white/[0.06] bg-[#0a0f1a]/60 shrink-0">
              <input
                ref={inputRef}
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    handleSend()
                  }
                }}
                placeholder="Ask about any feature..."
                disabled={isTyping}
                className="flex-1 h-8 bg-[#111827] border border-white/[0.06] rounded-md px-3 text-[12px] text-slate-200 placeholder:text-slate-600 outline-none focus:border-emerald-500/30 transition-colors disabled:opacity-40"
              />
              <button
                onClick={handleSend}
                disabled={isTyping || !input.trim()}
                className="w-8 h-8 rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-30 disabled:hover:bg-emerald-600 flex items-center justify-center transition-colors shrink-0"
              >
                <Send className="w-3.5 h-3.5 text-white" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}