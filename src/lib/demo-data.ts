/**
 * CrimeSight AI v2 — Demo Data Module
 * Provides realistic Karnataka crime data when the Supabase database is unreachable.
 * All data is generated using a seeded PRNG (seed=42) for reproducibility.
 *
 * Exported constants:
 *   DEMO_DISTRICTS      — 31 Karnataka districts
 *   DEMO_CRIME_TYPES    — 21 IPC / special crime types
 *   DEMO_CASES          — 150 FIR cases (weighted by district & crime type)
 *   DEMO_OFFICERS       — 25 KSP officers
 *   DEMO_ARRESTS        — 40 arrest records
 *   DEMO_CHARGESHEETS   — 30 chargesheet filings
 *   DEMO_SUSPECTS       — 60 named suspects
 *
 * Exported helpers:
 *   getDemoDistrictName(rowid)   — resolve district ROWID → name
 *   getDemoCrimeTypeName(rowid)  — resolve crime-type ROWID → name
 */

// ═══════════════════════════════════════════════════════════════════════
// SEEDED PRNG (Lehmer / Park-Miller, seed = 42)
// ═══════════════════════════════════════════════════════════════════════

function seededRandom(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

const rand = seededRandom(42)

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(rand() * arr.length)]
}

function weightedPick<T extends { w: number }>(items: T[]): T {
  const total = items.reduce((s, i) => s + i.w, 0)
  let r = rand() * total
  for (const item of items) {
    r -= item.w
    if (r <= 0) return item
  }
  return items[items.length - 1]
}

// ═══════════════════════════════════════════════════════════════════════
// 1. DISTRICTS — All 31 Karnataka districts
// ═══════════════════════════════════════════════════════════════════════

export interface DemoDistrict {
  ROWID: string
  district_name: string
  district_code: string
  latitude: string
  longitude: string
}

export const DEMO_DISTRICTS: DemoDistrict[] = [
  { ROWID: 'd-bengaluru-urban', district_name: 'Bengaluru Urban', district_code: 'BLR-U', latitude: '12.9716', longitude: '77.5946' },
  { ROWID: 'd-bengaluru-rural', district_name: 'Bengaluru Rural', district_code: 'BLR-R', latitude: '13.0242', longitude: '77.5713' },
  { ROWID: 'd-mysuru', district_name: 'Mysuru', district_code: 'MYS', latitude: '12.2958', longitude: '76.6394' },
  { ROWID: 'd-belagavi', district_name: 'Belagavi', district_code: 'BLG', latitude: '15.8515', longitude: '74.4977' },
  { ROWID: 'd-dharwad', district_name: 'Dharwad', district_code: 'DHW', latitude: '15.3916', longitude: '75.0230' },
  { ROWID: 'd-dakshina-kannada', district_name: 'Dakshina Kannada', district_code: 'DK', latitude: '12.9141', longitude: '74.8560' },
  { ROWID: 'd-ballari', district_name: 'Ballari', district_code: 'BLL', latitude: '15.1394', longitude: '76.9210' },
  { ROWID: 'd-kalaburagi', district_name: 'Kalaburagi', district_code: 'KLB', latitude: '17.3297', longitude: '76.8343' },
  { ROWID: 'd-davanagere', district_name: 'Davanagere', district_code: 'DVG', latitude: '14.4634', longitude: '75.9242' },
  { ROWID: 'd-raichur', district_name: 'Raichur', district_code: 'RCR', latitude: '16.2076', longitude: '77.3463' },
  { ROWID: 'd-shivamogga', district_name: 'Shivamogga', district_code: 'SHM', latitude: '13.9282', longitude: '75.6424' },
  { ROWID: 'd-tumakuru', district_name: 'Tumakuru', district_code: 'TKR', latitude: '13.3400', longitude: '77.1050' },
  { ROWID: 'd-chitradurga', district_name: 'Chitradurga', district_code: 'CTD', latitude: '14.2284', longitude: '76.3986' },
  { ROWID: 'd-mandya', district_name: 'Mandya', district_code: 'MDY', latitude: '12.5223', longitude: '76.8953' },
  { ROWID: 'd-hassan', district_name: 'Hassan', district_code: 'HSN', latitude: '13.0072', longitude: '76.1003' },
  { ROWID: 'd-udupi', district_name: 'Udupi', district_code: 'UDP', latitude: '13.3409', longitude: '74.7420' },
  { ROWID: 'd-chikkamagaluru', district_name: 'Chikkamagaluru', district_code: 'CMG', latitude: '13.3187', longitude: '75.7737' },
  { ROWID: 'd-kodagu', district_name: 'Kodagu', district_code: 'KDG', latitude: '12.3375', longitude: '75.8069' },
  { ROWID: 'd-bidar', district_name: 'Bidar', district_code: 'BDR', latitude: '17.9104', longitude: '77.5199' },
  { ROWID: 'd-vijayapura', district_name: 'Vijayapura', district_code: 'VJP', latitude: '16.8302', longitude: '75.7100' },
  { ROWID: 'd-gadag', district_name: 'Gadag', district_code: 'GDG', latitude: '15.4359', longitude: '75.6100' },
  { ROWID: 'd-haveri', district_name: 'Haveri', district_code: 'HVR', latitude: '14.7950', longitude: '75.4000' },
  { ROWID: 'd-koppal', district_name: 'Koppal', district_code: 'KPL', latitude: '15.3511', longitude: '76.1566' },
  { ROWID: 'd-bagalkot', district_name: 'Bagalkot', district_code: 'BGR', latitude: '16.1856', longitude: '75.6911' },
  { ROWID: 'd-chamarajanagar', district_name: 'Chamarajanagar', district_code: 'CNR', latitude: '11.9222', longitude: '76.9396' },
  { ROWID: 'd-kolar', district_name: 'Kolar', district_code: 'KLR', latitude: '13.1367', longitude: '78.1291' },
  { ROWID: 'd-ramanagara', district_name: 'Ramanagara', district_code: 'RNG', latitude: '12.7188', longitude: '77.2562' },
  { ROWID: 'd-uttara-kannada', district_name: 'Uttara Kannada', district_code: 'UK', latitude: '14.5451', longitude: '74.4925' },
  { ROWID: 'd-yadgir', district_name: 'Yadgir', district_code: 'YDR', latitude: '16.7700', longitude: '77.1300' },
  { ROWID: 'd-chikballapur', district_name: 'Chikballapur', district_code: 'CBP', latitude: '13.4342', longitude: '77.7269' },
  { ROWID: 'd-vijayanagara', district_name: 'Vijayanagara', district_code: 'VJN', latitude: '15.1833', longitude: '76.3975' },
]

