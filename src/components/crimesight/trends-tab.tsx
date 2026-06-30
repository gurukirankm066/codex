'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { BarChart3 } from 'lucide-react'
import { motion } from 'framer-motion'

const chartPlaceholders = [
  {
    title: 'Crime Type Distribution',
    description: 'Breakdown by IPC sections',
    type: 'bar' as const,
  },
  {
    title: 'District Comparison',
    description: 'Top 10 districts ranked',
    type: 'horizontal' as const,
  },
  {
    title: 'Time-of-Day Analysis',
    description: 'Crime frequency by hour',
    type: 'heatmap' as const,
  },
  {
    title: 'Monthly Trends',
    description: '12-month crime trajectory',
    type: 'line' as const,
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
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' } },
}

const barHeights = ['h-[65%]', 'h-[45%]', 'h-[80%]', 'h-[35%]', 'h-[55%]', 'h-[70%]', 'h-[50%]', 'h-[40%]']

function BarChartPlaceholder() {
  return (
    <div className="flex items-end gap-2 h-full px-2 pb-2">
      {barHeights.map((h, i) => (
        <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
          <div
            className={`w-full rounded-t bg-gradient-to-t from-emerald-600/60 to-emerald-400/30 transition-all duration-500 ${h}`}
          />
        </div>
      ))}
    </div>
  )
}

const barWidths = ['w-[85%]', 'w-[70%]', 'w-[60%]', 'w-[50%]', 'w-[45%]', 'w-[38%]', 'w-[30%]', 'w-[25%]']

function HorizontalBarPlaceholder() {
  return (
    <div className="flex flex-col gap-2 h-full px-2 py-2 justify-center">
      {barWidths.map((w, i) => (
        <div key={i} className="flex items-center gap-2">
          <div className="flex-1 h-5 rounded bg-slate-800/50 overflow-hidden">
            <div
              className={`h-full rounded bg-gradient-to-r from-amber-600/60 to-amber-400/30 ${w}`}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

// Pre-computed heatmap cell opacity classes
const heatmapIntensities = [
  'bg-cyan-500/70', 'bg-cyan-500/60', 'bg-cyan-500/50', 'bg-cyan-500/80', 'bg-cyan-500/75', 'bg-cyan-500/65',
  'bg-cyan-500/55', 'bg-cyan-500/70', 'bg-cyan-500/85', 'bg-cyan-500/60', 'bg-cyan-500/50', 'bg-cyan-500/75',
  'bg-cyan-500/45', 'bg-cyan-500/35', 'bg-cyan-500/40', 'bg-cyan-500/30', 'bg-cyan-500/35', 'bg-cyan-500/25',
  'bg-cyan-500/20', 'bg-cyan-500/15', 'bg-cyan-500/25', 'bg-cyan-500/20', 'bg-cyan-500/15', 'bg-cyan-500/10',
  'bg-cyan-500/15', 'bg-cyan-500/20', 'bg-cyan-500/10', 'bg-cyan-500/15', 'bg-cyan-500/20', 'bg-cyan-500/15',
  'bg-cyan-500/15', 'bg-cyan-500/20', 'bg-cyan-500/25', 'bg-cyan-500/20', 'bg-cyan-500/15', 'bg-cyan-500/20',
  'bg-cyan-500/10', 'bg-cyan-500/15', 'bg-cyan-500/20', 'bg-cyan-500/15', 'bg-cyan-500/10', 'bg-cyan-500/15',
  'bg-cyan-500/10', 'bg-cyan-500/15', 'bg-cyan-500/20', 'bg-cyan-500/15', 'bg-cyan-500/10', 'bg-cyan-500/15',
  'bg-cyan-500/15', 'bg-cyan-500/20', 'bg-cyan-500/25', 'bg-cyan-500/20', 'bg-cyan-500/15', 'bg-cyan-500/20',
  'bg-cyan-500/25', 'bg-cyan-500/30', 'bg-cyan-500/20', 'bg-cyan-500/15', 'bg-cyan-500/20', 'bg-cyan-500/25',
  'bg-cyan-500/30', 'bg-cyan-500/40', 'bg-cyan-500/25', 'bg-cyan-500/20', 'bg-cyan-500/30', 'bg-cyan-500/35',
  'bg-cyan-500/50', 'bg-cyan-500/60', 'bg-cyan-500/45', 'bg-cyan-500/35', 'bg-cyan-500/50', 'bg-cyan-500/55',
  'bg-cyan-500/65', 'bg-cyan-500/75', 'bg-cyan-500/60', 'bg-cyan-500/50', 'bg-cyan-500/65', 'bg-cyan-500/70',
  'bg-cyan-500/80', 'bg-cyan-500/90', 'bg-cyan-500/75', 'bg-cyan-500/60', 'bg-cyan-500/80', 'bg-cyan-500/85',
]

function HeatmapPlaceholder() {
  return (
    <div className="grid grid-cols-12 grid-rows-7 gap-1 h-full px-2 py-2">
      {heatmapIntensities.map((intensity, i) => (
        <div
          key={i}
          className={`rounded-sm ${intensity}`}
        />
      ))}
    </div>
  )
}

function LineChartPlaceholder() {
  return (
    <div className="relative h-full px-2 pb-2">
      <svg viewBox="0 0 200 80" className="w-full h-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="lineGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(16,185,129,0.3)" />
            <stop offset="100%" stopColor="rgba(16,185,129,0)" />
          </linearGradient>
        </defs>
        <path
          d="M0,60 L18,55 L36,50 L54,45 L72,30 L90,35 L108,25 L126,20 L144,30 L162,15 L180,20 L200,10"
          fill="none"
          stroke="rgba(16,185,129,0.7)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M0,60 L18,55 L36,50 L54,45 L72,30 L90,35 L108,25 L126,20 L144,30 L162,15 L180,20 L200,10 L200,80 L0,80 Z"
          fill="url(#lineGrad)"
        />
      </svg>
    </div>
  )
}

const chartComponents: Record<string, React.FC> = {
  bar: BarChartPlaceholder,
  horizontal: HorizontalBarPlaceholder,
  heatmap: HeatmapPlaceholder,
  line: LineChartPlaceholder,
}

export default function TrendsTab() {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="h-full"
    >
      <div className="flex items-center gap-2 mb-4">
        <BarChart3 className="size-4 text-emerald-400" />
        <h3 className="text-sm font-semibold text-slate-200">Trends & Pattern Analysis</h3>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[calc(100%-2rem)]">
        {chartPlaceholders.map((chart) => {
          const ChartComponent = chartComponents[chart.type]
          return (
            <motion.div key={chart.title} variants={itemVariants} className="min-h-[220px]">
              <Card className="h-full bg-slate-900/80 border-slate-700/50">
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm font-medium text-slate-300">
                    {chart.title}
                  </CardTitle>
                  <p className="text-xs text-slate-500">{chart.description}</p>
                </CardHeader>
                <CardContent className="p-0 flex-1 min-h-[160px]">
                  <div className="h-full">
                    <ChartComponent />
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )
        })}
      </div>
    </motion.div>
  )
}