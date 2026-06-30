'use client'

import { useState, useEffect, useMemo } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import {
  BarChart3,
  TrendingUp,
  Clock,
  MapPin,
  CalendarDays,
  Flame,
  Zap,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  Eye,
  type LucideIcon,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  Cell,
  Line,
  ReferenceLine,
} from 'recharts'

/* ═══════════════════════════════════════════════════════════════
   TYPES
   ═══════════════════════════════════════════════════════════════ */

interface CrimeTypeData { name: string; count: number }
interface DistrictData { name: string; count: number }
interface TimeOfDayData { hour: number; count: number; label: string }
interface MonthlyData { month: string; count: number }

/* ═══════════════════════════════════════════════════════════════
   FRAMER VARIANTS
   ═══════════════════════════════════════════════════════════════ */

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
}

const itemVariants = {
  hidden: { opacity: 0, y: 18, scale: 0.97 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] } },
}

const statCardVariants = {
  hidden: { opacity: 0, y: -10, scale: 0.9 },
  visible: (i: number) => ({
    opacity: 1, y: 0, scale: 1,
    transition: { delay: 0.2 + i * 0.06, duration: 0.45, ease: [0.22, 1, 0.36, 1] },
  }),
}

/* ═══════════════════════════════════════════════════════════════
   DARK TOOLTIP (Enhanced)
   ═══════════════════════════════════════════════════════════════ */