// ═══════════════════════════════════════════════════════════════════════
// 2. CRIME TYPES — 21 types
// ═══════════════════════════════════════════════════════════════════════

export interface DemoCrimeType {
  ROWID: string
  crime_type_name: string
  crime_type_code: string
}

export const DEMO_CRIME_TYPES: DemoCrimeType[] = [
  { ROWID: 'ct-theft', crime_type_name: 'Theft', crime_type_code: 'THF' },
  { ROWID: 'ct-burglary', crime_type_name: 'Burglary', crime_type_code: 'BRG' },
  { ROWID: 'ct-robbery', crime_type_name: 'Robbery', crime_type_code: 'RBB' },
  { ROWID: 'ct-murder', crime_type_name: 'Murder', crime_type_code: 'MUR' },
  { ROWID: 'ct-attempt-murder', crime_type_name: 'Attempt to Murder', crime_type_code: 'ATM' },
  { ROWID: 'ct-rape', crime_type_name: 'Rape', crime_type_code: 'RAP' },
  { ROWID: 'ct-kidnapping', crime_type_name: 'Kidnapping', crime_type_code: 'KDN' },
  { ROWID: 'ct-cheating', crime_type_name: 'Cheating', crime_type_code: 'CHT' },
  { ROWID: 'ct-fraud', crime_type_name: 'Fraud', crime_type_code: 'FRD' },
  { ROWID: 'ct-cyber-crime', crime_type_name: 'Cyber Crime', crime_type_code: 'CYB' },
  { ROWID: 'ct-vehicle-theft', crime_type_name: 'Vehicle Theft', crime_type_code: 'VTH' },
  { ROWID: 'ct-chain-snatching', crime_type_name: 'Chain Snatching', crime_type_code: 'CSN' },
  { ROWID: 'ct-assault', crime_type_name: 'Assault', crime_type_code: 'ASL' },
  { ROWID: 'ct-narcotics', crime_type_name: 'Narcotics', crime_type_code: 'NRC' },
  { ROWID: 'ct-arms-act', crime_type_name: 'Arms Act', crime_type_code: 'ARM' },
  { ROWID: 'ct-rioting', crime_type_name: 'Rioting', crime_type_code: 'RIO' },
  { ROWID: 'ct-dowry-death', crime_type_name: 'Dowry Death', crime_type_code: 'DWD' },
  { ROWID: 'ct-human-trafficking', crime_type_name: 'Human Trafficking', crime_type_code: 'HTF' },
  { ROWID: 'ct-excise', crime_type_name: 'Excise', crime_type_code: 'EXC' },
  { ROWID: 'ct-road-accident', crime_type_name: 'Road Accident', crime_type_code: 'RAC' },
  { ROWID: 'ct-others', crime_type_name: 'Others', crime_type_code: 'OTH' },
]

