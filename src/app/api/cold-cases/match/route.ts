import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { getDistricts, getCrimeTypes, parseDatetime } from '@/lib/dal'

// ─── Types ────────────────────────────────────────────────────────────────

interface CaseBrief {
  ROWID: string
  fir_number: string
  crime_type_rowid: string
  district_rowid: string
  complaint_datetime: string
  occurrence_datetime: string
  case_status: string
  place_of_occurrence: string
  case_priority: string
}

interface MatchPair {
  coldCase: {
    fir: string
    crimeType: string
    district: string
    date: string
    status: string
    place: string
    rowid: string
    priority: string
    ageMonths: number
  }
  newCase: {
    fir: string
    crimeType: string
    district: string
    date: string
    status: string
    place: string
    rowid: string
    priority: string
  }
  matchScore: number
  matchScorePercent: number
  reasons: string[]
  recommendation: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────

function monthsBetween(a: Date, b: Date): number {
  const months =
    (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth())
  return months
}

function substringMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false
  const al = a.toLowerCase().trim()
  const bl = b.toLowerCase().trim()
  if (al === bl) return true
  // Check if one contains the other (with min 4 chars of common substring)
  if (al.includes(bl) || bl.includes(al)) {
    const shorter = al.length < bl.length ? al : bl
    return shorter.length >= 4
  }
  return false
}

function getRecommendation(scorePercent: number): string {
  if (scorePercent >= 75) return 'High confidence match — Assign same investigation team'
  if (scorePercent >= 50) return 'Moderate match — Review patterns and assign for cross-reference'
  if (scorePercent >= 25) return 'Low confidence match — Flag for periodic review'
  return 'Weak match — Maintain in watch list'
}