function DarkTooltip({
  active,
  payload,
  label,
  suffix = '',
  accent = '#10b981',
}: {
  active?: boolean
  payload?: Array<{ value: number; dataKey: string; color?: string }>
  label?: string
  suffix?: string
  accent?: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div
      className="rounded-lg border px-3.5 py-2.5 shadow-2xl shadow-black/60"
      style={{
        background: 'linear-gradient(135deg, #0a0f1a 0%, #0d1424 100%)',
        borderColor: `${accent}33`,
        boxShadow: `0 0 24px ${accent}15, 0 8px 32px rgba(0,0,0,0.6)`,
      }}
    >
      <div
        className="text-[9px] tracking-[0.15em] uppercase mb-1 font-semibold"
        style={{ color: '#64748b' }}
      >
        {label}
      </div>
      <div
        className="text-sm font-bold tabular-nums tracking-tight"
        style={{ color: accent, textShadow: `0 0 12px ${accent}40` }}
      >
        {payload[0].value.toLocaleString()}{suffix}
      </div>
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   TREND SUMMARY BAR
   ═══════════════════════════════════════════════════════════════ */

interface SummaryMetric {
  icon: LucideIcon
  label: string
  value: string
  sub?: string
  accent: string
}

function TrendSummaryBar({
  crimeTypes,
  monthly,
  districts,
  timeOfDay,
}: {
  crimeTypes: CrimeTypeData[]
  monthly: MonthlyData[]
  districts: DistrictData[]
  timeOfDay: TimeOfDayData[]
}) {
  const metrics = useMemo<SummaryMetric[]>(() => {
    // Peak month
    const peakMonth = monthly.length > 0
      ? [...monthly].sort((a, b) => b.count - a.count)[0]
      : null
    const peakMonthLabel = peakMonth
      ? new Date(peakMonth.month + '-01').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }).toUpperCase()
      : '—'

    // Top crime type
    const topCrime = crimeTypes.length > 0
      ? [...crimeTypes].sort((a, b) => b.count - a.count)[0]
      : null

    // Hotspot district
    const hotDistrict = districts.length > 0
      ? [...districts].sort((a, b) => b.count - a.count)[0]
      : null

    // Peak hour
    const peakHourEntry = timeOfDay.length > 0
      ? [...timeOfDay].sort((a, b) => b.count - a.count)[0]
      : null

    // YoY trend (compare last 6 months avg vs first 6 months avg)
    let yoyTrend = 0
    let trendDirection: 'up' | 'down' | 'flat' = 'flat'
    if (monthly.length >= 6) {
      const half = Math.floor(monthly.length / 2)
      const firstHalf = monthly.slice(0, half)
      const secondHalf = monthly.slice(half)
      const avgFirst = firstHalf.reduce((s, d) => s + d.count, 0) / firstHalf.length
      const avgSecond = secondHalf.reduce((s, d) => s + d.count, 0) / secondHalf.length
      if (avgFirst > 0) {
        yoyTrend = Math.round(((avgSecond - avgFirst) / avgFirst) * 100)
        trendDirection = yoyTrend > 2 ? 'up' : yoyTrend < -2 ? 'down' : 'flat'
      }
    }

    return [
      {
        icon: CalendarDays,
        label: 'PEAK MONTH',
        value: peakMonthLabel,
        sub: peakMonth ? `${peakMonth.count.toLocaleString()} cases` : undefined,
        accent: '#10b981',
      },
      {
        icon: Flame,
        label: 'TOP CRIME TYPE',
        value: topCrime?.name?.toUpperCase() || '—',
        sub: topCrime ? `${topCrime.count.toLocaleString()} incidents` : undefined,
        accent: '#f59e0b',
      },
      {
        icon: MapPin,
        label: 'HOTSPOT DISTRICT',
        value: hotDistrict?.name?.replace(' District', '')?.replace(' ULB', '')?.toUpperCase() || '—',
        sub: hotDistrict ? `${hotDistrict.count.toLocaleString()} cases` : undefined,
        accent: '#ef4444',
      },
      {
        icon: Clock,
        label: 'PEAK HOUR',
        value: peakHourEntry ? `${String(peakHourEntry.hour).padStart(2, '0')}:00` : '—',
        sub: peakHourEntry ? `${peakHourEntry.count.toLocaleString()} incidents` : undefined,
        accent: '#22d3ee',
      },
      {
        icon: trendDirection === 'up' ? ArrowUpRight : trendDirection === 'down' ? ArrowDownRight : Activity,
        label: 'TREND DIRECTION',
        value: trendDirection === 'flat' ? 'STABLE' : `${yoyTrend > 0 ? '+' : ''}${yoyTrend}%`,
        sub: trendDirection === 'up' ? 'Crime rising' : trendDirection === 'down' ? 'Crime falling' : 'No significant change',
        accent: trendDirection === 'up' ? '#ef4444' : trendDirection === 'down' ? '#10b981' : '#64748b',
      },
    ]
  }, [crimeTypes, monthly, districts, timeOfDay])

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
      {metrics.map((m, i) => {
        const Icon = m.icon
        return (
          <motion.div
            key={m.label}
            custom={i}
            variants={statCardVariants}
            className="glow-card hud-corners rounded-lg px-3 py-2.5 flex flex-col gap-1 relative overflow-hidden group"
            style={{
              boxShadow: `0 0 20px ${m.accent}08, inset 0 1px 0 rgba(255,255,255,0.03)`,
            }}
          >
            {/* Subtle radial glow background */}
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
              style={{
                background: `radial-gradient(ellipse at 50% 0%, ${m.accent}0d, transparent 70%)`,
              }}
            />

            <div className="flex items-center gap-1.5 relative">
              <Icon className="size-3" style={{ color: m.accent }} />
              <span className="text-[8px] tracking-[0.18em] text-slate-600 uppercase font-bold">{m.label}</span>
            </div>
            <div className="relative">
              <span
                className="text-sm font-bold font-mono tracking-tight counter-glow"
                style={{ color: m.accent }}
              >
                {m.value}
              </span>
              {m.sub && (
                <span className="block text-[9px] text-slate-600 mt-0.5 tracking-wide">{m.sub}</span>
              )}
            </div>

            {/* Bottom accent line */}
            <div
              className="absolute bottom-0 left-0 right-0 h-px opacity-40"
              style={{
                background: `linear-gradient(90deg, transparent, ${m.accent}, transparent)`,
              }}
            />
          </motion.div>
        )
      })}
    </div>
  )
}

/* ═══════════════════════════════════════════════════════════════
   SHIMMER SKELETON
   ═══════════════════════════════════════════════════════════════ */

function ShimmerPanel() {
  return (
    <Card className="glow-card hud-corners overflow-hidden">
      <div className="flex items-center justify-between px-4 pt-3 pb-1">
        <div className="flex items-center gap-2">
          <div className="size-3.5 rounded bg-emerald-500/10 animate-pulse" />
          <div className="h-3 w-32 rounded bg-slate-700/40 animate-pulse" />
        </div>
        <div className="h-2 w-20 rounded bg-slate-800/60 animate-pulse" />
      </div>
      <CardContent className="p-4 pt-1">
        <div className="h-[220px] w-full rounded bg-slate-800/30 animate-pulse overflow-hidden relative">
          <div className="absolute inset-0 data-flow" />
        </div>
      </CardContent>
    </Card>
  )
}

/* ═══════════════════════════════════════════════════════════════
   CHART PANEL WRAPPER (Enhanced)
   ═══════════════════════════════════════════════════════════════ */