// ═══════════════════════════════════════════════════════════════════════
// HELPER FUNCTIONS
// ═══════════════════════════════════════════════════════════════════════

function buildDistrictMap(): Map<string, DemoDistrict> {
  const m = new Map<string, DemoDistrict>()
  for (const d of DEMO_DISTRICTS) m.set(d.ROWID, d)
  return m
}

function buildCrimeTypeMap(): Map<string, DemoCrimeType> {
  const m = new Map<string, DemoCrimeType>()
  for (const c of DEMO_CRIME_TYPES) m.set(c.ROWID, c)
  return m
}

// Lazy-cached maps (built once on first access)
let _districtMap: Map<string, DemoDistrict> | null = null
let _crimeTypeMap: Map<string, DemoCrimeType> | null = null

function getDistrictMap(): Map<string, DemoDistrict> {
  if (!_districtMap) _districtMap = buildDistrictMap()
  return _districtMap
}

function getCrimeTypeMap(): Map<string, DemoCrimeType> {
  if (!_crimeTypeMap) _crimeTypeMap = buildCrimeTypeMap()
  return _crimeTypeMap
}

export function getDemoDistrictName(rowid: string): string {
  return getDistrictMap().get(rowid)?.district_name ?? 'Unknown'
}

export function getDemoCrimeTypeName(rowid: string): string {
  return getCrimeTypeMap().get(rowid)?.crime_type_name ?? 'Unknown'
}

// ═══════════════════════════════════════════════════════════════════════
// 3. CASES — 150 FIRs with weighted distribution
// ═══════════════════════════════════════════════════════════════════════

// ── Weight tables ──

const CRIME_WEIGHTS = [
  { type: 'ct-theft', w: 20 },
  { type: 'ct-burglary', w: 15 },
  { type: 'ct-robbery', w: 8 },
  { type: 'ct-vehicle-theft', w: 14 },
  { type: 'ct-chain-snatching', w: 7 },
  { type: 'ct-assault', w: 8 },
  { type: 'ct-cheating', w: 10 },
  { type: 'ct-fraud', w: 6 },
  { type: 'ct-cyber-crime', w: 9 },
  { type: 'ct-narcotics', w: 4 },
  { type: 'ct-rioting', w: 3 },
  { type: 'ct-excise', w: 5 },
  { type: 'ct-road-accident', w: 6 },
  { type: 'ct-murder', w: 2 },
  { type: 'ct-attempt-murder', w: 2 },
  { type: 'ct-rape', w: 2 },
  { type: 'ct-kidnapping', w: 2 },
  { type: 'ct-arms-act', w: 2 },
  { type: 'ct-dowry-death', w: 1 },
  { type: 'ct-human-trafficking', w: 1 },
  { type: 'ct-others', w: 5 },
]

const STATUS_WEIGHTS = [
  { status: 'Under Investigation', w: 40 },
  { status: 'Closed', w: 25 },
  { status: 'Charge Sheet Filed', w: 15 },
  { status: 'Open', w: 15 },
  { status: 'Transfer Pending', w: 5 },
]

const PRIORITY_WEIGHTS = [
  { priority: 'Low' as const, w: 35 },
  { priority: 'Medium' as const, w: 35 },
  { priority: 'High' as const, w: 20 },
  { priority: 'Critical' as const, w: 10 },
]

// Bengaluru Urban ≈25 %, Mysuru ≈8 %, rest distributed
const DISTRICT_WEIGHTS = [
  { dist: 'd-bengaluru-urban', w: 25 },
  { dist: 'd-mysuru', w: 8 },
  { dist: 'd-belagavi', w: 5 },
  { dist: 'd-dharwad', w: 5 },
  { dist: 'd-dakshina-kannada', w: 5 },
  { dist: 'd-tumakuru', w: 4 },
  { dist: 'd-ballari', w: 4 },
  { dist: 'd-kalaburagi', w: 4 },
  { dist: 'd-davanagere', w: 3 },
  { dist: 'd-shivamogga', w: 3 },
  { dist: 'd-kolar', w: 3 },
  { dist: 'd-bengaluru-rural', w: 3 },
  { dist: 'd-mandya', w: 2 },
  { dist: 'd-hassan', w: 2 },
  { dist: 'd-udupi', w: 2 },
  { dist: 'd-chikkamagaluru', w: 2 },
  { dist: 'd-chitradurga', w: 2 },
  { dist: 'd-raichur', w: 2 },
  { dist: 'd-bidar', w: 2 },
  { dist: 'd-vijayapura', w: 2 },
  { dist: 'd-vijayanagara', w: 2 },
  { dist: 'd-gadag', w: 1 },
  { dist: 'd-haveri', w: 1 },
  { dist: 'd-koppal', w: 1 },
  { dist: 'd-bagalkot', w: 1 },
  { dist: 'd-chamarajanagar', w: 1 },
  { dist: 'd-ramanagara', w: 1 },
  { dist: 'd-uttara-kannada', w: 1 },
  { dist: 'd-yadgir', w: 1 },
  { dist: 'd-chikballapur', w: 1 },
  { dist: 'd-kodagu', w: 1 },
]

