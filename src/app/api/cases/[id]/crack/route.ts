import { db } from '@/lib/db'
import { NextResponse } from 'next/server'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    // 1. Fetch the target case
    const targetCase = await db.caseMaster.findUnique({ where: { ROWID: id } })
    if (!targetCase) return NextResponse.json({ error: 'Case not found' }, { status: 404 })

    // 2. Fetch all lookups
    const [districts, crimeTypes, units, employees] = await Promise.all([
      db.district.findMany({ select: { ROWID: true, district_name: true } }),
      db.crimeType.findMany({ select: { ROWID: true, crime_type_name: true } }),
      db.unit.findMany({ select: { ROWID: true, unit_name: true } }),
      db.employee.findMany({ select: { ROWID: true, full_name: true } }),
    ])
    const dMap = Object.fromEntries(districts.map(d => [d.ROWID, d.district_name]))
    const ctMap = Object.fromEntries(crimeTypes.map(c => [c.ROWID, c.crime_type_name]))
    const uMap = Object.fromEntries(units.map(u => [u.ROWID, u.unit_name]))
    const eMap = Object.fromEntries(employees.map(e => [e.ROWID, e.full_name]))

    // 3. Fetch suspects, vehicles, properties for target case
    const [targetSuspects, targetVehicles, targetProperties] = await Promise.all([
      db.suspect.findMany({ where: { case_rowid: id } }),
      db.vehicle.findMany({ where: { case_rowid: id } }),
      db.property.findMany({ where: { case_rowid: id } }),
    ])

    const targetDistrict = dMap[targetCase.district_rowid] || 'Unknown'
    const targetCrimeType = ctMap[targetCase.crime_type_rowid] || 'Unknown'

    // Extract time-of-day from occurrence_datetime
    let targetHour = null
    if (targetCase.occurrence_datetime) {
      const d = new Date(targetCase.occurrence_datetime.substring(0, 19).replace(' ', 'T'))
      if (!isNaN(d.getTime())) targetHour = d.getHours()
    }

    const leads: any[] = []

    // ═══ LEAD 1: Repeat suspects from similar cases ═══
    const similarCases = await db.caseMaster.findMany({
      where: {
        ROWID: { not: id },
        OR: [
          { crime_type_rowid: targetCase.crime_type_rowid },
          { district_rowid: targetCase.district_rowid },
        ],
      },
      take: 100,
    })

    const similarCaseIds = similarCases.map(c => c.ROWID)
    const similarSuspects = similarCaseIds.length > 0
      ? await db.suspect.findMany({ where: { case_rowid: { in: similarCaseIds } } })
      : []

    // Count how many similar cases each suspect appears in
    const suspectCaseCount = new Map<string, { suspect: any; cases: any[] }>()
    for (const s of similarSuspects) {
      const existing = suspectCaseCount.get(s.suspect_name) || { suspect: s, cases: [] }
      const caseInfo = similarCases.find(c => c.ROWID === s.case_rowid)
      if (caseInfo) existing.cases.push({
        fir: caseInfo.fir_number,
        crimeType: ctMap[caseInfo.crime_type_rowid],
        district: dMap[caseInfo.district_rowid],
        status: caseInfo.case_status,
      })
      suspectCaseCount.set(s.suspect_name, existing)
    }

    // Also check if target case suspects appear in other cases
    for (const ts of targetSuspects) {
      const otherCases = similarSuspects.filter(s => s.suspect_name === ts.suspect_name && s.case_rowid !== id)
      if (otherCases.length > 0) {
        const count = otherCases.length + 1 // +1 for the target case
        const confidence = Math.min(95, 60 + count * 10)
        const linkedCases = otherCases.map(s => {
          const c = similarCases.find(sc => sc.ROWID === s.case_rowid)
          return c ? { fir: c.fir_number, crimeType: ctMap[c.crime_type_rowid], district: dMap[c.district_rowid], status: c.case_status } : null
        }).filter(Boolean)
        leads.push({
          type: 'repeat_suspect',
          confidence,
          title: `Repeat Suspect: ${ts.suspect_name}`,
          description: `This suspect appears in ${count} case(s) including this one`,
          suspect: { name: ts.suspect_name, gender: ts.gender, age: ts.age, phone: ts.phone, address: ts.address, occupation: ts.occupation, isRepeatOffender: ts.is_repeat_offender },
          linkedCases,
          action: `Detain ${ts.suspect_name} for questioning. Check alibis for all ${count} cases.`,
        })
      }
    }

    // Add top repeat offenders from similar cases (not in target case)
    const repeatOffenders = [...suspectCaseCount.entries()]
      .filter(([name]) => !targetSuspects.some(ts => ts.suspect_name === name))
      .filter(([, data]) => data.cases.length >= 2)
      .sort((a, b) => b[1].cases.length - a[1].cases.length)
      .slice(0, 3)

    for (const [name, data] of repeatOffenders) {
      leads.push({
        type: 'repeat_suspect',
        confidence: Math.min(80, 40 + data.cases.length * 12),
        title: `Known Repeat Offender: ${name}`,
        description: `Appears in ${data.cases.length} similar cases in the region`,
        suspect: { name: data.suspect.suspect_name, gender: data.suspect.gender, age: data.suspect.age, phone: data.suspect.phone, address: data.suspect.address, isRepeatOffender: true },
        linkedCases: data.cases,
        action: `Investigate ${name} — pattern of similar ${targetCrimeType} offenses in ${targetDistrict}.`,
      })
    }

    // ═══ LEAD 2: Area / District pattern ═══
    const districtCases = await db.caseMaster.findMany({
      where: { district_rowid: targetCase.district_rowid, ROWID: { not: id } },
      select: { ROWID: true, fir_number: true, crime_type_rowid: true, occurrence_datetime: true, case_status: true, place_of_occurrence: true },
    })

    // Find cases in same district within 30 days
    const targetDate = targetCase.occurrence_datetime ? new Date(targetCase.occurrence_datetime.substring(0, 19).replace(' ', 'T')) : null
    let nearbyCases = districtCases
    if (targetDate && !isNaN(targetDate.getTime())) {
      const thirtyDaysAgo = new Date(targetDate.getTime() - 30 * 24 * 60 * 60 * 1000)
      nearbyCases = districtCases.filter(c => {
        const cd = new Date(c.occurrence_datetime?.substring(0, 19).replace(' ', 'T') || '')
        return !isNaN(cd.getTime()) && cd >= thirtyDaysAgo && cd <= targetDate
      })
    }

    if (nearbyCases.length >= 3) {
      const sameTypeNearby = nearbyCases.filter(c => c.crime_type_rowid === targetCase.crime_type_rowid)
      leads.push({
        type: 'area_pattern',
        confidence: Math.min(75, 40 + sameTypeNearby.length * 10),
        title: `Crime Spree: ${nearbyCases.length} cases in ${targetDistrict} (30 days)`,
        description: `${sameTypeNearby.length} of these are ${targetCrimeType} — possible serial offender or organized group`,
        linkedCases: nearbyCases.slice(0, 5).map(c => ({
          fir: c.fir_number,
          crimeType: ctMap[c.crime_type_rowid],
          status: c.case_status,
        })),
        action: `Increase patrol in ${targetDistrict}. Cross-reference ${sameTypeNearby.length} similar cases for common suspects or vehicles.`,
      })
    }

    // ═══ LEAD 3: Vehicle cross-referencing ═══
    if (targetVehicles.length > 0) {
      for (const tv of targetVehicles) {
        if (!tv.vehicle_number) continue
        const vehicleInOtherCases = await db.vehicle.findMany({
          where: {
            vehicle_number: tv.vehicle_number,
            case_rowid: { not: id },
          },
        })
        if (vehicleInOtherCases.length > 0) {
          const linkedCaseRowids = vehicleInOtherCases.map(v => v.case_rowid)
          const linkedCases = await db.caseMaster.findMany({
            where: { ROWID: { in: linkedCaseRowids } },
          })
          leads.push({
            type: 'vehicle_link',
            confidence: Math.min(90, 65 + vehicleInOtherCases.length * 10),
            title: `Vehicle ${tv.vehicle_number} in ${vehicleInOtherCases.length + 1} Cases`,
            description: `${tv.make} ${tv.model} (${tv.color}) — linked to multiple cases. Owner: ${tv.owner_name || 'Unknown'}`,
            vehicle: { number: tv.vehicle_number, make: tv.make, model: tv.model, color: tv.color, owner: tv.owner_name, chassis: tv.chassis_number },
            linkedCases: linkedCases.map(c => ({
              fir: c.fir_number,
              crimeType: ctMap[c.crime_type_rowid],
              district: dMap[c.district_rowid],
              status: c.case_status,
            })),
            action: `Trace vehicle ${tv.vehicle_number} GPS/history. Vehicle is a critical evidence link across cases.`,
          })
        }
      }
    }

    // ═══ LEAD 4: Property / Stolen item matching ═══
    if (targetProperties.length > 0) {
      const propertyNames = targetProperties.map(p => p.property_name).filter(Boolean)
      if (propertyNames.length > 0) {
        // Find closed/resolved cases with similar property types
        const resolvedCases = await db.caseMaster.findMany({
          where: {
            case_status: { in: ['Closed', 'Chargesheeted'] },
            crime_type_rowid: targetCase.crime_type_rowid,
          },
          take: 50,
        })
        const resolvedIds = resolvedCases.map(c => c.ROWID)
        const resolvedProperties = resolvedIds.length > 0
          ? await db.property.findMany({ where: { case_rowid: { in: resolvedIds } } })
          : []

        // Match by property type
        const targetType = targetProperties[0]?.property_type
        const matchingResolved = resolvedProperties.filter(p => p.property_type === targetType)
        if (matchingResolved.length > 0) {
          leads.push({
            type: 'property_match',
            confidence: Math.min(55, 30 + matchingResolved.length * 5),
            title: `Property Pattern: ${matchingResolved.length} resolved cases with similar stolen items`,
            description: `Stolen property type "${targetType}" was recovered in ${matchingResolved.length} previous cases — check suspect names from those cases`,
            linkedCases: matchingResolved.slice(0, 4).map(p => {
              const c = resolvedCases.find(rc => rc.ROWID === p.case_rowid)
              return c ? { fir: c.fir_number, crimeType: ctMap[c.crime_type_rowid], district: dMap[c.district_rowid], status: c.case_status } : null
            }).filter(Boolean),
            action: `Cross-reference suspects from ${matchingResolved.length} resolved cases with similar property theft. Check if any have been released.`,
          })
        }
      }
    }

    // ═══ LEAD 5: Time-of-day pattern ═══
    if (targetHour !== null) {
      const hourRange = 2 // within 2 hours
      const sameHourCases = districtCases.filter(c => {
        if (!c.occurrence_datetime) return false
        const h = new Date(c.occurrence_datetime.substring(0, 19).replace(' ', 'T')).getHours()
        return Math.abs(h - targetHour) <= hourRange || Math.abs(h - targetHour) >= (24 - hourRange)
      })
      if (sameHourCases.length >= 5) {
        leads.push({
          type: 'time_pattern',
          confidence: Math.min(60, 35 + Math.floor(sameHourCases.length / 3) * 8),
          title: `Temporal Pattern: ${sameHourCases.length} cases occur between ${String(Math.max(0, targetHour - hourRange)).padStart(2, '0')}:00-${String(Math.min(23, targetHour + hourRange)).padStart(2, '0')}:00`,
          description: `Crimes in ${targetDistrict} cluster heavily in the ${targetHour < 12 ? 'morning' : targetHour < 18 ? 'afternoon' : 'night'} window — suggests organized timing`,
          linkedCases: sameHourCases.slice(0, 4).map(c => ({
            fir: c.fir_number,
            crimeType: ctMap[c.crime_type_rowid],
            status: c.case_status,
          })),
          action: `Deploy targeted patrols in ${targetDistrict} during ${String(Math.max(0, targetHour - hourRange)).padStart(2, '0')}:00-${String(Math.min(23, targetHour + hourRange)).padStart(2, '0')}:00 window.`,
        })
      }
    }

    // Sort leads by confidence
    leads.sort((a, b) => b.confidence - a.confidence)

    // Build summary
    const totalCasesAnalyzed = similarCases.length + 1
    const summary = {
      totalCasesAnalyzed,
      targetCase: {
        fir: targetCase.fir_number,
        crimeType: targetCrimeType,
        district: targetDistrict,
        status: targetCase.case_status,
        date: targetCase.occurrence_datetime,
      },
      leadsCount: leads.length,
      highConfidenceLeads: leads.filter(l => l.confidence >= 70).length,
      topInsight: leads.length > 0
        ? `Strongest lead: ${leads[0].title} (${leads[0].confidence}% confidence)`
        : 'No strong patterns detected. Case may be isolated.',
    }

    return NextResponse.json({ summary, leads })
  } catch (error: any) {
    console.error('[CASE CRACKER]', error)
    return NextResponse.json({ error: 'Analysis failed', details: error.message }, { status: 500 })
  }
}