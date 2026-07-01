'use client'

import { useState, useRef, useEffect, useCallback } from 'react'
import { Button } from '@/components/ui/button'
import { Send, ChevronUp, ChevronDown } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

interface ChatMessage {
  id: string
  role: 'user' | 'ai' | 'error'
  content: string
  timestamp: Date
}

function formatTimestamp(date: Date): string {
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

const messageVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.12 } },
}

export default function AIChatBar() {
  const [isExpanded, setIsExpanded] = useState(false)
  const [message, setMessage] = useState('')
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([])
  const [isTyping, setIsTyping] = useState(false)
  const [sending, setSending] = useState(false)
  const [isFocused, setIsFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const hasAutoExpanded = useRef(false)

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight
      }
    })
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [chatHistory, isTyping, scrollToBottom])

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || sending) return

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      }

      setChatHistory((prev) => [...prev, userMsg])
      setMessage('')
      setSending(true)
      setIsTyping(true)

      // Auto-expand on first message
      if (!hasAutoExpanded.current) {
        hasAutoExpanded.current = true
        setIsExpanded(true)
      }

      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ question: trimmed }),
        })

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}))
          throw new Error(errData.error || `Request failed (${res.status})`)
        }

        const data = await res.json()

        const aiMsg: ChatMessage = {
          id: `ai-${Date.now()}`,
          role: 'ai',
          content: data.answer || 'No response generated.',
          timestamp: new Date(),
        }

        setChatHistory((prev) => [...prev, aiMsg])
      } catch (err: unknown) {
        const error = err instanceof Error ? err : new Error('Unknown error')
        const errMsg: ChatMessage = {
          id: `error-${Date.now()}`,
          role: 'error',
          content: error.message || 'Failed to get response. Please try again.',
          timestamp: new Date(),
        }
        setChatHistory((prev) => [...prev, errMsg])
      } finally {
        setIsTyping(false)
        setSending(false)
        inputRef.current?.focus()
      }
    },
    [sending],
  )

  const handleSend = () => {
    sendMessage(message)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const toggleExpand = () => {
    setIsExpanded((prev) => !prev)
    setTimeout(() => {
      inputRef.current?.focus()
      scrollToBottom()
    }, 150)
  }

  return (
    <div className="flex flex-col bg-slate-950/95">
      {/* ============ Expanded Chat Area ============ */}
      <AnimatePresence mode="wait">
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 208, opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="overflow-hidden shrink-0"
          >
            <div className="h-[208px] px-3 pt-2 pb-1 bg-slate-950/80">
              {chatHistory.length === 0 && !isTyping ? (
                <div className="w-full h-full flex items-center justify-center">
                  <p className="text-[10px] font-mono text-slate-700 uppercase tracking-widest">Awaiting query input...</p>
                </div>
              ) : (
                <div ref={scrollRef} className="w-full h-full overflow-y-auto custom-scrollbar px-1">
                  <div className="space-y-2.5 py-1">
                    <AnimatePresence initial={false}>
                      {chatHistory.map((msg) => (
                        <motion.div
                          key={msg.id}
                          variants={messageVariants}
                          initial="hidden"
                          animate="visible"
                          exit="exit"
                          layout
                          className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`max-w-[80%] ${msg.role === 'error' ? '' : ''}`}>
                            {/* Timestamp */}
                            <p className={`text-[9px] font-mono text-slate-600 mb-1 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                              {formatTimestamp(msg.timestamp)}
                            </p>
                            {/* Message card */}
                            <div
                              className={`rounded-sm px-3 py-2 ${
                                msg.role === 'user'
                                  ? 'bg-slate-900 border-l-[3px] border-l-emerald-500'
                                  : msg.role === 'error'
                                    ? 'bg-red-500/10 border-l-[3px] border-l-red-500'
                                    : 'bg-slate-900 border-l-[3px] border-l-cyan-500'
                              }`}
                            >
                              <p className={`text-xs font-mono leading-relaxed ${
                                msg.role === 'user'
                                  ? 'text-slate-300'
                                  : msg.role === 'error'
                                    ? 'text-red-400'
                                    : 'text-slate-300'
                              }`}>
                                {msg.content}
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>

                    {/* Typing indicator */}
                    <AnimatePresence>
                      {isTyping && (
                        <motion.div
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.2 }}
                          className="flex justify-start"
                        >
                          <div>
                            <p className="text-[9px] font-mono text-slate-600 mb-1">
                              {formatTimestamp(new Date())}
                            </p>
                            <div className="bg-slate-900 border-l-[3px] border-l-cyan-500 rounded-sm px-3 py-2.5 flex items-center gap-2">
                              <span className="text-[10px] font-mono text-emerald-500 uppercase tracking-wider">Analyzing</span>
                              <span className="flex gap-1">
                                <span className="typing-dot size-1 rounded-full bg-emerald-400 inline-block" />
                                <span className="typing-dot size-1 rounded-full bg-emerald-400 inline-block" />
                                <span className="typing-dot size-1 rounded-full bg-emerald-400 inline-block" />
                              </span>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ============ Input Bar ============ */}
      <div className={`h-10 flex items-center gap-2 px-3 shrink-0 ${isExpanded ? 'border-t border-slate-800/50' : ''}`}>
        {/* Blinking cursor + label (collapsed only) */}
        {!isExpanded && (
          <div className="flex items-center gap-1.5 shrink-0 mr-1">
            <span className="inline-block w-[6px] h-[14px] bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-mono text-slate-600 uppercase tracking-wider whitespace-nowrap">
              Crimesight AI Query &gt;
            </span>
          </div>
        )}

        {/* Input */}
        <input
          ref={inputRef}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={isExpanded ? 'Enter query...' : ''}
          disabled={sending}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          className="flex-1 bg-transparent font-mono text-sm text-slate-200 placeholder:text-slate-700 outline-none disabled:opacity-40"
        />

        {/* Send button */}
        <Button
          size="icon"
          onClick={handleSend}
          disabled={sending || !message.trim()}
          className="h-7 w-7 bg-emerald-600 hover:bg-emerald-500 text-white shrink-0 disabled:opacity-30 rounded-sm"
        >
          <Send className="size-3" />
        </Button>

        {/* Expand button */}
        <Button
          size="icon"
          variant="ghost"
          onClick={toggleExpand}
          className="h-7 w-7 text-slate-600 hover:text-slate-400 hover:bg-transparent shrink-0"
        >
          {isExpanded ? (
            <ChevronDown className="size-3.5" />
          ) : (
            <ChevronUp className="size-3.5" />
          )}
        </Button>
      </div>

      {/* Emerald focus glow */}
      {isFocused && (
        <div className="absolute inset-0 pointer-events-none rounded-none shadow-[0_0_12px_rgba(16,185,129,0.08)]" />
      )}
    </div>
  )
}