// ── Realistic place names ──

const PLACES_BENGALURU = [
  'Koramangala 4th Block', 'Indiranagar 100 Feet Road', 'Whitefield ITPL Road',
  'Electronic City Phase 1', 'MG Road Metro Station', 'Jayanagar 4th Block',
  'Basavanagudi Bull Temple Road', 'Rajajinagar 1st Block', 'Yelahanka New Town',
  'HSR Layout Sector 2', 'BTM Layout 2nd Stage', 'Marathahalli Bridge',
  'Hebbal Ring Road Junction', 'JP Nagar 7th Phase', 'Bannerghatta Road',
  'Hosakerehalli Cross', 'Malleshwaram 18th Cross', 'Peenya Industrial Area',
  'KR Puram Railway Crossing', 'Banashankari 3rd Stage',
]

const PLACES_MYSURU = [
  'Mysore Palace North Gate', 'Gokulam 3rd Stage', 'Saraswathipuram',
  'Vidyaranyapuram', 'JLB Road', 'Hunsur Road Junction',
  'Nazarbad Mohalla', 'Kuvempunagar', 'Lalitha Mahal Road', 'Siddhartha Layout',
]

const PLACES_GENERIC = [
  'Main Road', 'Bus Stand Area', 'Railway Station Road', 'Market Area',
  'District Hospital Road', 'College Circle', 'Taluk Office Road',
  'Civil Station', 'NH-4 Highway', 'Town Center', 'Industrial Area',
  'Lake Road', 'Temple Street', 'Post Office Road', 'Station Road',
]

const COMPLAINT_MODES = ['Online', 'Written', 'Phone', 'In-Person']

// ── AI analysis summaries (realistic, varied) ──

const AI_SUMMARIES: string[] = [
  'Pattern matches recent thefts in neighboring districts. Recommend cross-referencing with vehicle theft database for possible linkages.',
  'Suspect identified through CCTV footage analysis. Facial recognition returned 87% confidence match with known offender database.',
  'Multiple similar complaints in 5 km radius over the past 30 days. Possible organized crime ring operating in the area.',
  'Victim is a repeat complainant. Check for pattern of targeted harassment or intimidation. Previous complaints: 2.',
  'Case shares modus operandi with 3 other unsolved cases in adjacent police station limits. Recommend joint investigation task force.',
  'High-risk area identified. Previous 3 incidents occurred during evening hours (18:00–22:00). Increased patrol recommended.',
  'Cyber forensics team can assist with digital evidence recovery. Device seized contains potential encrypted data.',
  'Location near school zone. Recommend increased patrol during school hours. Coordinate with school administration for CCTV access.',
  'Suspect vehicle identified through ANPR — white Maruti Swift, KA-01-MX-1234. Coordinate with RTO for ownership details.',
  'Financial trail suggests organized fraud operation spanning multiple districts. Bank records show ₹12.4 lakh in suspicious transfers.',
  'Repeat offender pattern detected. Suspect has 2 prior arrests in the same district within 18 months. High recidivism risk.',
  'Area has seen 40% increase in similar crimes quarter-over-quarter. Deploy additional night patrol and install temporary surveillance.',
  'Evidence matches cold case #2024/0342 from Mysuru district. Potential breakthrough in unsolved case from 14 months ago.',
  'Victim and suspect known to each other. Preliminary investigation suggests dispute over property/land as primary motive.',
  'Night-time incident in poorly lit area. Check streetlight outage reports from BBMP and identify CCTV coverage gaps for remediation.',
  'Geospatial analysis indicates crimes cluster around 3 transit hubs. Recommend targeted deployment at Majestic, Shivajinagar, and KR Market.',
  'Intercepted communications suggest planning of additional incidents. Recommend immediate surveillance on identified locations.',
  'AI predictive model flags this area as "Very High Risk" for the next 72 hours. Historical accuracy of model: 78%.',
  'Suspect uses multiple SIM cards registered under different names. Coordinate with telecom providers for call detail records.',
  'Cross-district intelligence sharing reveals 5 connected cases. Possible interstate gang involvement — coordinate with Goa and Maharashtra police.',
  'Forensic evidence (fingerprints) returned positive match from AFIS database. Match confidence: 94.2%.',
  'Victim\'s phone last pinged near Hebbal flyover at 21:30 hrs. Request tower dump from nearby cell sites for movement reconstruction.',
  'Cash transaction records from local jewelers show suspicious purchases. Money laundering angle cannot be ruled out.',
  'Witness statements contradict CCTV timeline. Recommend re-interviewing key witnesses under Section 161 CrPC.',
  'Social media analysis shows suspect was in contact with 3 other known offenders. Digital trail preserved for prosecution.',
  'Hotspot analysis: 3 thefts in the same apartment complex within 45 days. Security audit of the premises recommended.',
  'Suspect fled towards Tamil Nadu border. Alert issued to Krishnagiri and Dharmapuri district police. Check post alerted.',
  'Drug seizure analysis indicates supply chain from coastal Karnataka. Narcotics cell to coordinate with Mangaluru CP office.',
  'Arms recovered are factory-marked. Tracing origin through Ordinance Factory records. Preliminary match: 7.62 mm batch AF-2024-0891.',
  'Community tension rising following incident. Situation monitoring through local intelligence network. Quick response team on standby.',
]

