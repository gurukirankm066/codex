'use client'

import { Card, CardContent } from '@/components/ui/card'
import { Network } from 'lucide-react'
import { motion } from 'framer-motion'

export default function NetworkTab() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.4, ease: 'easeOut' }}
      className="flex flex-col items-center justify-center h-full gap-6"
    >
      <Card className="w-full max-w-2xl bg-slate-900/80 border-slate-700/50">
        <CardContent className="p-8 flex flex-col items-center gap-6 text-center">
          <div className="relative">
            <div className="absolute inset-0 bg-cyan-500/10 rounded-full blur-3xl scale-150" />
            <div className="relative w-20 h-20 rounded-full border-2 border-cyan-500/30 flex items-center justify-center">
              <Network className="size-10 text-cyan-400" />
            </div>
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-100">
              Criminal Network & Link Analysis
            </h3>
            <p className="text-slate-400 mt-2 max-w-md mx-auto leading-relaxed">
              Force-directed graph connecting suspects across cases. Identify repeat
              offenders, hidden associations, and criminal networks operating across
              multiple jurisdictions in Karnataka.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 mt-2">
            {['Suspect Linking', 'Network Clustering', 'Association Mapping', 'Repeat Offender Detection'].map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 text-xs font-medium rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20"
              >
                {tag}
              </span>
            ))}
          </div>
          <p className="text-slate-500 text-sm mt-2">Coming Soon</p>
        </CardContent>
      </Card>
    </motion.div>
  )
}