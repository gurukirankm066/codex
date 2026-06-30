'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Brain, Search, Sparkles, ArrowRight } from 'lucide-react'
import { motion } from 'framer-motion'
import { useState } from 'react'

const exampleQueries = [
  {
    icon: Search,
    query: 'Show me all theft cases in Bengaluru this month',
    category: 'Query',
  },
  {
    icon: Sparkles,
    query: 'Which districts have the most undetected cases?',
    category: 'Analysis',
  },
  {
    icon: Sparkles,
    query: 'Identify repeat offenders across multiple jurisdictions',
    category: 'Pattern',
  },
  {
    icon: Sparkles,
    query: 'Compare crime trends between top 5 districts',
    category: 'Compare',
  },
]

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' } },
}

export default function AIIntelTab() {
  const [activeQuery, setActiveQuery] = useState<string | null>(null)

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="flex flex-col lg:flex-row gap-4 h-full"
    >
      {/* Left: Example Queries */}
      <div className="lg:w-[400px] shrink-0">
        <Card className="h-full bg-slate-900/80 border-slate-700/50">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Brain className="size-4 text-emerald-400" />
              AI Copilot — Example Queries
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="px-4 pb-4 space-y-2">
              {exampleQueries.map((eq) => (
                <motion.button
                  key={eq.query}
                  variants={itemVariants}
                  onClick={() => setActiveQuery(eq.query)}
                  className={`w-full text-left p-3 rounded-lg border transition-all duration-200 group ${
                    activeQuery === eq.query
                      ? 'border-emerald-500/50 bg-emerald-500/5'
                      : 'border-slate-700/50 bg-slate-800/30 hover:border-slate-600/50 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 rounded-md p-1.5 ${activeQuery === eq.query ? 'bg-emerald-500/20' : 'bg-slate-800'}`}>
                      <eq.icon className={`size-3.5 ${activeQuery === eq.query ? 'text-emerald-400' : 'text-slate-500'}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-snug ${activeQuery === eq.query ? 'text-emerald-300' : 'text-slate-300'}`}>
                        {eq.query}
                      </p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">
                          {eq.category}
                        </span>
                        {activeQuery === eq.query && (
                          <ArrowRight className="size-3 text-emerald-400" />
                        )}
                      </div>
                    </div>
                  </div>
                </motion.button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Right: Response Area */}
      <div className="flex-1 min-w-0">
        <Card className="h-full bg-slate-900/80 border-slate-700/50">
          <CardContent className="p-6 h-full flex flex-col">
            {activeQuery ? (
              <motion.div
                key={activeQuery}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="flex-1 flex flex-col"
              >
                <div className="flex items-start gap-3 mb-4">
                  <div className="rounded-lg bg-emerald-500/20 p-2 mt-0.5">
                    <Sparkles className="size-4 text-emerald-400" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-200">AI Analysis Request</p>
                    <p className="text-sm text-slate-400 mt-0.5">{'"' + activeQuery + '"'}</p>
                  </div>
                </div>
                <div className="flex-1 rounded-lg border border-dashed border-slate-700/50 bg-slate-800/20 flex items-center justify-center">
                  <div className="text-center px-6">
                    <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-800/80 border border-slate-700/50">
                      <div className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span className="text-sm text-slate-400">Processing query...</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-3">
                      AI response will appear here once the backend is connected
                    </p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center px-6">
                  <div className="mx-auto w-16 h-16 rounded-full border-2 border-dashed border-slate-700/50 flex items-center justify-center mb-4">
                    <Brain className="size-7 text-slate-600" />
                  </div>
                  <p className="text-slate-400 text-sm">
                    Select a query from the left panel or type your own
                  </p>
                  <p className="text-slate-600 text-xs mt-2">
                    CrimeSight AI will analyze crime data and generate actionable insights
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </motion.div>
  )
}