// ─── GET Handler ──────────────────────────────────────────────────────────

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl
    const districtFilter = searchParams.get('district') || undefined
    const crimeTypeFilter = searchParams.get('crimeType') || undefined
    const minScore = parseInt(searchParams.get('minScore') || '0', 10)
    const limit = Math.min(parseInt(searchParams.get('limit') || '20', 10), 100)

    const now = new Date()
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1)
    const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1)

    // ── 1. Fetch cold cases (Open / Under Investigation, older than 6 months) ──
    const coldCaseRows = await db.caseMaster.findMany({
      where: {
        case_status: { in: ['Open', 'Under Investigation'] },
      },
      select: {
        ROWID: true,
        fir_number: true,
        crime_type_rowid: true,
        district_rowid: true,
        complaint_datetime: true,
        occurrence_datetime: true,
        case_status: true,
        place_of_occurrence: true,
        case_priority: true,
      },
    })

    // Filter cold cases by date and optional filters
    const coldCases = coldCaseRows.filter((c) => {
      const dt = parseDatetime(c.complaint_datetime)
      if (!dt || dt >= sixMonthsAgo) return false
      if (districtFilter && c.district_rowid !== districtFilter) return false
      if (crimeTypeFilter && c.crime_type_rowid !== crimeTypeFilter) return false
      return true
    })

    // ── 2. Fetch recent active cases (last 3 months) ──
    const recentCaseRows = await db.caseMaster.findMany({
      where: {
        case_status: { in: ['Open', 'Under Investigation', 'Charge Sheet Filed'] },
      },
      select: {
        ROWID: true,
        fir_number: true,
        crime_type_rowid: true,
        district_rowid: true,
        complaint_datetime: true,
        occurrence_datetime: true,
        case_status: true,
        place_of_occurrence: true,
        case_priority: true,
      },
    })

    const recentCases = recentCaseRows.filter((c) => {
      const dt = parseDatetime(c.complaint_datetime)
      if (!dt || dt < threeMonthsAgo || dt > now) return false
      if (districtFilter && c.district_rowid !== districtFilter) return false
      if (crimeTypeFilter && c.crime_type_rowid !== crimeTypeFilter) return false
      return true
    })

    // ── 3. Fetch related sub-entities in bulk ──
    const coldIds = coldCases.map((c) => c.ROWID)
    const recentIds = recentCases.map((c) => c.ROWID)
    const allCaseIds = [...coldIds, ...recentIds]

    const [suspects, vehicles, properties, districts, crimeTypes] = await Promise.all([
      db.suspect.findMany({
        where: { case_rowid: { in: allCaseIds } },
        select: { case_rowid: true, suspect_name: true },
      }),
      db.vehicle.findMany({
        where: { case_rowid: { in: allCaseIds } },
        select: { case_rowid: true, vehicle_number: true },
      }),
      db.property.findMany({
        where: { case_rowid: { in: allCaseIds } },
        select: { case_rowid: true, property_type: true },
      }),
      getDistricts(),
      getCrimeTypes(),
    ])

    // Build lookup maps: case_rowid -> [...names/numbers/types]
    const suspectMap = new Map<string, Set<string>>()
    for (const s of suspects) {
      if (!suspectMap.has(s.case_rowid)) suspectMap.set(s.case_rowid, new Set())
      suspectMap.get(s.case_rowid)!.add(s.suspect_name.toLowerCase().trim())
    }

    const vehicleMap = new Map<string, Set<string>>()
    for (const v of vehicles) {
      if (!vehicleMap.has(v.case_rowid)) vehicleMap.set(v.case_rowid, new Set())
      vehicleMap.get(v.case_rowid)!.add(v.vehicle_number.toUpperCase().trim())
    }

    const propertyMap = new Map<string, Set<string>>()
    for (const p of properties) {
      if (!propertyMap.has(p.case_rowid)) propertyMap.set(p.case_rowid, new Set())
      propertyMap.get(p.case_rowid)!.add(p.property_type.toLowerCase().trim())
    }

    // ── 4. Score matches ──
    const MAX_SCORE = 21 // 2+3+4+5+5+2
    const allMatches: MatchPair[] = []

    for (const cold of coldCases) {
      const coldSuspects = suspectMap.get(cold.ROWID) || new Set()
      const coldVehicles = vehicleMap.get(cold.ROWID) || new Set()
      const coldProperties = propertyMap.get(cold.ROWID) || new Set()
      const coldDate = parseDatetime(cold.complaint_datetime)!

      for (const recent of recentCases) {
        if (cold.ROWID === recent.ROWID) continue

        let score = 0
        const reasons: string[] = []

        // Same crime type (+2)
        if (cold.crime_type_rowid === recent.crime_type_rowid) {
          score += 2
          const ctName = crimeTypes.get(cold.crime_type_rowid)?.crime_type_name ?? 'Unknown'
          reasons.push(`Same crime type: ${ctName}`)
        }

        // Same district (+3)
        if (cold.district_rowid === recent.district_rowid) {
          score += 3
          const dName = districts.get(cold.district_rowid)?.district_name ?? 'Unknown'
          reasons.push(`Same district: ${dName}`)
        }

        // Same place of occurrence (substring match, +4)
        if (substringMatch(cold.place_of_occurrence, recent.place_of_occurrence)) {
          score += 4
          reasons.push(`Similar location: ${cold.place_of_occurrence || 'Unknown'}`)
        }

        // Shared suspect names (+5)
        const recentSuspects = suspectMap.get(recent.ROWID) || new Set()
        for (const name of coldSuspects) {
          if (recentSuspects.has(name)) {
            score += 5
            // Capitalize first letter for display
            const displayName = name.charAt(0).toUpperCase() + name.slice(1)
            reasons.push(`Shared suspect: ${displayName}`)
            break // Only count once
          }
        }

        // Shared vehicle numbers (+5)
        const recentVehicles = vehicleMap.get(recent.ROWID) || new Set()
        for (const vn of coldVehicles) {
          if (recentVehicles.has(vn)) {
            score += 5
            reasons.push(`Shared vehicle: ${vn}`)
            break
          }
        }

        // Similar property types (+2)
        const recentProperties = propertyMap.get(recent.ROWID) || new Set()
        for (const pt of coldProperties) {
          if (recentProperties.has(pt)) {
            score += 2
            const displayName = pt.charAt(0).toUpperCase() + pt.slice(1)
            reasons.push(`Similar property type: ${displayName}`)
            break
          }
        }

        if (score === 0) continue

        const scorePercent = Math.round((score / MAX_SCORE) * 100)
        if (scorePercent < minScore) continue

        const ageMonths = monthsBetween(coldDate, now)

        allMatches.push({
          coldCase: {
            fir: cold.fir_number,
            crimeType: crimeTypes.get(cold.crime_type_rowid)?.crime_type_name ?? 'Unknown',
            district: districts.get(cold.district_rowid)?.district_name ?? 'Unknown',
            date: cold.complaint_datetime,
            status: cold.case_status,
            place: cold.place_of_occurrence || 'N/A',
            rowid: cold.ROWID,
            priority: cold.case_priority || 'Medium',
            ageMonths,
          },
          newCase: {
            fir: recent.fir_number,
            crimeType: crimeTypes.get(recent.crime_type_rowid)?.crime_type_name ?? 'Unknown',
            district: districts.get(recent.district_rowid)?.district_name ?? 'Unknown',
            date: recent.complaint_datetime,
            status: recent.case_status,
            place: recent.place_of_occurrence || 'N/A',
            rowid: recent.ROWID,
            priority: recent.case_priority || 'Medium',
          },
          matchScore: score,
          matchScorePercent: scorePercent,
          reasons,
          recommendation: getRecommendation(scorePercent),
        })
      }
    }

    // Sort by score descending, take top matches
    allMatches.sort((a, b) => b.matchScore - a.matchScore || b.matchScorePercent - a.matchScorePercent)
    const matches = allMatches.slice(0, limit)

    const highConfidence = matches.filter((m) => m.matchScorePercent >= 75).length
    const avgScore =
      matches.length > 0
        ? Math.round(matches.reduce((sum, m) => sum + m.matchScorePercent, 0) / matches.length)
        : 0

    return NextResponse.json({
      summary: {
        totalColdCases: coldCases.length,
        totalMatches: matches.length,
        highConfidenceMatches: highConfidence,
        avgMatchScore: avgScore,
      },
      matches,
    })
  } catch (error) {
    console.error('[Cold Cases Match API]', error)
    return NextResponse.json(
      { error: 'Failed to compute cold case matches', summary: { totalColdCases: 0, totalMatches: 0, highConfidenceMatches: 0, avgMatchScore: 0 }, matches: [] },
      { status: 500 }
    )
  }
}