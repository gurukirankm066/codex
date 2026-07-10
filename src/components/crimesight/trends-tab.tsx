'use client'

import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  AreaChart, Area, LineChart, Line, CartesianGrid, Cell
} from 'recharts'
import { Clock, MapPin, TrendingUp, ShieldAlert, Calendar } from 'lucide-react'
import {
  DEMO_CASES, DEMO_DISTRICTS, DEMO_CRIME_TYPES,
  getDemoCrimeTypeName, getDemoDistrictName
} from '@/lib/demo-data'
import { useCrimeSightStore } from '@/lib/store'

const SUBTABS = ['Crime Types', 'Districts', 'Time of Day', 'Monthly'] as const

const CHART_COLORS = ['#10b981', '#22d3ee', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316']

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div className="bg-[#0f172a] border border-emerald-500/20 rounded-lg px-3 py-2 text-xs shadow-xl shadow-[0_0_15px_rgba(16,185,129,0.1)]">
      <p className="text-slate-300 font-medium mb-1">{label}</p>
      {payload.map((p: any, i: number) => (
        <p key={i} className="text-slate-400">
          <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ background: p.color }} />
          {p.name}: <span className="text-white font-medium">{p.value}</span>
        </p>
      ))}
    </div>
  )
}

function StatCard({ icon: Icon, label, value, color, glowClass }: { icon: any; label: string; value: string; color: string; glowClass: string }) {
  return (
    <div className={`glass-card p-4 flex items-center gap-3 ${glowClass}`}>
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="size-4 text-white" />
      </div>
      <div>
        <p className="text-[10px] text-slate-500 uppercase tracking-wider font-medium">{label}</p>
        <p className="text-sm font-bold text-white">{value}</p>
      </div>
    </div>
  )
}

