'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FileText, Plus } from 'lucide-react'
import { motion } from 'framer-motion'

type Priority = 'High' | 'Medium' | 'Low'
type Status = 'Active' | 'Under Investigation' | 'Chargesheeted' | 'Closed'

interface CaseRow {
  firNumber: string
  crimeType: string
  district: string
  status: Status
  date: string
  priority: Priority
}

const mockCases: CaseRow[] = [
  { firNumber: 'FIR/2025/BLR/0847', crimeType: 'Theft', district: 'Bengaluru Urban', status: 'Active', date: '2025-06-12', priority: 'High' },
  { firNumber: 'FIR/2025/MYS/0312', crimeType: 'Robbery', district: 'Mysuru', status: 'Under Investigation', date: '2025-06-11', priority: 'High' },
  { firNumber: 'FIR/2025/BLR/0846', crimeType: 'Cyber Crime', district: 'Bengaluru Urban', status: 'Active', date: '2025-06-10', priority: 'Medium' },
  { firNumber: 'FIR/2025/HBL/0198', crimeType: 'Assault', district: 'Hubli-Dharwad', status: 'Chargesheeted', date: '2025-06-09', priority: 'Medium' },
  { firNumber: 'FIR/2025/MNG/0087', crimeType: 'Fraud', district: 'Mangaluru', status: 'Under Investigation', date: '2025-06-08', priority: 'Low' },
  { firNumber: 'FIR/2025/BLR/0845', crimeType: 'Vehicle Theft', district: 'Bengaluru Urban', status: 'Active', date: '2025-06-07', priority: 'Medium' },
  { firNumber: 'FIR/2025/BDV/0045', crimeType: 'Burglary', district: 'Belagavi', status: 'Closed', date: '2025-06-06', priority: 'Low' },
  { firNumber: 'FIR/2025/GUL/0067', crimeType: 'Chain Snatching', district: 'Gulbarga', status: 'Under Investigation', date: '2025-06-05', priority: 'High' },
  { firNumber: 'FIR/2025/SHM/0023', crimeType: 'Murder', district: 'Shivamogga', status: 'Active', date: '2025-06-04', priority: 'High' },
  { firNumber: 'FIR/2025/TKM/0089', crimeType: 'Theft', district: 'Tumakuru', status: 'Chargesheeted', date: '2025-06-03', priority: 'Low' },
]

const statusStyles: Record<Status, string> = {
  'Active': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'Under Investigation': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'Chargesheeted': 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30',
  'Closed': 'bg-slate-500/15 text-slate-400 border-slate-500/30',
}

const priorityStyles: Record<Priority, string> = {
  'High': 'text-red-400',
  'Medium': 'text-amber-400',
  'Low': 'text-slate-400',
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, x: -8 },
  visible: { opacity: 1, x: 0, transition: { duration: 0.3, ease: 'easeOut' } },
}

export default function CasesTab() {
  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="h-full flex flex-col gap-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-slate-200">Case Operations</h3>
          <Badge variant="outline" className="text-[10px] text-slate-400 border-slate-600">
            {mockCases.length} cases
          </Badge>
        </div>
        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-500 text-white gap-1.5">
          <Plus className="size-3.5" />
          Register New FIR
        </Button>
      </div>

      <Card className="flex-1 bg-slate-900/80 border-slate-700/50 overflow-hidden">
        <CardContent className="p-0 h-full">
          <div className="h-full overflow-auto custom-scrollbar">
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700/50 hover:bg-transparent">
                  <TableHead className="text-slate-400 font-medium text-xs">FIR Number</TableHead>
                  <TableHead className="text-slate-400 font-medium text-xs">Crime Type</TableHead>
                  <TableHead className="text-slate-400 font-medium text-xs">District</TableHead>
                  <TableHead className="text-slate-400 font-medium text-xs">Status</TableHead>
                  <TableHead className="text-slate-400 font-medium text-xs">Date</TableHead>
                  <TableHead className="text-slate-400 font-medium text-xs">Priority</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockCases.map((c) => (
                  <motion.tr
                    key={c.firNumber}
                    variants={itemVariants}
                    className="border-slate-800/50 hover:bg-slate-800/30 transition-colors cursor-pointer"
                  >
                    <TableCell className="font-mono text-xs text-emerald-400/80">
                      {c.firNumber}
                    </TableCell>
                    <TableCell className="text-sm text-slate-300">{c.crimeType}</TableCell>
                    <TableCell className="text-sm text-slate-400">{c.district}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`text-[11px] ${statusStyles[c.status]}`}
                      >
                        {c.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{c.date}</TableCell>
                    <TableCell className={`text-xs font-semibold ${priorityStyles[c.priority]}`}>
                      {c.priority}
                    </TableCell>
                  </motion.tr>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}