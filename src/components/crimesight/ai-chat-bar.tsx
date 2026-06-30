'use client'

import { useState, useRef, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Send, MessageSquare, ChevronUp, ChevronDown, Minimize2, Maximize2 } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export default function AIChatBar() {
  const [isExpanded, setIsExpanded] = useState(false)
  const [message, setMessage] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const toggleExpand = () => {
    setIsExpanded((prev) => !prev)
    setTimeout(() => {
      inputRef.current?.focus()
    }, 100)
  }

  const handleSend = () => {
    if (message.trim()) {
      setMessage('')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="border-t border-slate-800/80 bg-slate-950/95 backdrop-blur-sm">
      <AnimatePresence mode="wait">
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="h-40 px-4 pt-3 flex items-start">
              <div className="w-full h-full rounded-lg border border-slate-700/30 bg-slate-900/50 p-4 flex items-center justify-center">
                <div className="text-center">
                  <MessageSquare className="size-6 text-slate-600 mx-auto mb-2" />
                  <p className="text-sm text-slate-500">Chat history will appear here</p>
                  <p className="text-xs text-slate-600 mt-1">
                    Start a conversation with CrimeSight AI
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="px-4 py-3">
        <div className="flex items-center gap-2 max-w-4xl mx-auto">
          <div className="flex-1 relative">
            <MessageSquare className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-500" />
            <Input
              ref={inputRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask CrimeSight AI anything..."
              className="h-10 pl-10 pr-4 bg-slate-900/80 border-slate-700/50 text-slate-200 placeholder:text-slate-500 focus-visible:border-emerald-500/50 focus-visible:ring-emerald-500/20"
            />
          </div>
          <Button
            size="icon"
            onClick={handleSend}
            className="bg-emerald-600 hover:bg-emerald-500 text-white shrink-0"
          >
            <Send className="size-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleExpand}
            className="text-slate-500 hover:text-slate-300 hover:bg-slate-800 shrink-0"
          >
            {isExpanded ? (
              <ChevronDown className="size-4" />
            ) : (
              <ChevronUp className="size-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}