function ChartPanel({
  icon: Icon,
  title,
  badge,
  children,
}: {
  icon: LucideIcon
  title: string
  badge?: string | number
  children: React.ReactNode
}) {
  return (
    <Card className="glow-card hud-corners overflow-hidden relative">
      {/* Subtle radial gradient background */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at 50% 30%, rgba(16,185,129,0.03), transparent 70%)',
        }}
      />
      <div className="relative">
        <div className="flex items-center justify-between px-4 pt-3 pb-1">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Icon className="size-3.5 text-emerald-400" />
              <div className="absolute -inset-1 bg-emerald-400/10 rounded-full blur-sm" />
            </div>
            <span className="text-[11px] font-semibold tracking-wider text-slate-300 uppercase">
              {title}
            </span>
          </div>
          {badge !== undefined && (
            <div className="flex items-center gap-1.5 bg-slate-800/60 rounded-full px-2 py-0.5 border border-slate-700/30">
              <Eye className="size-2.5 text-slate-600" />
              <span className="text-[9px] font-mono text-slate-500 tracking-wider tabular-nums">{badge}</span>
            </div>
          )}
        </div>
        <CardContent className="p-4 pt-1">
          <div className="h-[220px] md:h-[240px]">
            {children}
          </div>
        </CardContent>
      </div>
    </Card>
  )
}

/* ═══════════════════════════════════════════════════════════════
   CHART 1: CRIME TYPE DISTRIBUTION — Vertical Bar with Gradient
   ═══════════════════════════════════════════════════════════════ */