// ── Date generation helpers ──

function genDatetime(monthsAgo: number): string {
  const base = new Date()
  base.setMonth(base.getMonth() - monthsAgo)
  base.setDate(Math.floor(rand() * 28) + 1)
  base.setHours(Math.floor(rand() * 24), Math.floor(rand() * 60), Math.floor(rand() * 60))
  return base.toISOString().replace('T', ' ').substring(0, 19)
}

function genPlace(districtRowid: string): string {
  if (districtRowid === 'd-bengaluru-urban') return pick(PLACES_BENGALURU) + ', Bengaluru'
  if (districtRowid === 'd-mysuru') return pick(PLACES_MYSURU) + ', Mysuru'
  const dName = getDistrictMap().get(districtRowid)?.district_name ?? 'Unknown'
  return pick(PLACES_GENERIC) + ', ' + dName
}

// ── Sensitive / high-severity crime type ROWIDs ──

const SENSITIVE_CRIMES = new Set([
  'ct-murder', 'ct-rape', 'ct-attempt-murder', 'ct-kidnapping',
  'ct-dowry-death', 'ct-human-trafficking',
])

// ── Build 150 cases ──

export interface DemoCase {
  ROWID: string
  fir_number: string
  crime_type_rowid: string
  district_rowid: string
  occurrence_datetime: string
  complaint_datetime: string
  latitude: string
  longitude: string
  place_of_occurrence: string
  complaint_mode: string
  case_priority: string
  case_status: string
  ai_risk_score: number
  ai_summary: string
  is_sensitive: boolean
}

export const DEMO_CASES: DemoCase[] = Array.from({ length: 150 }, (_, i) => {
  const crimeType = weightedPick(CRIME_WEIGHTS).type
  const district = weightedPick(DISTRICT_WEIGHTS).dist
  const status = weightedPick(STATUS_WEIGHTS).status
  const priority = weightedPick(PRIORITY_WEIGHTS).priority
  const monthsAgo = Math.floor(rand() * 12)

  // Occurrence always before complaint
  const occurrenceDate = genDatetime(monthsAgo)
  const complaintDelay = Math.floor(rand() * 3) // 0-2 days after occurrence
  const complaintDate = genDatetime(Math.max(0, monthsAgo - complaintDelay))

  const distRecord = getDistrictMap().get(district)!

  const isSensitive = SENSITIVE_CRIMES.has(crimeType)

  // Risk score: high for sensitive crimes, scales with priority otherwise
  let riskScore: number
  if (isSensitive) {
    riskScore = 70 + Math.floor(rand() * 30)
  } else if (priority === 'Critical') {
    riskScore = 60 + Math.floor(rand() * 40)
  } else if (priority === 'High') {
    riskScore = 40 + Math.floor(rand() * 30)
  } else if (priority === 'Medium') {
    riskScore = 20 + Math.floor(rand() * 25)
  } else {
    riskScore = Math.floor(rand() * 25)
  }

  return {
    ROWID: `case-${String(i + 1).padStart(4, '0')}`,
    fir_number: `FIR/2025/KSP/${String(i + 1).padStart(4, '0')}`,
    crime_type_rowid: crimeType,
    district_rowid: district,
    occurrence_datetime: occurrenceDate,
    complaint_datetime: complaintDate,
    latitude: distRecord.latitude,
    longitude: distRecord.longitude,
    place_of_occurrence: genPlace(district),
    complaint_mode: pick(COMPLAINT_MODES),
    case_priority: priority,
    case_status: status,
    ai_risk_score: riskScore,
    ai_summary: AI_SUMMARIES[i % AI_SUMMARIES.length],
    is_sensitive: isSensitive || priority === 'Critical',
  }
})

