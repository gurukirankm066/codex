'use client'

import { useEffect, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users, AlertTriangle, FileText, Link2, Search,
  Shield, User, MapPin, ChevronRight,
  Swords, GitBranch, ArrowRight, Eye,
  TriangleAlert, Fingerprint, Network
} from 'lucide-react'

// ── Types ───────────────────────────────────────────────────────────────────

interface OffenderCase {
  fir: string
  crimeType: string
  district: string
  status: string
  priority?: string
  place?: string
}

interface MultiCaseOffender {
  name: string; age: string; gender: string; occupation: string
  address: string; caseCount: number; cases: OffenderCase[]
}

interface FlaggedOffender {
  name: string; age: string; gender: string; occupation: string
  address: string; caseCount: number; cases: OffenderCase[]
}

interface CrimeCluster {
  crimeType: string; suspectCount: number; caseCount: number
  topSuspects: string[]
}

interface CrossDistrictSuspect {
  name: string; districts: string[]; districtCount: number
}

interface NetworkData {
  stats: { totalSuspects: number; uniqueSuspectNames: number; totalCasesLinked: number }
  multiCaseOffenders: MultiCaseOffender[]
  flaggedOffenders: FlaggedOffender[]
  clusters: CrimeCluster[]
  crossDistrictSuspects: CrossDistrictSuspect[]
}

// ── Color Maps ──────────────────────────────────────────────────────────────

const crimeTypeColor: Record<string, string> = {
  'Theft': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Robbery': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Murder': 'bg-red-600/20 text-red-500 border-red-600/30',
  'Assault': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  'Burglary': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Fraud': 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30',
  'Cyber Crime': 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30',
  'Cheating': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  'Kidnapping': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  'Narcotics': 'bg-green-500/20 text-green-400 border-green-500/30',
  'Rape': 'bg-pink-600/20 text-pink-500 border-pink-600/30',
  'Accident': 'bg-sky-500/20 text-sky-400 border-sky-500/30',
  'Riots': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  'Extortion': 'bg-fuchsia-500/20 text-fuchsia-400 border-fuchsia-500/30',
  'Drug Offence': 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  'Traffic Offence': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Missing Person': 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  'Criminal Breach of Trust': 'bg-violet-500/20 text-violet-400 border-violet-500/30',
}

const crimeTypeDot: Record<string, string> = {
  'Theft': '#f59e0b', 'Robbery': '#ef4444', 'Murder': '#dc2626',
  'Assault': '#f97316', 'Burglary': '#a855f7', 'Fraud': '#6366f1',
  'Cyber Crime': '#06b6d4', 'Cheating': '#eab308', 'Kidnapping': '#e11d48',
  'Narcotics': '#22c55e', 'Rape': '#be123c', 'Accident': '#0ea5e9',
  'Riots': '#f43f5e', 'Extortion': '#d946ef', 'Drug Offence': '#10b981',
  'Traffic Offence': '#3b82f6', 'Missing Person': '#64748b',
  'Criminal Breach of Trust': '#8b5cf6',
}

const statusColor: Record<string, string> = {
  'Under Investigation': 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30',
  'Chargesheeted': 'bg-green-500/20 text-green-400 border-green-500/30',
  'Closed': 'bg-gray-500/20 text-gray-400 border-gray-500/30',
  'Pending': 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  'Transfer': 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  'Open': 'bg-sky-500/20 text-sky-400 border-sky-500/30',
}

// ── Mini Hub SVG ────────────────────────────────────────────────────────────

function MiniHub({ cases, offenderName, size = 80 }: { cases: OffenderCase[]; offenderName: string; size?: number }) {
  const count = Math.min(cases.length, 6)
  if (count === 0) return null
  const center = size / 2
  const orbitR = size * 0.32
  const nodeR = size * 0.1
  const caseR = size * 0.06

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="flex-shrink-0">
      <circle cx={center} cy={center} r={orbitR} fill="none" stroke="rgba(16,185,129,0.1)" strokeWidth="1" strokeDasharray="2 2" />
      {cases.slice(0, count).map((c, i) => {
        const angle = (2 * Math.PI * i) / count - Math.PI / 2
        const cx = center + orbitR * Math.cos(angle)
        const cy = center + orbitR * Math.sin(angle)
        return (
          <g key={i}>
            <line x1={center} y1={center} x2={cx} y2={cy} stroke="rgba(16,185,129,0.25)" strokeWidth="1" />
            <circle cx={cx} cy={cy} r={caseR} fill={crimeTypeDot[c.crimeType] || '#16a34a'} opacity={0.8} />
            <circle cx={cx} cy={cy} r={caseR} fill="none" stroke="white" strokeWidth="0.6" opacity={0.4} />
          </g>
        )
      })}
      <circle cx={center} cy={center} r={nodeR + 2} fill="rgba(239,68,68,0.12)" />
      <circle cx={center} cy={center} r={nodeR} fill="#ef4444" stroke="white" strokeWidth="1.2" />
      <text x={center} y={center + 1} textAnchor="middle" dominantBaseline="middle" fill="white" fontSize={size * 0.09} fontWeight="bold">
        {offenderName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()}
      </text>
    </svg>
  )
}