function CrimeTypeChart({ data }: { data: CrimeTypeData[] }) {
  const sorted = useMemo(() => [...data].sort((a, b) => b.count - a.count), [data])
  const totalCases = useMemo(() => data.reduce((s, d) => s + d.count, 0), [data])

  return (
    <ChartPanel icon={TrendingUp} title="Crime Type Distribution" badge={data.length}>
      <div className="h-full overflow-y-auto custom-scrollbar pr-1">
        <ResponsiveContainer width="100%" height={Math.max(220, sorted.length * 30)}>
          <BarChart
            data={sorted}
            margin={{ top: 4, right: 12, left: -20, bottom: 0 }}
            barCategoryGap="15%"
          >
            <defs>
              <linearGradient id="crimeBarVGrad" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0%" stopColor="#10b981" stopOpacity={0.9} />
                <stop offset="100%" stopColor="#10b981" stopOpacity={0.1} />
              </linearGradient>
              <filter id="barGlow">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Faint horizontal grid */}
            {sorted.length > 0 && (
              <YAxis
                type="number"
                axisLine={false}
                tickLine={false}
                tick={false}
                width={0}
                domain={[0, 'auto']}
              />
            )}

            <XAxis
              dataKey="name"
              tick={{ fill: '#64748b', fontSize: 9, angle: -35, textAnchor: 'end' }}
              axisLine={{ stroke: 'rgba(255,255,255,0.04)' }}
              tickLine={false}
              height={50}
              interval={0}
              tickFormatter={(v: string) => v.length > 10 ? v.slice(0, 9) + '…' : v}
            />

            <Tooltip
              content={<DarkTooltip suffix=" cases" />}
              cursor={{ fill: 'rgba(16,185,129,0.04)' }}
            />

            <Bar
              dataKey="count"
              fill="url(#crimeBarVGrad)"
              radius={[4, 4, 0, 0]}
              maxBarSize={32}
              animationBegin={200}
              animationDuration={800}
              animationEasing="ease-out"
            >
              {sorted.map((entry, i) => {
                const ratio = totalCases > 0 ? entry.count / totalCases : 0
                const opacity = 0.45 + 0.55 * (1 - i / Math.max(sorted.length, 1))
                return (
                  <Cell
                    key={`ct-${i}`}
                    opacity={opacity}
                    style={{ filter: ratio > 0.15 ? 'url(#barGlow)' : undefined }}
                  />
                )
              })}
            </Bar>

            {/* Value labels on top */}
            <Bar
              dataKey="count"
              fill="transparent"
              maxBarSize={32}
              isAnimationActive={false}
              label={{
                position: 'top',
                fill: '#34d399',
                fontSize: 9,
                fontFamily: 'monospace',
                formatter: (v: number) => v >= 1000 ? `${(v / 1000).toFixed(1)}k` : String(v),
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </ChartPanel>
  )
}

/* ═══════════════════════════════════════════════════════════════
   CHART 2: MONTHLY CRIME TREND — Line + Area Combo
   ═══════════════════════════════════════════════════════════════ */

function MonthlyTrendChart({ data }: { data: MonthlyData[] }) {
  const formatted = useMemo(
    () =>
      data.map((d, i) => ({
        ...d,
        monthLabel: d.month
          ? new Date(d.month + '-01').toLocaleDateString('en-US', { month: 'short' })
          : d.month,
        index: i,
      })),
    [data],
  )

  const avgCount = useMemo(() => {
    if (!formatted.length) return 0
    return formatted.reduce((s, d) => s + d.count, 0) / formatted.length
  }, [formatted])

  const isLast = (index: number) => index === formatted.length - 1

  return (
    <ChartPanel icon={CalendarDays} title="Monthly Crime Trajectory" badge={data.length}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formatted} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="monthlyAreaCinematic" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10b981" stopOpacity={0.2} />
              <stop offset="60%" stopColor="#10b981" stopOpacity={0.05} />
              <stop offset="100%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
            <filter id="dotPulse">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Faint horizontal grid */}
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={false}
            width={0}
            domain={[0, 'auto']}
          />

          <XAxis
            dataKey="monthLabel"
            tick={{ fill: '#64748b', fontSize: 9 }}
            axisLine={{ stroke: 'rgba(255,255,255,0.04)' }}
            tickLine={false}
          />

          <Tooltip
            content={({ active, payload, label }) => {
              if (!active || !payload?.length) return null
              const rawMonth = data[payload[0]?.payload?.index]?.month || label
              return (
                <div
                  className="rounded-lg border px-3.5 py-2.5 shadow-2xl shadow-black/60"
                  style={{
                    background: 'linear-gradient(135deg, #0a0f1a 0%, #0d1424 100%)',
                    borderColor: 'rgba(16,185,129,0.2)',
                    boxShadow: '0 0 24px rgba(16,185,129,0.08), 0 8px 32px rgba(0,0,0,0.6)',
                  }}
                >
                  <p className="text-[9px] tracking-[0.15em] uppercase mb-1 font-semibold" style={{ color: '#64748b' }}>
                    {rawMonth}
                  </p>
                  <p className="text-sm font-bold tabular-nums tracking-tight" style={{ color: '#10b981', textShadow: '0 0 12px rgba(16,185,129,0.25)' }}>
                    {payload[0].value.toLocaleString()} cases
                  </p>
                </div>
              )
            }}
            cursor={{ stroke: '#10b981', strokeWidth: 1, strokeDasharray: '4 4', opacity: 0.4 }}
          />

          {/* Average reference line */}
          <ReferenceLine
            y={avgCount}
            stroke="#10b981"
            strokeWidth={0.8}
            strokeDasharray="4 6"
            opacity={0.3}
            label={{
              value: `AVG ${Math.round(avgCount).toLocaleString()}`,
              position: 'right',
              fill: '#10b981',
              fontSize: 8,
              fontFamily: 'monospace',
              opacity: 0.5,
            }}
          />

          {/* Area fill */}
          <Area
            type="monotone"
            dataKey="count"
            stroke="none"
            fill="url(#monthlyAreaCinematic)"
            isAnimationActive={true}
            animationBegin={300}
            animationDuration={1000}
          />

          {/* Line */}
          <Line
            type="monotone"
            dataKey="count"
            stroke="#10b981"
            strokeWidth={2}
            dot={false}
            activeDot={false}
            isAnimationActive={true}
            animationBegin={200}
            animationDuration={1200}
          />

          {/* Custom dots with pulsing last point */}
          <Line
            type="monotone"
            dataKey="count"
            stroke="none"
            fill="none"
            isAnimationActive={false}
            dot={(props: any) => {
              const { cx, cy, index } = props
              if (cx === undefined || cy === undefined) return null
              const last = isLast(index)

              if (last) {
                return (
                  <g key={`dot-last`}>
                    {/* Pulsing outer ring */}
                    <circle cx={cx} cy={cy} r={8} fill="#10b981" opacity={0.12}>
                      <animate attributeName="r" values="8;16;8" dur="2.5s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.12;0.03;0.12" dur="2.5s" repeatCount="indefinite" />
                    </circle>
                    <circle cx={cx} cy={cy} r={5} fill="#10b981" opacity={0.2}>
                      <animate attributeName="r" values="5;9;5" dur="2.5s" repeatCount="indefinite" begin="0.3s" />
                      <animate attributeName="opacity" values="0.2;0.06;0.2" dur="2.5s" repeatCount="indefinite" begin="0.3s" />
                    </circle>
                    {/* Solid center dot */}
                    <circle
                      cx={cx} cy={cy} r={3.5}
                      fill="#10b981"
                      stroke="#0a0f1a"
                      strokeWidth={2}
                      filter="url(#dotPulse)"
                    />
                  </g>
                )
              }

              return (
                <circle
                  key={`dot-${index}`}
                  cx={cx}
                  cy={cy}
                  r={2.5}
                  fill="#10b981"
                  stroke="#0a0f1a"
                  strokeWidth={1.5}
                  opacity={0.7}
                />
              )
            }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartPanel>
  )
}