// ═══════════════════════════════════════════════════════════════════════
// 4. OFFICERS — 25 KSP officers
// ═══════════════════════════════════════════════════════════════════════

const OFFICER_DATA: Array<{
  name: string
  rank: string
  designation: string
  unitType: string
}> = [
  { name: 'Ravi Kumar S', rank: 'DSP', designation: 'Deputy Superintendent of Police', unitType: 'Sub-Division Office' },
  { name: 'Priya Sharma M', rank: 'Inspector', designation: 'Circle Inspector', unitType: 'Circle Office' },
  { name: 'Arun Gowda H', rank: 'Inspector', designation: 'Station House Officer', unitType: 'Police Station' },
  { name: 'Lakshmi Devi N', rank: 'SI', designation: 'Sub-Inspector', unitType: 'Police Station' },
  { name: 'Mohammed Irfan K', rank: 'SI', designation: 'Sub-Inspector', unitType: 'Police Station' },
  { name: 'Venkatesh R', rank: 'PSI', designation: 'Investigation Officer', unitType: 'Police Station' },
  { name: 'Nandini Bhat P', rank: 'PSI', designation: 'Investigation Officer', unitType: 'Police Station' },
  { name: 'Suresh Babu M', rank: 'Inspector', designation: 'Station House Officer', unitType: 'Police Station' },
  { name: 'Kavitha Reddy T', rank: 'DSP', designation: 'Deputy Superintendent of Police', unitType: 'Sub-Division Office' },
  { name: 'Jagadish Patil S', rank: 'SP', designation: 'Superintendent of Police', unitType: 'District SP Office' },
  { name: 'Meena Kumari J', rank: 'SI', designation: 'Sub-Inspector', unitType: 'Police Station' },
  { name: 'Harish Chandra B', rank: 'PSI', designation: 'Investigation Officer', unitType: 'Police Station' },
  { name: 'Deepa Rao V', rank: 'Inspector', designation: 'Circle Inspector', unitType: 'Circle Office' },
  { name: 'Prakash Naik D', rank: 'SI', designation: 'Sub-Inspector', unitType: 'Police Station' },
  { name: 'Shailaja Iyer K', rank: 'PSI', designation: 'Investigation Officer', unitType: 'Police Station' },
  { name: 'Manoj Kumar V', rank: 'Inspector', designation: 'Station House Officer', unitType: 'Police Station' },
  { name: 'Bhavya Srinivas G', rank: 'PSI', designation: 'Investigation Officer', unitType: 'Police Station' },
  { name: 'Rajeshwari Devi A', rank: 'SI', designation: 'Sub-Inspector', unitType: 'Police Station' },
  { name: 'Sunil Kumar M', rank: 'DSP', designation: 'Deputy Superintendent of Police', unitType: 'Sub-Division Office' },
  { name: 'Anjali Desai P', rank: 'PSI', designation: 'Investigation Officer', unitType: 'Police Station' },
  { name: 'Gururaj Bhat S', rank: 'Inspector', designation: 'Station House Officer', unitType: 'Police Station' },
  { name: 'Pavitra Kulkarni R', rank: 'SI', designation: 'Sub-Inspector', unitType: 'Police Station' },
  { name: 'Naveen Kumar J', rank: 'PSI', designation: 'Investigation Officer', unitType: 'Police Station' },
  { name: 'Sujatha Gowda M', rank: 'Inspector', designation: 'Circle Inspector', unitType: 'Circle Office' },
  { name: 'Kiran Patil R', rank: 'SP', designation: 'Superintendent of Police', unitType: 'District SP Office' },
]

export interface DemoOfficer {
  ROWID: string
  full_name: string
  badge_number: string
  rank: string
  designation: string
  unit_name: string
  district_name: string
  email: string
  phone: string
}

