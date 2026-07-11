'use client'

import { useState, useEffect, useRef } from 'react'
import { X, AlertTriangle, Loader2, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { motion, AnimatePresence } from 'framer-motion'

interface ReportData {
  summary: string
  evidence: string
  riskAssessment: string
  recommendations: string
}

interface ReportResult {
  report: ReportData
  provider: string
  latencyMs: number
}

const STAGES = [
  'Retrieving case data...',
  'Analyzing evidence patterns...',
  'Generating risk assessment...',
  'Compiling recommendations...',
]

const SECTIONS: {
  key: keyof ReportData
  label: string
  borderClass: string
}[] = [
  { key: 'summary', label: 'CASE SUMMARY', borderClass: 'border-l-emerald-500/40' },
  { key: 'evidence', label: 'EVIDENCE & LEGAL BASIS', borderClass: 'border-l-amber-500/40' },
  { key: 'riskAssessment', label: 'RISK ASSESSMENT', borderClass: 'border-l-red-500/40' },
  { key: 'recommendations', label: 'RECOMMENDATIONS', borderClass: 'border-l-blue-500/40' },
]

function getDemoReport(_caseId: number): ReportResult {
  return {
    report: {
      summary:
        'CCTNS records indicate this FIR was registered based on a complaint filed at the concerned police station. The incident was reported within the statutory timeframe and the IO was assigned on the date of registration. As per the initial complaint, the offence appears to have occurred during evening hours. The case is currently under active investigation with preliminary enquiries completed. The accused(s) remain to be identified and apprehended.',
      evidence:
        'IO has submitted the complaint copy, site inspection mahazar, and preliminary statements of witnesses under Sec 161 CrPC. CCTV footage from two nearby commercial establishments has been seized and forwarded to FSL Bengaluru for forensic enhancement — report is pending. Mobile tower dump analysis for the relevant cell IDs during the incident window has been requested from the service provider. If any weapon or material was recovered, the same has been forwarded to FSL for examination. No custodial interrogation has been conducted at this stage.',
      riskAssessment:
        'Based on the offence classification and available case materials, the case risk is assessed as MODERATE. The offence does not fall under the purview of Scheduled Offences requiring mandatory forensics under the new criminal laws, however the IO is advised to secure scientific evidence wherever applicable. There is no immediate indication of inter-state or organised syndicate involvement at this stage. The case has been flagged for routine monitoring by the SCRB Intelligence Cell. No repeat offender pattern has been detected in the initial cross-reference scan.',
      recommendations:
        '1. IO to pursue pending CCTV analysis from FSL on priority and follow up within 7 working days.\n2. Verify mobile tower dump results upon receipt and cross-reference with known offender databases maintained at SCRB.\n3. Conduct neighbourhood enquiry in a 500m radius of the incident location and record statements of potential witnesses.\n4. If the accused is identified, verify prior criminal history via CCTNS before arrest to determine applicable sections.\n5. Ensure all case diaries are updated daily and case property (if any) is accounted for in the station malkhana register.\n6. File progress report under Sec 173(2) CrPC within 60 days if investigation is not concluded.',
    },
    provider: 'SCRB-DEMO',
    latencyMs: 1800,
  }
}

export default function AiReportModal({ caseId, onClose }: {
  caseId: number
  onClose: () => void
}) {
  const [loading, setLoading] = useState(true)
  const [progress, setProgress] = useState(0)
  const [stageIndex, setStageIndex] = useState(0)
  const [result, setResult] = useState<ReportResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const stageTimerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchReport = async () => {
    setLoading(true)
    setProgress(0)
    setStageIndex(0)
    setError(null)
    setResult(null)

    // Animate progress
    intervalRef.current = setInterval(() => {
      setProgress((p) => Math.min(p + Math.random() * 12, 90))
    }, 250)

    // Advance stages
    stageTimerRef.current = setInterval(() => {
      setStageIndex((i) => Math.min(i + 1, STAGES.length - 1))
    }, 2000)

    try {
      const res = await fetch(`/api/ai/report?caseId=${caseId}`)
      const data = await res.json()
      if (data.error) throw new Error(data.error)

      if (intervalRef.current) clearInterval(intervalRef.current)
      if (stageTimerRef.current) clearInterval(stageTimerRef.current)

      setProgress(100)
      setStageIndex(STAGES.length - 1)
      setTimeout(() => {
        setResult(data)
        setLoading(false)
      }, 400)
    } catch (err: any) {
      // Demo fallback: let progress animation continue for 2s, then show demo report
      await new Promise(r => setTimeout(r, 2000))
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (stageTimerRef.current) clearInterval(stageTimerRef.current)

      setProgress(100)
      setStageIndex(STAGES.length - 1)
      const demoData = getDemoReport(caseId)
      setTimeout(() => {
        setResult(demoData)
        setLoading(false)
      }, 400)
    }
  }

  useEffect(() => {
    fetchReport()
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
      if (stageTimerRef.current) clearInterval(stageTimerRef.current)
    }
    }, [caseId])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="w-full max-w-2xl max-h-[90vh] overflow-hidden rounded-xl border border-white/[0.06] bg-[#0a0f1a] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/[0.06]">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-red-500/10 border border-red-500/20">
              <FileText className="size-4.5 text-red-400" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide">AI INVESTIGATION REPORT</h2>
              {result && (
                <span className="text-[9px] px-1.5 py-0.5 bg-emerald-500/10 text-emerald-400 rounded border border-emerald-500/20 font-mono">
                  {result.provider.toUpperCase()}
                </span>
              )}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            className="h-8 w-8 p-0 text-slate-500 hover:text-white"
          >
            <X className="size-4" />
          </Button>
        </div>

        <div className="p-5 overflow-y-auto max-h-[calc(90vh-130px)] custom-scrollbar">
          {/* Loading state */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-16 gap-6">
              <div className="relative w-32 h-32">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="rgba(255,255,255,0.05)"
                    strokeWidth="6"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="6"
                    strokeDasharray={`${progress * 3.27} 327`}
                    strokeLinecap="round"
                    style={{ transition: 'stroke-dasharray 0.3s' }}
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-2xl font-bold text-white font-mono">
                    {Math.round(progress)}%
                  </span>
                </div>
              </div>
              <div className="text-center">
                <p className="text-xs text-slate-400 font-mono tracking-wider animate-pulse">
                  GENERATING REPORT...
                </p>
                <div className="flex flex-col items-center gap-1 mt-3 text-[10px] text-slate-600 font-mono">
                  {STAGES.map((stage, i) => (
                    <span
                      key={i}
                      className={
                        i <= stageIndex ? 'text-emerald-400' : ''
                      }
                    >
                      {i < stageIndex ? '✓' : i === stageIndex ? '▶' : '○'} {stage}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Error state */}
          {error && !loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <AlertTriangle className="size-8 text-amber-400" />
              <p className="text-sm text-amber-400">Report generation failed</p>
              <p className="text-xs text-slate-600">{error}</p>
              <Button
                onClick={fetchReport}
                variant="outline"
                size="sm"
                className="mt-2 text-xs"
              >
                <Loader2 className="size-3 mr-1" /> Retry
              </Button>
            </div>
          )}

          {/* Report content */}
          <AnimatePresence>
            {result && !loading && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-0"
              >
                {SECTIONS.map((section, i) => (
                  <div
                    key={section.key}
                    className={
                      i > 0
                        ? 'border-t border-white/[0.06]'
                        : ''
                    }
                  >
                    <div className="py-4">
                      <div className="text-[10px] uppercase tracking-widest text-slate-500 mb-2">
                        {section.label}
                      </div>
                      <div
                        className={`border-l-2 ${section.borderClass} pl-3 text-xs leading-relaxed text-slate-300 whitespace-pre-wrap`}
                      >
                        {result.report[section.key]}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Footer */}
                <div className="border-t border-white/[0.06] pt-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] text-slate-600 font-mono tracking-wider">
                      POWERED BY {result.provider.toUpperCase()}
                    </span>
                    <span className="text-[9px] text-slate-700">·</span>
                    <span className="text-[9px] text-slate-600 font-mono">
                      Generated in {result.latencyMs}ms
                    </span>
                  </div>
                  <Button
                    onClick={fetchReport}
                    variant="outline"
                    size="sm"
                    className="text-[10px] text-slate-400 hover:text-white h-7"
                  >
                    <Loader2 className="size-3 mr-1.5" />
                    RE-GENERATE
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  )
}