export default function TrendsTab() {
  const [activeSub, setActiveSub] = useState<number>(0)
  const { dateFrom, dateTo, setDateRange, clearDateRange } = useCrimeSightStore()

  // Filter cases by date range
  const filteredCases = useMemo(() => {
    let cases = DEMO_CASES
    if (dateFrom) {
      cases = cases.filter(c => (c.complaint_datetime || '').split(' ')[0] >= dateFrom)
    }
    if (dateTo) {
      cases = cases.filter(c => (c.complaint_datetime || '').split(' ')[0] <= dateTo)
    }
    return cases
  }, [dateFrom, dateTo])

  const hasDateFilter = !!(dateFrom || dateTo)

  const crimeTypeData = useMemo(() => {
    const counts: Record<string, number> = {}
    filteredCases.forEach(c => { counts[c.crime_type_rowid] = (counts[c.crime_type_rowid] || 0) + 1 })
    return Object.entries(counts)
      .map(([rowid, count]) => ({ name: getDemoCrimeTypeName(rowid), count }))
      .sort((a, b) => b.count - a.count)
  }, [filteredCases])

  const districtData = useMemo(() => {
    const counts: Record<string, { total: number; active: number; critical: number }> = {}
    filteredCases.forEach(c => {
      if (!counts[c.district_rowid]) counts[c.district_rowid] = { total: 0, active: 0, critical: 0 }
      counts[c.district_rowid].total++
      if (c.case_status === 'Under Investigation' || c.case_status === 'Open') counts[c.district_rowid].active++
      if (c.case_priority === 'Critical' || c.case_priority === 'High') counts[c.district_rowid].critical++
    })
    return Object.entries(counts)
      .map(([rowid, d]) => ({ name: getDemoDistrictName(rowid), ...d }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 12)
  }, [filteredCases])

  const hourlyData = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => ({ hour: `${String(i).padStart(2, '0')}:00`, count: 0 }))
    filteredCases.forEach(c => {
      const h = parseInt(c.occurrence_datetime?.split(' ')[1]?.split(':')[0] || '12')
      if (h >= 0 && h < 24) hours[h].count++
    })
    return hours
  }, [filteredCases])

  const monthlyData = useMemo(() => {
    const months: Record<string, number> = {}
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    filteredCases.forEach(c => {
      const m = parseInt(c.complaint_datetime?.split('-')[1] || '1')
      const key = monthNames[m - 1] || 'Jan'
      months[key] = (months[key] || 0) + 1
    })
    return monthNames.map(m => ({ month: m, cases: months[m] || 0 }))
  }, [filteredCases])

  const stats = useMemo(() => {
    const peakHour = hourlyData.reduce((max, h) => h.count > max.count ? h : max, hourlyData[0])
    const topType = crimeTypeData[0]
    const topDistrict = districtData[0]
    const avgMonthly = Math.round(filteredCases.length / 12)
    return { peakHour: `${peakHour.hour}`, topType: topType?.name || 'N/A', topDistrict: topDistrict?.name || 'N/A', avgMonthly }
  }, [filteredCases, hourlyData, crimeTypeData, districtData])

  return (
    <div>
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <TrendingUp className="size-4 text-emerald-400 neon-text-emerald" />
          <h2 className="text-[13px] font-semibold text-slate-300 tracking-[0.12em] uppercase">
            Crime Analytics
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {hasDateFilter && (
            <span className="text-[9px] text-emerald-400 font-medium">{filteredCases.length} cases in range</span>
          )}
          <button
            onClick={clearDateRange}
            className={`text-[9px] px-2 py-0.5 rounded transition-colors ${hasDateFilter ? 'text-amber-400 hover:bg-amber-500/10' : 'text-slate-600 hover:text-slate-400'}`}
          >
            {hasDateFilter ? 'Clear Filter' : 'All Time'}
          </button>
        </div>
      </div>

      {/* Date Range Picker */}
      <div className="flex items-center gap-2 mb-4 flex-wrap">
        <div className="flex items-center gap-1.5">
          <Calendar className="size-3 text-slate-500" />
          <input
            type="date"
            value={dateFrom}
            onChange={e => setDateRange(e.target.value, dateTo)}
            className="h-7 px-2 text-[10px] bg-white/5 border border-white/10 rounded text-slate-300 outline-none focus:border-emerald-500/50 focus:shadow-[0_0_8px_rgba(16,185,129,0.15)] [color-scheme:dark]"
          />
          <span className="text-[10px] text-slate-600">to</span>
          <input
            type="date"
            value={dateTo}
            onChange={e => setDateRange(dateFrom, e.target.value)}
            className="h-7 px-2 text-[10px] bg-white/5 border border-white/10 rounded text-slate-300 outline-none focus:border-emerald-500/50 focus:shadow-[0_0_8px_rgba(16,185,129,0.15)] [color-scheme:dark]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard icon={Clock} label="Peak Hour" value={stats.peakHour} color="bg-red-500/20" glowClass="cyber-pulse-red" />
        <StatCard icon={ShieldAlert} label="Top Crime" value={stats.topType} color="bg-amber-500/20" glowClass="cyber-pulse-amber" />
        <StatCard icon={MapPin} label="Top District" value={stats.topDistrict} color="bg-emerald-500/20" glowClass="cyber-pulse-emerald" />
        <StatCard icon={TrendingUp} label="Avg/Month" value={String(stats.avgMonthly)} color="bg-cyan-500/20" glowClass="neon-box-cyan" />
      </div>

      <div className="flex gap-1 mb-4">
        {SUBTABS.map((label, i) => (
          <button
            key={label}
            onClick={() => setActiveSub(i)}
            className={`px-3 py-1.5 text-[11px] font-medium rounded-md transition-all ${
              activeSub === i ? 'neon-tab-active' : 'text-slate-500 hover:text-emerald-300 hover:bg-emerald-500/5'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <motion.div key={activeSub} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
        {activeSub === 0 && (
          <div className="chart-container">
            <h3 className="text-xs font-semibold text-emerald-400/90 neon-text-emerald mb-4">Crime Type Distribution</h3>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={crimeTypeData} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis dataKey="name" type="category" width={120} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar dataKey="count" name="Cases" radius={[0, 4, 4, 0]} barSize={20}>
                  {crimeTypeData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {activeSub === 1 && (
          <div className="chart-container">
            <h3 className="text-xs font-semibold text-emerald-400/90 neon-text-emerald mb-4">District Comparison — Top 12</h3>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={districtData} margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 10 }} angle={-35} textAnchor="end" height={80} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar dataKey="total" name="Total" fill="#10b981" radius={[4, 4, 0, 0]} barSize={16} />
                <Bar dataKey="active" name="Active" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={16} />
                <Bar dataKey="critical" name="Critical" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {activeSub === 2 && (
          <div className="chart-container">
            <h3 className="text-xs font-semibold text-emerald-400/90 neon-text-emerald mb-4">24-Hour Crime Frequency Pattern</h3>
            <ResponsiveContainer width="100%" height={350}>
              <AreaChart data={hourlyData} margin={{ left: 10, right: 20 }}>
                <defs>
                  <linearGradient id="hourGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.5} />
                    <stop offset="40%" stopColor="#10b981" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="hour" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="count" name="Cases" stroke="#22d3ee" fill="url(#hourGrad)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {activeSub === 3 && (
          <div className="chart-container">
            <h3 className="text-xs font-semibold text-emerald-400/90 neon-text-emerald mb-4">Monthly Case Registration Trend</h3>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={monthlyData} margin={{ left: 10, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="cases" name="Cases" stroke="#10b981" strokeWidth={6} strokeOpacity={0.15} dot={false} />
                <Line type="monotone" dataKey="cases" name="Cases" stroke="#10b981" strokeWidth={2.5} dot={{ fill: '#10b981', r: 4.5, strokeWidth: 0, style: { filter: 'drop-shadow(0 0 3px rgba(16,185,129,0.5))' } }} activeDot={{ r: 7, fill: '#34d399', stroke: '#10b981', strokeWidth: 2 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </motion.div>
    </div>
  )
}