export const DEMO_OFFICERS: DemoOfficer[] = OFFICER_DATA.map((officer, i) => {
  const dIdx = i % DEMO_DISTRICTS.length
  const district = DEMO_DISTRICTS[dIdx]
  const firstName = officer.name.split(' ')[0].toLowerCase()
  return {
    ROWID: `off-${i + 1}`,
    full_name: officer.name,
    badge_number: `KSP${String(1000 + i).padStart(6, '0')}`,
    rank: officer.rank,
    designation: officer.designation,
    unit_name: `${district.district_name} ${officer.unitType}`,
    district_name: district.district_name,
    email: `${firstName}@ksp.gov.in`,
    phone: `+91${9876543210 + i}`,
  }
})

// ═══════════════════════════════════════════════════════════════════════
// 5. SUSPECTS — 60 named suspects
// ═══════════════════════════════════════════════════════════════════════

const SUSPECT_DATA: Array<{ name: string; gender: 'Male' | 'Female' }> = [
  { name: 'Raju M', gender: 'Male' }, { name: 'Suresh K', gender: 'Male' },
  { name: 'Manoj T', gender: 'Male' }, { name: 'Kiran P', gender: 'Male' },
  { name: 'Venkat R', gender: 'Male' }, { name: 'Ganesh N', gender: 'Male' },
  { name: 'Prabhu S', gender: 'Male' }, { name: 'Mohan D', gender: 'Male' },
  { name: 'Ramesh B', gender: 'Male' }, { name: 'Siddharth J', gender: 'Male' },
  { name: 'Ajay V', gender: 'Male' }, { name: 'Deepak G', gender: 'Male' },
  { name: 'Naveen A', gender: 'Male' }, { name: 'Sanjay H', gender: 'Male' },
  { name: 'Rahul M', gender: 'Male' }, { name: 'Vikram P', gender: 'Male' },
  { name: 'Anand K', gender: 'Male' }, { name: 'Srinivas T', gender: 'Male' },
  { name: 'Mahesh R', gender: 'Male' }, { name: 'Harsha V', gender: 'Male' },
  { name: 'Chandra B', gender: 'Male' }, { name: 'Dinesh S', gender: 'Male' },
  { name: 'Satish N', gender: 'Male' }, { name: 'Girish P', gender: 'Male' },
  { name: 'Pradeep K', gender: 'Male' }, { name: 'Kumaraswamy R', gender: 'Male' },
  { name: 'Basavaraj M', gender: 'Male' }, { name: 'Thimme Gowda S', gender: 'Male' },
  { name: 'Lakshmana C', gender: 'Male' }, { name: 'Nanjaiah B', gender: 'Male' },
  { name: 'Munirathna N', gender: 'Male' }, { name: 'Channabasava H', gender: 'Male' },
  { name: 'Shivakumar D', gender: 'Male' }, { name: 'Ranganna K', gender: 'Male' },
  { name: 'Karigowda B', gender: 'Male' }, { name: 'Mallikarjuna P', gender: 'Male' },
  { name: 'Virupaksha G', gender: 'Male' }, { name: 'Chennabasava R', gender: 'Male' },
  { name: 'Ningappa S', gender: 'Male' }, { name: 'Doddanna M', gender: 'Male' },
  { name: 'Siddu M', gender: 'Male' }, { name: 'Krishna B', gender: 'Male' },
  { name: 'Gowri S', gender: 'Female' }, { name: 'Geetha L', gender: 'Female' },
  { name: 'Priya M', gender: 'Female' }, { name: 'Latha R', gender: 'Female' },
  { name: 'Savitha K', gender: 'Female' }, { name: 'Nirmala D', gender: 'Female' },
  { name: 'Usha N', gender: 'Female' }, { name: 'Padma P', gender: 'Female' },
  { name: 'Yellamma T', gender: 'Female' }, { name: 'Akka M', gender: 'Female' },
  { name: 'Bhavani R', gender: 'Female' }, { name: 'Mahadevi S', gender: 'Female' },
  { name: 'Chennamma K', gender: 'Female' }, { name: 'Lakshmi B', gender: 'Female' },
  { name: 'Sarojamma N', gender: 'Female' }, { name: 'Muthulakshmi P', gender: 'Female' },
  { name: 'Puttaraju M', gender: 'Male' }, { name: 'Basavarajappa T', gender: 'Male' },
  { name: 'Chikka R', gender: 'Male' }, { name: 'Gangamma H', gender: 'Female' },
]

const OCCUPATIONS = [
  'Unemployed', 'Daily Wage Labourer', 'Driver', 'Auto Rickshaw Driver',
  'Construction Worker', 'Farmer', 'Shopkeeper', 'Tailor', 'Painter',
  'Electrician', 'Plumber', 'Carpenter', 'Street Vendor', 'Security Guard',
]