// ── Stat Card ───────────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, sub, color }: {
  icon: any; label: string; value: string | number; sub?: string; color: string
}) {
  return (
    <Card className="bg-card/80 border-border/50">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <div className="min-w-0">
          <p className="text-2xl font-bold text-foreground leading-tight">{value}</p>
          <p className="text-xs text-muted-foreground">{label}</p>
          {sub && <p className="text-[10px] text-muted-foreground/60 truncate">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

// ── Main Component ──────────────────────────────────────────────────────────

export default function NetworkTab() {
  const [data, setData] = useState<NetworkData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [selectedOffender, setSelectedOffender] = useState<MultiCaseOffender | FlaggedOffender | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  useEffect(() => {
    fetch('/api/network/repeat-offenders')
      .then(r => r.json())
      .then(d => {
        setData(d)
        setLoading(false)
      })
      .catch(err => {
        console.error('Network data load error:', err)
        setError('Failed to load network data')
        setLoading(false)
      })
  }, [])

  const openDetail = (offender: MultiCaseOffender | FlaggedOffender) => {
    setSelectedOffender(offender)
    setDetailOpen(true)
  }

  const filteredFlagged = (data?.flaggedOffenders || []).filter(o =>
    !search ||
    o.name.toLowerCase().includes(search.toLowerCase()) ||
    o.address?.toLowerCase().includes(search.toLowerCase()) ||
    o.occupation?.toLowerCase().includes(search.toLowerCase())
  )

  // ── Loading ──────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="space-y-4 p-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-red-400">{error || 'No data'}</p>
      </div>
    )
  }

  const { stats, multiCaseOffenders, flaggedOffenders, clusters, crossDistrictSuspects } = data

  return (
    <div className="space-y-4 p-4">
      {/* ── Stats Banner ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          icon={Fingerprint}
          label="Total Suspects"
          value={stats.totalSuspects}
          sub={`${stats.uniqueSuspectNames} unique identities`}
          color="bg-red-600"
        />
        <StatCard
          icon={Link2}
          label="Cases Linked"
          value={stats.totalCasesLinked}
          sub="With suspect records"
          color="bg-emerald-600"
        />
        <StatCard
          icon={TriangleAlert}
          label="Repeat Offenders"
          value={flaggedOffenders.length}
          sub={`${multiCaseOffenders.length} multi-case confirmed`}
          color="bg-amber-600"
        />
        <StatCard
          icon={Swords}
          label="Crime Networks"
          value={clusters.length}
          sub="Active crime-type clusters"
          color="bg-purple-600"
        />
      </div>

      {/* ── Main Content Tabs ────────────────────────────────────────────── */}
      <Tabs defaultValue="clusters" className="space-y-4">
        <TabsList className="bg-card/80 border border-border/50 p-1 h-auto flex-wrap">
          <TabsTrigger value="clusters" className="text-xs data-[state=active]:bg-emerald-600/20 data-[state=active]:text-emerald-400">
            <GitBranch className="w-3.5 h-3.5 mr-1.5" /> Crime Networks
          </TabsTrigger>
          <TabsTrigger value="offenders" className="text-xs data-[state=active]:bg-red-600/20 data-[state=active]:text-red-400">
            <AlertTriangle className="w-3.5 h-3.5 mr-1.5" /> Repeat Offenders ({flaggedOffenders.length})
          </TabsTrigger>
          <TabsTrigger value="multi" className="text-xs data-[state=active]:bg-amber-600/20 data-[state=active]:text-amber-400">
            <Network className="w-3.5 h-3.5 mr-1.5" /> Linked Cases ({multiCaseOffenders.length})
          </TabsTrigger>
          <TabsTrigger value="cross" className="text-xs data-[state=active]:bg-purple-600/20 data-[state=active]:text-purple-400">
            <MapPin className="w-3.5 h-3.5 mr-1.5" /> Cross-District
          </TabsTrigger>
        </TabsList>

        {/* ══════════════════════════════════════════════════════════════════
            TAB 1: CRIME TYPE CLUSTERS
            ══════════════════════════════════════════════════════════════════ */}
        <TabsContent value="clusters" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Suspects grouped by crime type. Larger clusters indicate organized criminal activity.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {clusters.map((cluster, idx) => (
              <motion.div
                key={cluster.crimeType}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, duration: 0.25 }}
              >
                <Card className="bg-card/80 border-border/50 hover:border-emerald-500/30 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{ backgroundColor: crimeTypeDot[cluster.crimeType] || '#16a34a' }}
                        />
                        <h3 className="text-sm font-bold text-foreground">{cluster.crimeType}</h3>
                      </div>
                      <Badge variant="outline" className="text-[10px] border-border/50">
                        #{idx + 1}
                      </Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mb-3">
                      <div className="bg-background/50 rounded-lg p-2.5 text-center">
                        <p className="text-lg font-bold text-foreground">{cluster.suspectCount}</p>
                        <p className="text-[10px] text-muted-foreground">Suspects</p>
                      </div>
                      <div className="bg-background/50 rounded-lg p-2.5 text-center">
                        <p className="text-lg font-bold text-foreground">{cluster.caseCount}</p>
                        <p className="text-[10px] text-muted-foreground">Cases</p>
                      </div>
                    </div>

                    {/* Suspect count bar */}
                    <div className="mb-3">
                      <div className="h-1.5 bg-border/30 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${(cluster.suspectCount / (clusters[0]?.suspectCount || 1)) * 100}%`,
                            backgroundColor: crimeTypeDot[cluster.crimeType] || '#16a34a',
                          }}
                        />
                      </div>
                    </div>

                    {/* Top suspects */}
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wide mb-1.5">Top Suspects</p>
                      <div className="flex flex-wrap gap-1">
                        {cluster.topSuspects.map((name, i) => (
                          <Badge key={i} variant="outline" className="text-[10px] py-0 px-1.5 border-border/40 bg-background/30">
                            {name}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        {/* ══════════════════════════════════════════════════════════════════
            TAB 2: REPEAT OFFENDERS (Flagged in DB)
            ══════════════════════════════════════════════════════════════════ */}
        <TabsContent value="offenders" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
            <div className="relative flex-1 w-full sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, address, occupation..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 bg-card/80 border-border/50"
              />
            </div>
            <p className="text-sm text-muted-foreground">
              Showing <span className="text-foreground font-semibold">{filteredFlagged.length}</span> flagged offenders
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[60vh] overflow-y-auto custom-scrollbar pr-1">
            <AnimatePresence mode="popLayout">
              {filteredFlagged.map((offender, idx) => (
                <motion.div
                  key={offender.name}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: Math.min(idx * 0.02, 0.5), duration: 0.2 }}
                >
                  <Card
                    className="bg-card/80 border-border/50 hover:border-red-500/30 transition-all cursor-pointer group"
                    onClick={() => openDetail(offender)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-red-500/15 border border-red-500/30 flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-red-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-foreground truncate">{offender.name}</p>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                            {offender.age && <span>{offender.age} yrs</span>}
                            {offender.gender && <span>· {offender.gender}</span>}
                            {offender.occupation && <span>· {offender.occupation}</span>}
                          </div>
                        </div>
                        <Badge className="bg-red-600/20 text-red-400 border-red-500/30 text-[10px] flex-shrink-0">
                          FLAGGED
                        </Badge>
                      </div>

                      {offender.cases[0] && (
                        <div className="mt-3 flex items-center gap-2 text-xs bg-background/40 rounded-lg px-3 py-2">
                          <FileText className="w-3 h-3 text-emerald-500 flex-shrink-0" />
                          <code className="font-mono text-foreground/80">{offender.cases[0].fir}</code>
                          <ArrowRight className="w-2.5 h-2.5 text-muted-foreground/40 flex-shrink-0" />
                          <Badge className={`text-[10px] px-1.5 py-0 border ${crimeTypeColor[offender.cases[0].crimeType] || 'bg-gray-500/20 text-gray-400'}`}>
                            {offender.cases[0].crimeType}
                          </Badge>
                          <span className="text-muted-foreground/60 truncate ml-auto flex-shrink-0">
                            {offender.cases[0].district}
                          </span>
                        </div>
                      )}

                      {offender.address && (
                        <p className="mt-2 text-[11px] text-muted-foreground/50 truncate flex items-center gap-1">
                          <MapPin className="w-2.5 h-2.5 flex-shrink-0" />{offender.address}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </TabsContent>

        {/* ══════════════════════════════════════════════════════════════════
            TAB 3: MULTI-CASE LINKED OFFENDERS
            ══════════════════════════════════════════════════════════════════ */}
        <TabsContent value="multi" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Suspects linked to <strong>multiple cases</strong> — confirmed repeat offenders across the database.
          </p>

          {multiCaseOffenders.length === 0 ? (
            <Card className="bg-card/50 border-border/30">
              <CardContent className="p-8 text-center">
                <Shield className="w-10 h-10 text-emerald-500/50 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No multi-case repeat offenders detected in current data.</p>
                <p className="text-xs text-muted-foreground/60 mt-1">Check the &ldquo;Repeat Offenders&rdquo; tab for flagged suspects.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {multiCaseOffenders.map((offender, idx) => (
                <motion.div
                  key={offender.name}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1, duration: 0.4 }}
                >
                  <Card
                    className="bg-card/80 border-amber-500/30 hover:border-amber-500/50 transition-all cursor-pointer group"
                    onClick={() => openDetail(offender)}
                  >
                    <CardHeader className="p-4 pb-2">
                      <div className="flex items-start gap-4">
                        <MiniHub cases={offender.cases} offenderName={offender.name} size={100} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <CardTitle className="text-base font-bold">{offender.name}</CardTitle>
                            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-[10px]">
                              MULTI-CASE
                            </Badge>
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                            {offender.age && <span>{offender.age} yrs</span>}
                            {offender.gender && <span>· {offender.gender}</span>}
                            {offender.occupation && <span>· {offender.occupation}</span>}
                          </div>
                          {offender.address && (
                            <p className="text-[11px] text-muted-foreground/50 mt-1 truncate flex items-center gap-1">
                              <MapPin className="w-2.5 h-2.5" />{offender.address}
                            </p>
                          )}
                          <div className="flex items-center gap-2 mt-2">
                            <Badge className="bg-red-600 text-white text-xs font-bold">
                              {offender.caseCount} cases
                            </Badge>
                            {crossDistrictSuspects.find(c => c.name === offender.name) && (
                              <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30 text-[10px]">
                                CROSS-DISTRICT
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </CardHeader>
                    <CardContent className="p-4 pt-0">
                      <div className="space-y-1.5">
                        {offender.cases.map((c, i) => (
                          <div key={i} className="flex items-center gap-2 text-xs bg-background/40 rounded-lg px-3 py-2">
                            <span className="text-[10px] text-muted-foreground w-4 text-center">#{i + 1}</span>
                            <code className="font-mono font-bold text-emerald-400">{c.fir}</code>
                            <ArrowRight className="w-2.5 h-2.5 text-muted-foreground/40 flex-shrink-0" />
                            <Badge className={`text-[10px] px-1.5 py-0 border ${crimeTypeColor[c.crimeType] || 'bg-gray-500/20 text-gray-400'}`}>
                              {c.crimeType}
                            </Badge>
                            <span className="text-muted-foreground/60 truncate ml-auto">{c.district}</span>
                            {c.status && (
                              <Badge className={`text-[10px] px-1.5 py-0 border flex-shrink-0 ${statusColor[c.status] || 'bg-gray-500/20 text-gray-400'}`}>
                                {c.status}
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ══════════════════════════════════════════════════════════════════
            TAB 4: CROSS-DISTRICT ACTIVITY
            ══════════════════════════════════════════════════════════════════ */}
        <TabsContent value="cross" className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Suspects operating across <strong>multiple districts</strong> — potential inter-district criminal networks.
          </p>

          {crossDistrictSuspects.length === 0 ? (
            <Card className="bg-card/50 border-border/30">
              <CardContent className="p-8 text-center">
                <MapPin className="w-10 h-10 text-purple-500/50 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">No cross-district activity detected in current data.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {crossDistrictSuspects.map((suspect, idx) => (
                <motion.div
                  key={suspect.name}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Card className="bg-card/80 border-purple-500/30">
                    <CardContent className="p-4">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-full bg-purple-500/15 border border-purple-500/30 flex items-center justify-center flex-shrink-0">
                          <User className="w-4 h-4 text-purple-400" />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm font-bold text-foreground">{suspect.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Active in <span className="text-purple-400 font-semibold">{suspect.districtCount} districts</span>
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5 justify-end">
                          {suspect.districts.map((d, i) => (
                            <Badge key={i} className="bg-purple-500/20 text-purple-400 border-purple-500/30 text-[10px]">
                              <MapPin className="w-2.5 h-2.5 mr-1" />{d}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      {/* Visual connection line between districts */}
                      {suspect.districts.length === 2 && (
                        <div className="mt-3 flex items-center gap-2 px-2">
                          <span className="text-xs text-purple-400 font-medium">{suspect.districts[0]}</span>
                          <div className="flex-1 h-px bg-gradient-to-r from-purple-500/50 to-purple-500/50 relative">
                            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background px-2">
                              <ArrowRight className="w-3 h-3 text-purple-400" />
                            </div>
                          </div>
                          <span className="text-xs text-purple-400 font-medium">{suspect.districts[1]}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* ── Detail Dialog ─────────────────────────────────────────────────── */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto bg-card border-border/50 custom-scrollbar">
          {selectedOffender && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-red-600 flex items-center justify-center flex-shrink-0">
                    <User className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <span className="text-lg font-bold">{selectedOffender.name}</span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge className="bg-red-600 text-white text-xs">{selectedOffender.caseCount} Case{selectedOffender.caseCount !== 1 ? 's' : ''}</Badge>
                      {selectedOffender.caseCount > 1 && (
                        <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs">MULTI-CASE</Badge>
                      )}
                    </div>
                  </div>
                </DialogTitle>
              </DialogHeader>

              {/* Info Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {selectedOffender.age && (
                  <div className="bg-background/50 rounded-lg p-2.5 text-center">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Age</p>
                    <p className="text-sm font-semibold">{selectedOffender.age} yrs</p>
                  </div>
                )}
                {selectedOffender.gender && (
                  <div className="bg-background/50 rounded-lg p-2.5 text-center">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Gender</p>
                    <p className="text-sm font-semibold">{selectedOffender.gender}</p>
                  </div>
                )}
                {selectedOffender.occupation && (
                  <div className="bg-background/50 rounded-lg p-2.5 text-center">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Occupation</p>
                    <p className="text-sm font-semibold">{selectedOffender.occupation}</p>
                  </div>
                )}
                {selectedOffender.address && (
                  <div className="bg-background/50 rounded-lg p-2.5 text-center col-span-2">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wide">Address</p>
                    <p className="text-sm font-semibold truncate">{selectedOffender.address}</p>
                  </div>
                )}
              </div>

              {/* Connected Cases */}
              <div>
                <h3 className="text-sm font-semibold text-foreground/80 mb-2 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-500" />
                  Linked Cases
                </h3>
                <div className="space-y-2">
                  {selectedOffender.cases.map((c, i) => (
                    <div key={i} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-background/50 rounded-lg p-3 border border-border/30">
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-[10px] text-muted-foreground w-5 text-center">#{i + 1}</span>
                        <code className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                          {c.fir}
                        </code>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 flex-1">
                        <Badge className={`text-[10px] px-1.5 py-0 border ${crimeTypeColor[c.crimeType] || 'bg-gray-500/20 text-gray-400'}`}>
                          {c.crimeType}
                        </Badge>
                        {c.district && (
                          <span className="text-xs text-muted-foreground flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {c.district}
                          </span>
                        )}
                        {c.status && (
                          <Badge className={`text-[10px] px-1.5 py-0 border ${statusColor[c.status] || 'bg-gray-500/20 text-gray-400'}`}>
                            {c.status}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Crime Profile */}
              {selectedOffender.cases.length > 1 && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground/80 mb-2 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-amber-500" /> Crime Profile
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {Object.entries(
                      selectedOffender.cases.reduce<Record<string, number>>((acc, c) => {
                        acc[c.crimeType] = (acc[c.crimeType] || 0) + 1
                        return acc
                      }, {})
                    ).sort(([, a], [, b]) => b - a).map(([type, count]) => (
                      <div key={type} className="bg-background/50 rounded-lg p-2.5 border border-border/30">
                        <Badge className={`text-[10px] px-1.5 py-0 border mb-1 ${crimeTypeColor[type] || 'bg-gray-500/20 text-gray-400'}`}>
                          {type}
                        </Badge>
                        <div className="flex items-center gap-1.5 mt-1">
                          <div className="flex-1 h-1.5 bg-border/30 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${(count / selectedOffender.cases.length) * 100}%` }} />
                          </div>
                          <span className="text-[10px] text-muted-foreground font-mono">{count}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}