/* ═══════════════════════════════════════════════════════════════
   CHART 3: DISTRICT COMPARISON — Horizontal Bars with Severity
   ═══════════════════════════════════════════════════════════════ */

function DistrictComparisonChart({ data }: { data: DistrictData[] }) {
  const top10 = useMemo(() => [...data].sort((a, b) => b.count - a.count).slice(0, 10), [data])
  const maxCount = useMemo(() => Math.max(...top10.map(d => d.count), 1), [top10])
  const avgCount = useMemo(() => {
    if (!top10.length) return 0
    return top10.reduce((s, d) => s + d.count, 0) / top10.length
  }, [top10])

  const getBarColor = (count: number) => {
    const ratio = count / maxCount
    if (ratio < 0.33) return { fill: '#10b981', bg: 'rgba(16,185,129,0.15)', border: 'rgba(16,185,129,0.4)', glow: 'rgba(16,185,129,0.15)' }
    if (ratio < 0.66) return { fill: '#f59e0b', bg: 'rgba(245,158,11,0.2)', border: 'rgba(245,158,11,0.45)', glow: 'rgba(245,158,11,0.15)' }
    return { fill: '#ef4444', bg: 'rgba(239,68,68,0.25)', border: 'rgba(239,68,68,0.5)', glow: 'rgba(239,68,68,0.2)' }
  }

  return (
    <ChartPanel icon={MapPin} title="District Threat Matrix" badge={top10.length}>
      <div className="h-full overflow-y-auto custom-scrollbar">
        {/* Legend */}
        <div className="flex items-center gap-3 mb-2.5 px-0.5">
          <div className="flex items-center gap-1.5">
            <div className="size-1.5 rounded-full bg-emerald-500" />
            <span className="text-[8px] tracking-[0.12em] text-slate-600 uppercase font-medium">Low</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="size-1.5 rounded-full bg-amber-500" />
            <span className="text-[8px] tracking-[0.12em] text-slate-600 uppercase font-medium">Medium</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="size-1.5 rounded-full bg-red-500" />
            <span className="text-[8px] tracking-[0.12em] text-slate-600 uppercase font-medium">Critical</span>
          </div>
          <div className="ml-auto flex items-center gap-1">
            <div className="w-8 h-px bg-slate-700" />
            <span className="text-[7px] tracking-[0.15em] text-slate-600 uppercase">AVG LINE</span>
          </div>
        </div>

        <div className="space-y-[3px] relative">
          {top10.map((d, i) => {
            const colors = getBarColor(d.count)
            const widthPct = Math.max(6, (d.count / maxCount) * 100)
            const isAboveAvg = d.count > avgCount
            const rank = i + 1

            return (
              <motion.div
                key={d.name}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.35 + i * 0.045, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="flex items-center gap-2 group"
              >
                {/* Rank number */}
                <span className="text-[9px] font-mono text-slate-700 w-4 text-right shrink-0 tabular-nums">
                  {String(rank).padStart(2, '0')}
                </span>

                {/* District name */}
                <span className="text-[9px] tracking-wider text-slate-500 uppercase w-[105px] truncate shrink-0 text-right pr-1 font-medium group-hover:text-slate-300 transition-colors">
                  {d.name.replace(' District', '').replace(' ULB', '')}
                </span>

                {/* Bar track */}
                <div className="flex-1 h-[16px] rounded-sm relative overflow-hidden bg-slate-800/40">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${widthPct}%` }}
                    transition={{ delay: 0.45 + i * 0.05, duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-sm relative"
                    style={{
                      background: `linear-gradient(90deg, ${colors.bg}, ${colors.border})`,
                      borderLeft: `2px solid ${colors.border}`,
                      boxShadow: isAboveAvg ? `0 0 12px ${colors.glow}` : undefined,
                    }}
                  />
                </div>

                {/* Value */}
                <span
                  className="text-[10px] font-mono w-[38px] text-right shrink-0 tabular-nums transition-colors"
                  style={{ color: isAboveAvg ? colors.fill : '#64748b' }}
                >
                  {d.count >= 1000 ? `${(d.count / 1000).toFixed(1)}k` : d.count}
                </span>
              </motion.div>
            )
          })}

          {/* Average threshold marker */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.5 }}
            className="absolute top-0 bottom-0 pointer-events-none"
            style={{
              left: `calc(4px + 105px + 8px + ${(avgCount / maxCount) * 100}% * (100% - 105px - 8px - 4px - 38px) / 100%)`,
              display: 'none', // Simplified: skip pixel-perfect line
            }}
          />
        </div>
      </div>
    </ChartPanel>
  )
}

/* ═══════════════════════════════════════════════════════════════
   CHART 4: 24-HOUR HEATMAP — Custom SVG/DIV Visualization
   ═══════════════════════════════════════════════════════════════ */

function TimeOfDayHeatmap({ data }: { data: TimeOfDayData[] }) {
  // Ensure we have all 24 hours
  const hours = useMemo(() => {
    const map = new Map(data.map(d => [d.hour, d.count]))
    return Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      count: map.get(h) || 0,
      label: `${String(h).padStart(2, '0')}:00`,
    }))
  }, [data])

  const maxCount = useMemo(() => Math.max(...hours.map(h => h.count), 1), [hours])

  // Top 3 peak hours
  const peakHours = useMemo(() => {
    return [...hours].sort((a, b) => b.count - a.count).slice(0, 3).map(h => h.hour)
  }, [hours])

  // Color interpolation: deep blue → emerald → amber → red
  const getHeatColor = (count: number) => {
    if (count === 0) return { bg: 'rgba(30,41,59,0.4)', border: 'rgba(30,41,59,0.6)', text: '#475569' }
    const ratio = count / maxCount

    if (ratio < 0.25) {
      const t = ratio / 0.25
      return {
        bg: `rgba(30, 58, 138, ${0.2 + t * 0.2})`,
        border: `rgba(59, 130, 246, ${0.2 + t * 0.3})`,
        text: '#93c5fd',
        glow: 'rgba(59, 130, 246, 0.1)',
      }
    }
    if (ratio < 0.5) {
      const t = (ratio - 0.25) / 0.25
      return {
        bg: `rgba(16, 185, 129, ${0.15 + t * 0.25})`,
        border: `rgba(16, 185, 129, ${0.3 + t * 0.2})`,
        text: '#6ee7b7',
        glow: 'rgba(16, 185, 129, 0.12)',
      }
    }
    if (ratio < 0.75) {
      const t = (ratio - 0.5) / 0.25
      return {
        bg: `rgba(245, 158, 11, ${0.15 + t * 0.25})`,
        border: `rgba(245, 158, 11, ${0.3 + t * 0.25})`,
        text: '#fcd34d',
        glow: 'rgba(245, 158, 11, 0.15)',
      }
    }
    const t = (ratio - 0.75) / 0.25
    return {
      bg: `rgba(239, 68, 68, ${0.2 + t * 0.3})`,
      border: `rgba(239, 68, 68, ${0.4 + t * 0.2})`,
      text: '#fca5a5',
      glow: 'rgba(239, 68, 68, 0.2)',
    }
  }

  const isNight = (h: number) => h >= 21 || h <= 5

  return (
    <ChartPanel icon={Clock} title="24-Hour Crime Heatmap" badge="24h">
      <div className="h-full flex flex-col">
        {/* Legend row */}
        <div className="flex items-center gap-1.5 mb-2 shrink-0">
          <span className="text-[7px] tracking-[0.15em] text-slate-600 uppercase font-medium mr-1">Intensity:</span>
          {[
            { color: 'rgba(30,58,138,0.4)', label: 'Low' },
            { color: 'rgba(16,185,129,0.35)', label: 'Med-Low' },
            { color: 'rgba(245,158,11,0.4)', label: 'Med-High' },
            { color: 'rgba(239,68,68,0.5)', label: 'Critical' },
          ].map((l) => (
            <div key={l.label} className="flex items-center gap-1">
              <div className="size-2 rounded-sm" style={{ background: l.color, border: `1px solid ${l.color}` }} />
              <span className="text-[7px] tracking-wider text-slate-600">{l.label}</span>
            </div>
          ))}
          <div className="ml-auto flex items-center gap-1">
            <div className="size-1.5 rounded-full bg-red-400 animate-pulse" />
            <span className="text-[7px] tracking-[0.12em] text-slate-500 uppercase">Peak Hrs</span>
          </div>
        </div>

        {/* Heatmap grid */}
        <div className="flex-1 flex items-end gap-[3px] min-h-0 relative">
          {/* Night overlay strips */}
          <div className="absolute inset-0 pointer-events-none flex">
            {/* Night left (0-5) */}
            <div className="relative" style={{ width: `${(6 / 24) * 100}%` }}>
              <div className="absolute inset-0 bg-slate-950/30 rounded-sm" />
            </div>
            {/* Day gap */}
            <div style={{ width: `${(15 / 24) * 100}%` }} />
            {/* Night right (21-23) */}
            <div className="relative" style={{ width: `${(3 / 24) * 100}%` }}>
              <div className="absolute inset-0 bg-slate-950/30 rounded-sm" />
            </div>
          </div>

          {hours.map((h, i) => {
            const colors = getHeatColor(h.count)
            const heightPct = h.count === 0 ? 4 : Math.max(8, (h.count / maxCount) * 100)
            const isPeak = peakHours.includes(h.hour)
            const night = isNight(h.hour)
            const showLabel = h.hour % 3 === 0

            return (
              <motion.div
                key={h.hour}
                className="flex-1 flex flex-col items-center justify-end relative min-w-0"
                initial={{ scaleY: 0, opacity: 0 }}
                animate={{ scaleY: 1, opacity: 1 }}
                transition={{
                  delay: 0.3 + i * 0.025,
                  duration: 0.4,
                  ease: [0.22, 1, 0.36, 1],
                  transformOrigin: 'bottom',
                }}
                style={{ originY: 1 }}
              >
                {/* Peak indicator dot */}
                {isPeak && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: 1.2, duration: 0.3 }}
                    className="mb-1 relative"
                  >
                    <div className="size-1.5 rounded-full bg-red-400">
                      <div className="absolute inset-0 rounded-full bg-red-400 animate-ping opacity-50" />
                    </div>
                  </motion.div>
                )}

                {/* Tooltip on hover via group */}
                <div className="w-full group relative">
                  {/* The bar */}
                  <div
                    className="w-full rounded-t-sm transition-all duration-200 cursor-pointer relative"
                    style={{
                      height: `${heightPct}%`,
                      minHeight: '4px',
                      background: colors.bg,
                      border: `1px solid ${colors.border}`,
                      boxShadow: h.count > 0 ? `0 0 8px ${colors.glow || 'transparent'}` : undefined,
                    }}
                  >
                    {/* Hover overlay */}
                    <div className="absolute inset-0 bg-white/0 group-hover:bg-white/5 rounded-t-sm transition-colors" />
                  </div>

                  {/* Hover tooltip */}
                  <div className="absolute -top-10 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 whitespace-nowrap">
                    <div
                      className="rounded px-2 py-1 text-center border shadow-lg"
                      style={{
                        background: '#0a0f1a',
                        borderColor: colors.border,
                        boxShadow: `0 4px 12px rgba(0,0,0,0.5), 0 0 12px ${colors.glow || 'transparent'}`,
                      }}
                    >
                      <div className="text-[8px] text-slate-500 font-mono tracking-wider">{h.label}</div>
                      <div className="text-[11px] font-bold tabular-nums" style={{ color: colors.text }}>
                        {h.count.toLocaleString()}
                      </div>
                    </div>
                    <div
                      className="w-0 h-0 mx-auto -mt-px"
                      style={{
                        borderLeft: '4px solid transparent',
                        borderRight: '4px solid transparent',
                        borderTop: `4px solid ${colors.border}`,
                      }}
                    />
                  </div>
                </div>

                {/* Hour label */}
                <div className="mt-1.5 h-3 flex items-center justify-center">
                  {showLabel ? (
                    <span className={`text-[8px] font-mono tabular-nums ${night ? 'text-slate-700' : 'text-slate-600'}`}>
                      {String(h.hour).padStart(2, '0')}
                    </span>
                  ) : (
                    <div className="w-px h-1.5 bg-slate-800/60" />
                  )}
                </div>
              </motion.div>
            )
          })}

          {/* Night labels */}
          <div
            className="absolute bottom-0 pointer-events-none flex items-center"
            style={{ left: `${(3 / 24) * 100}%`, transform: 'translateX(-50%)' }}
          >
            <span className="text-[7px] tracking-[0.2em] text-slate-700/60 uppercase font-bold">Night</span>
          </div>
          <div
            className="absolute bottom-0 pointer-events-none flex items-center"
            style={{ left: `${(22 / 24) * 100}%`, transform: 'translateX(-50%)' }}
          >
            <span className="text-[7px] tracking-[0.2em] text-slate-700/60 uppercase font-bold">Night</span>
          </div>
        </div>
      </div>
    </ChartPanel>
  )
}

/* ═══════════════════════════════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════════════════════════════ */

export default function TrendsTab() {
  const [crimeTypes, setCrimeTypes] = useState<CrimeTypeData[]>([])
  const [monthly, setMonthly] = useState<MonthlyData[]>([])
  const [districts, setDistricts] = useState<DistrictData[]>([])
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDayData[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    Promise.all([
      fetch('/api/trends/crime-types').then(r => r.json()),
      fetch('/api/trends/monthly').then(r => r.json()),
      fetch('/api/trends/district-comparison').then(r => r.json()),
      fetch('/api/trends/time-of-day').then(r => r.json()),
    ])
      .then(([ct, m, d, t]) => {
        if (cancelled) return
        setCrimeTypes(Array.isArray(ct?.data) ? ct.data : Array.isArray(ct) ? ct : [])
        setMonthly(Array.isArray(m?.data) ? m.data : Array.isArray(m) ? m : [])
        setDistricts(Array.isArray(d?.data) ? d.data : Array.isArray(d) ? d : [])
        setTimeOfDay(Array.isArray(t?.data) ? t.data : Array.isArray(t) ? t : [])
        setLoading(false)
      })
      .catch((err: any) => {
        if (!cancelled) {
          setError(err.message || 'Failed to load trends data')
          setLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [])

  /* ── Error State ── */
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-400">
        <BarChart3 className="size-10 text-red-400/60" />
        <p className="text-sm">Failed to load trends data</p>
        <p className="text-xs text-slate-600">{error}</p>
      </div>
    )
  }

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="h-full flex flex-col gap-3 overflow-y-auto custom-scrollbar pr-1"
    >
      {/* ── Header Bar ── */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-1.5">
            <div className="relative">
              <BarChart3 className="size-4 text-emerald-400" />
              <div className="absolute -inset-1 bg-emerald-400/15 rounded-full blur-sm" />
            </div>
            <h3 className="text-[13px] font-bold tracking-wider text-slate-200 uppercase">Trend Analytics</h3>
          </div>
          <div className="hidden sm:block h-4 w-px bg-slate-700/60" />
          <span className="hidden sm:block text-[10px] tracking-widest text-slate-600 uppercase">Intelligence briefing display</span>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-1 text-[9px] text-slate-600 tracking-wider">
            <div className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="uppercase">Live</span>
          </div>
          <div className="h-4 w-px bg-slate-700/40" />
          <div className="flex items-center gap-1 bg-slate-800/60 rounded-md px-1 py-0.5 border border-slate-700/30">
            {['7D', '30D', '90D', '1Y'].map((range) => (
              <button
                key={range}
                className={`px-2 py-0.5 rounded text-[10px] font-mono tracking-wider transition-all ${
                  range === '1Y'
                    ? 'bg-emerald-500/15 text-emerald-400 shadow-sm shadow-emerald-500/10'
                    : 'text-slate-500 hover:text-slate-300 hover:bg-slate-700/30'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* ── Trend Summary Bar ── */}
      <AnimatePresence>
        {!loading && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.4 }}
          >
            <TrendSummaryBar
              crimeTypes={crimeTypes}
              monthly={monthly}
              districts={districts}
              timeOfDay={timeOfDay}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── 2×2 Chart Grid ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1 min-h-0">
        {loading ? (
          <>
            <motion.div variants={itemVariants} className="min-h-[200px] md:min-h-[260px]">
              <ShimmerPanel />
            </motion.div>
            <motion.div variants={itemVariants} className="min-h-[200px] md:min-h-[260px]">
              <ShimmerPanel />
            </motion.div>
            <motion.div variants={itemVariants} className="min-h-[200px] md:min-h-[260px]">
              <ShimmerPanel />
            </motion.div>
            <motion.div variants={itemVariants} className="min-h-[200px] md:min-h-[260px]">
              <ShimmerPanel />
            </motion.div>
          </>
        ) : (
          <>
            <motion.div variants={itemVariants} className="min-h-[200px] md:min-h-[260px]">
              <CrimeTypeChart data={crimeTypes} />
            </motion.div>
            <motion.div variants={itemVariants} className="min-h-[200px] md:min-h-[260px]">
              <MonthlyTrendChart data={monthly} />
            </motion.div>
            <motion.div variants={itemVariants} className="min-h-[200px] md:min-h-[260px]">
              <DistrictComparisonChart data={districts} />
            </motion.div>
            <motion.div variants={itemVariants} className="min-h-[200px] md:min-h-[260px]">
              <TimeOfDayHeatmap data={timeOfDay} />
            </motion.div>
          </>
        )}
      </div>
    </motion.div>
  )
}