const ARREST_STATUSES = ['Arrested', 'Absconding', 'Released on Bail', 'In Custody', 'Surrendered']

export interface DemoSuspect {
  ROWID: string
  case_rowid: string
  suspect_name: string
  gender: 'Male' | 'Female'
  age: string
  address: string
  occupation: string
  arrest_status: string
  is_repeat_offender: boolean
}

export const DEMO_SUSPECTS: DemoSuspect[] = SUSPECT_DATA.map((data, i) => {
  const caseIdx = Math.floor(rand() * DEMO_CASES.length)
  const c = DEMO_CASES[caseIdx]
  const isRepeat = rand() < 0.15
  const districtName = getDistrictMap().get(c.district_rowid)?.district_name ?? 'Unknown'
  const age = 18 + Math.floor(rand() * 45)
  return {
    ROWID: `susp-${i + 1}`,
    case_rowid: c.ROWID,
    suspect_name: data.name,
    gender: data.gender,
    age: String(age),
    address: `${Math.floor(rand() * 200) + 1}, ${pick(PLACES_GENERIC)}, ${districtName}`,
    occupation: pick(OCCUPATIONS),
    arrest_status: pick(ARREST_STATUSES),
    is_repeat_offender: isRepeat,
  }
})

// ═══════════════════════════════════════════════════════════════════════
// 6. ARRESTS — 40 arrest records
// ═══════════════════════════════════════════════════════════════════════

export interface DemoArrest {
  ROWID: string
  case_rowid: string
  accused_rowid: string
  arrest_type: string
  arrest_datetime: string
  arrest_location: string
  arresting_officer_rowid: string
}

export const DEMO_ARRESTS: DemoArrest[] = Array.from({ length: 40 }, (_, i) => {
  const caseIdx = Math.floor(rand() * DEMO_CASES.length)
  const c = DEMO_CASES[caseIdx]
  return {
    ROWID: `arr-${i + 1}`,
    case_rowid: c.ROWID,
    accused_rowid: `susp-${i + 1}`,
    arrest_type: rand() > 0.3 ? 'Arrest' : 'Surrender',
    arrest_datetime: genDatetime(Math.floor(rand() * 6)),
    arrest_location: c.place_of_occurrence,
    arresting_officer_rowid: `off-${Math.floor(rand() * 25) + 1}`,
  }
})

// ═══════════════════════════════════════════════════════════════════════
// 7. CHARGESHEETS — 30 chargesheet filings
// ═══════════════════════════════════════════════════════════════════════

const COURTS = [
  'District and Sessions Court, Bengaluru',
  'Chief Judicial Magistrate Court, Mysuru',
  'Sessions Court, Belagavi',
  'Fast Track Court, Bengaluru',
  'Special Court for Cyber Crimes, Bengaluru',
  'District Court, Dharwad',
  'Judicial Magistrate First Class, Mangaluru',
  'Sessions Court, Shivamogga',
  'District and Sessions Court, Kalaburagi',
  'Chief Judicial Magistrate Court, Davanagere',
]

const JUDGE_NAMES = [
  "Hon'ble Justice A.N. Kumar",
  "Hon'ble Justice B.S. Rao",
  "Hon'ble Justice C.D. Sharma",
  "Hon'ble Justice D.K. Patil",
  "Hon'ble Justice E.G. Reddy",
  "Hon'ble Justice F.H. Bhat",
  "Hon'ble Justice G.M. Iyengar",
  "Hon'ble Justice H.R. Deshpande",
]

export interface DemoChargesheet {
  ROWID: string
  case_rowid: string
  filing_date: string
  court_name: string
  judge_name: string
  chargesheet_number: string
  filing_status: string
}

// Only charge-sheet cases that are Closed or Charge Sheet Filed
const CHARGESHEET_ELIGIBLE = DEMO_CASES.filter(
  (c) => c.case_status === 'Closed' || c.case_status === 'Charge Sheet Filed'
)

export const DEMO_CHARGESHEETS: DemoChargesheet[] = Array.from({ length: 30 }, (_, i) => {
  const c = CHARGESHEET_ELIGIBLE[i % CHARGESHEET_ELIGIBLE.length]
  return {
    ROWID: `cs-${i + 1}`,
    case_rowid: c.ROWID,
    filing_date: genDatetime(Math.floor(rand() * 6)),
    court_name: pick(COURTS),
    judge_name: pick(JUDGE_NAMES),
    chargesheet_number: `CS/2025/${String(i + 1).padStart(4, '0')}`,
    filing_status: rand() > 0.2 ? 'Filed' : 'Under Review',
  }
})