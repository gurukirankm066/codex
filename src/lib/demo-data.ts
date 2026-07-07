/**
 * Demo Data Module for CrimeSight AI Prototype
 * Provides realistic Karnataka crime data when database is unavailable
 */

// ═══════════════════════════════════════════════════════════════
// DISTRICTS
// ═══════════════════════════════════════════════════════════════

export const DEMO_DISTRICTS = [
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
] as const

// ═══════════════════════════════════════════════════════════════
// CRIME TYPES
// ═══════════════════════════════════════════════════════════════

export const DEMO_CRIME_TYPES = [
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
] as const

// ═══════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════

function getDemoDistrictMap() {
  const m = new Map<string, (typeof DEMO_DISTRICTS)[number]>()
  for (const d of DEMO_DISTRICTS) m.set(d.ROWID, d)
  return m
}

function getDemoCrimeTypeMap() {
  const m = new Map<string, (typeof DEMO_CRIME_TYPES)[number]>()
  for (const c of DEMO_CRIME_TYPES) m.set(c.ROWID, c)
  return m
}

export function getDemoDistrictName(rowid: string): string {
  return getDemoDistrictMap().get(rowid)?.district_name ?? 'Unknown'
}

export function getDemoCrimeTypeName(rowid: string): string {
  return getDemoCrimeTypeMap().get(rowid)?.crime_type_name ?? 'Unknown'
}

// ═══════════════════════════════════════════════════════════════
// DETERMINISTIC SEED FOR REPRODUCIBLE DATA
// ═══════════════════════════════════════════════════════════════

function seededRandom(seed: number): () => number {
  let s = seed
  return () => {
    s = (s * 16807 + 0) % 2147483647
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

// ═══════════════════════════════════════════════════════════════
// GENERATE DEMO CASES (150 cases)
// ═══════════════════════════════════════════════════════════════

const CRIME_WEIGHTS = [
  { type: 'ct-theft', w: 20 }, { type: 'ct-burglary', w: 15 },
  { type: 'ct-robbery', w: 8 }, { type: 'ct-vehicle-theft', w: 14 },
  { type: 'ct-chain-snatching', w: 7 }, { type: 'ct-assault', w: 8 },
  { type: 'ct-cheating', w: 10 }, { type: 'ct-fraud', w: 6 },
  { type: 'ct-cyber-crime', w: 9 }, { type: 'ct-narcotics', w: 4 },
  { type: 'ct-rioting', w: 3 }, { type: 'ct-excise', w: 5 },
  { type: 'ct-road-accident', w: 6 }, { type: 'ct-murder', w: 2 },
  { type: 'ct-attempt-murder', w: 2 }, { type: 'ct-rape', w: 2 },
  { type: 'ct-kidnapping', w: 2 }, { type: 'ct-arms-act', w: 2 },
  { type: 'ct-dowry-death', w: 1 }, { type: 'ct-human-trafficking', w: 1 },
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
  { priority: 'Low', w: 35 },
  { priority: 'Medium', w: 35 },
  { priority: 'High', w: 20 },
  { priority: 'Critical', w: 10 },
]

// District weights — Bengaluru Urban gets most cases
const DISTRICT_WEIGHTS = [
  { dist: 'd-bengaluru-urban', w: 25 }, { dist: 'd-mysuru', w: 8 },
  { dist: 'd-belagavi', w: 6 }, { dist: 'd-dharwad', w: 5 },
  { dist: 'd-dakshina-kannada', w: 5 }, { dist: 'd-tumakuru', w: 4 },
  { dist: 'd-ballari', w: 4 }, { dist: 'd-kalaburagi', w: 4 },
  { dist: 'd-davanagere', w: 3 }, { dist: 'd-shivamogga', w: 3 },
  { dist: 'd-kolar', w: 3 }, { dist: 'd-bengaluru-rural', w: 3 },
  { dist: 'd-mandya', w: 2 }, { dist: 'd-hassan', w: 2 },
  { dist: 'd-udupi', w: 2 }, { dist: 'd-chikkamagaluru', w: 2 },
  { dist: 'd-chitradurga', w: 2 }, { dist: 'd-raichur', w: 2 },
  { dist: 'd-bidar', w: 2 }, { dist: 'd-vijayapura', w: 2 },
  { dist: 'd-gadag', w: 1 }, { dist: 'd-haveri', w: 1 },
  { dist: 'd-koppal', w: 1 }, { dist: 'd-bagalkot', w: 1 },
  { dist: 'd-chamarajanagar', w: 1 }, { dist: 'd-ramanagara', w: 1 },
  { dist: 'd-uttara-kannada', w: 1 }, { dist: 'd-yadgir', w: 1 },
  { dist: 'd-chikballapur', w: 1 }, { dist: 'd-kodagu', w: 1 },
]

const PLACES_BLG = ['Koramangala', 'Indiranagar', 'Whitefield', 'Electronic City', 'MG Road', 'Jayanagar', 'Basavanagudi', 'Rajajinagar', 'Yelahanka', 'HSR Layout', 'BTM Layout', 'Marathahalli', 'Hebbal', 'JP Nagar', 'Bannerghatta Road', 'Hosakerehalli', 'Malleshwaram', 'Peenya Industrial Area', 'KR Puram', 'Banashankari']
const PLACES_MYS = ['Mysore Palace Area', 'Gokulam', 'Saraswathipuram', 'Vidyaranyapuram', 'JLB Road', 'Hunsur Road', 'Nazarbad', 'Kuvempunagar']
const PLACES_GEN = ['Main Road', 'Bus Stand Area', 'Railway Station Road', 'Market Area', 'District Hospital Road', 'College Circle', 'Taluk Office Road', 'Civil Station', 'NH-4 Highway', 'Town Center', 'Industrial Area', 'Lake Road', 'Temple Street', 'Post Office Road']

const COMPLAINT_MODES = ['Online', 'Written', 'Phone', 'In-Person']
const AI_SUMMARIES = [
  'Pattern matches recent thefts in neighboring districts. Recommend cross-referencing with vehicle theft database.',
  'Suspect identified through CCTV footage analysis. Coordinate with local surveillance team.',
  'Multiple similar complaints in 5km radius. Possible organized crime ring operating.',
  'Victim is a repeat complainant. Check for pattern of targeted harassment.',
  'Case shares modus operandi with 3 other unsolved cases. Recommend joint investigation.',
  'High-risk area identified. Previous 3 incidents occurred during evening hours.',
  'Cyber forensics team can assist with digital evidence recovery.',
  'Location near school zone. Recommend increased patrol during school hours.',
  'Suspect vehicle identified through ANPR. Coordinate with RTO for ownership details.',
  'Financial trail suggests organized fraud operation spanning multiple districts.',
  'Repeat offender pattern detected. Suspect has 2 prior arrests in same district.',
  'Area has seen 40% increase in similar crimes. Deploy additional night patrol.',
  'Evidence matches cold case #2024/0342. Potential breakthrough in unsolved case.',
  'Victim and suspect known to each other. Dispute over property suspected.',
  'Night-time incident. Check streetlight outage reports and CCTV coverage gaps.',
]

function genDate(monthsAgo: number): string {
  const base = new Date()
  base.setMonth(base.getMonth() - monthsAgo)
  base.setDate(Math.floor(rand() * 28) + 1)
  base.setHours(Math.floor(rand() * 24), Math.floor(rand() * 60), Math.floor(rand() * 60))
  return base.toISOString().replace('T', ' ').substring(0, 19)
}

function genPlace(districtRowid: string): string {
  if (districtRowid === 'd-bengaluru-urban') return pick(PLACES_BLG) + ', Bengaluru'
  if (districtRowid === 'd-mysuru') return pick(PLACES_MYS) + ', Mysuru'
  const dName = getDemoDistrictName(districtRowid)
  return pick(PLACES_GEN) + ', ' + dName
}

export const DEMO_CASES = Array.from({ length: 150 }, (_, i) => {
  const crimeType = weightedPick(CRIME_WEIGHTS).type
  const district = weightedPick(DISTRICT_WEIGHTS).dist
  const status = weightedPick(STATUS_WEIGHTS).status
  const priority = weightedPick(PRIORITY_WEIGHTS).priority
  const monthAgo = Math.floor(rand() * 12)
  const occDate = genDate(monthAgo)
  const complaintDate = genDate(Math.min(monthAgo, monthAgo + Math.floor(rand() * 3)))
  const dist = getDemoDistrictMap().get(district)!

  const isHighCrime = ['ct-murder', 'ct-rape', 'ct-attempt-murder', 'ct-kidnapping', 'ct-dowry-death', 'ct-human-trafficking'].includes(crimeType)
  const riskScore = isHighCrime ? 70 + Math.floor(rand() * 30) : priority === 'Critical' ? 60 + Math.floor(rand() * 40) : priority === 'High' ? 40 + Math.floor(rand() * 30) : priority === 'Medium' ? 20 + Math.floor(rand() * 25) : Math.floor(rand() * 25)

  return {
    ROWID: `case-${String(i + 1).padStart(4, '0')}`,
    CREATORID: 'system',
    CREATEDTIME: complaintDate,
    MODIFIEDTIME: complaintDate,
    fir_number: `FIR/2025/KSP/${String(i + 1).padStart(4, '0')}`,
    crime_type_rowid: crimeType,
    crime_category_rowid: '',
    act_rowid: '',
    section_rowid: '',
    unit_rowid: `unit-${district}`,
    district_rowid: district,
    state_rowid: 's-karnataka',
    occurrence_datetime: occDate,
    complaint_datetime: complaintDate,
    latitude: dist.latitude,
    longitude: dist.longitude,
    place_of_occurrence: genPlace(district),
    complaint_mode: pick(COMPLAINT_MODES),
    case_priority: priority,
    case_status: status,
    investigation_officer_rowid: `off-${Math.floor(rand() * 25) + 1}`,
    created_by_rowid: 'system',
    ai_risk_score: riskScore,
    ai_summary: pick(AI_SUMMARIES),
    is_sensitive: isHighCrime || priority === 'Critical',
  }
})

// ═══════════════════════════════════════════════════════════════
// OFFICERS (25)
// ═══════════════════════════════════════════════════════════════

const OFFICER_NAMES = [
  'Ravi Kumar S', 'Priya Sharma M', 'Arun Gowda H', 'Lakshmi Devi N', 'Mohammed Irfan K',
  'Venkatesh R', 'Nandini Bhat P', 'Suresh Babu M', 'Kavitha Reddy T', 'Jagadish Patil S',
  'Meena Kumari J', 'Harish Chandra B', 'Deepa Rao V', 'Prakash Naik D', 'Shailaja Iyer K',
  'Manoj Kumar V', 'Bhavya Srinivas G', 'Rajeshwari Devi A', 'Sunil Kumar M', 'Anjali Desai P',
  'Gururaj Bhat S', 'Pavitra Kulkarni R', 'Naveen Kumar J', 'Sujatha Gowda M', 'Kiran Patil R',
]

const RANKS = ['PSI', 'PSI', 'SI', 'SI', 'Inspector', 'Inspector', 'DSP', 'SP']
const DESIGNATIONS = ['Investigation Officer', 'Station House Officer', 'Circle Inspector', 'Sub-Division Officer']
const UNIT_TYPES = ['Police Station', 'Circle Office', 'Sub-Division Office']

export const DEMO_OFFICERS = OFFICER_NAMES.map((name, i) => {
  const dIdx = i % DEMO_DISTRICTS.length
  const district = DEMO_DISTRICTS[dIdx]
  const rank = RANKS[Math.min(i % 8, RANKS.length - 1)]
  const desig = DESIGNATIONS[Math.min(Math.floor(i / 7), DESIGNATIONS.length - 1)]
  const unitType = UNIT_TYPES[Math.min(Math.floor(i / 7), UNIT_TYPES.length - 1)]
  return {
    ROWID: `off-${i + 1}`,
    full_name: name,
    badge_number: `KSP${String(1000 + i).padStart(6, '0')}`,
    rank_rowid: `rank-${rank}`,
    designation_rowid: `desig-${desig}`,
    unit_rowid: `unit-${district.ROWID}`,
    role_rowid: 'role-investigator',
    is_active: true,
    email: `${name.split(' ')[0].toLowerCase()}@ksp.gov.in`,
    phone: `+91${9876543210 + i}`,
    rank_name: rank,
    designation_name: desig,
    unit_name: `${district.district_name} ${unitType}`,
    unit_type: unitType,
    district_name: district.district_name,
    district_rowid: district.ROWID,
  }
})

// ═══════════════════════════════════════════════════════════════
// ARRESTS (40)
// ═══════════════════════════════════════════════════════════════

export const DEMO_ARRESTS = Array.from({ length: 40 }, (_, i) => {
  const caseIdx = Math.floor(rand() * DEMO_CASES.length)
  const c = DEMO_CASES[caseIdx]
  return {
    ROWID: `arr-${i + 1}`,
    case_rowid: c.ROWID,
    accused_rowid: `susp-${i + 1}`,
    arrest_type: rand() > 0.3 ? 'Arrest' : 'Surrender',
    arrest_datetime: genDate(Math.floor(rand() * 6)),
    arrest_location: c.place_of_occurrence,
    arresting_officer_rowid: `off-${Math.floor(rand() * 25) + 1}`,
  }
})

// ═══════════════════════════════════════════════════════════════
// CHARGESHEETS (30)
// ═══════════════════════════════════════════════════════════════

const COURTS = ['District and Sessions Court, Bengaluru', 'Chief Judicial Magistrate Court, Mysuru', 'Sessions Court, Belagavi', 'Fast Track Court, Bengaluru', 'Special Court for Cyber Crimes, Bengaluru', 'District Court, Dharwad', 'Judicial Magistrate First Class, Mangaluru']

export const DEMO_CHARGESHEETS = Array.from({ length: 30 }, (_, i) => {
  const closedCases = DEMO_CASES.filter(c => c.case_status === 'Closed' || c.case_status === 'Charge Sheet Filed')
  const c = closedCases[i % closedCases.length]
  return {
    ROWID: `cs-${i + 1}`,
    case_rowid: c.ROWID,
    filing_date: genDate(Math.floor(rand() * 6)),
    court_name: pick(COURTS),
    judge_name: `Hon'ble Justice ${pick(['A.N. Kumar', 'B.S. Rao', 'C.D. Sharma', 'D.K. Patil', 'E.G. Reddy', 'F.H. Bhat'])}`,
    chargesheet_number: `CS/2025/${String(i + 1).padStart(4, '0')}`,
    filing_status: rand() > 0.2 ? 'Filed' : 'Under Review',
  }
})

// ═══════════════════════════════════════════════════════════════
// SUSPECTS (60)
// ═══════════════════════════════════════════════════════════════

const SUSPECT_NAMES = [
  'Raju M', 'Suresh K', 'Manoj T', 'Kiran P', 'Venkat R', 'Ganesh N', 'Prabhu S', 'Mohan D',
  'Ramesh B', 'Siddharth J', 'Ajay V', 'Deepak G', 'Naveen A', 'Sanjay H', 'Rahul M',
  'Vikram P', 'Anand K', 'Srinivas T', 'Mahesh R', 'Harsha V', 'Chandra B', 'Dinesh S',
  'Satish N', 'Girish P', 'Pradeep K', 'Kumaraswamy R', 'Basavaraj M', 'Thimme Gowda S',
  'Lakshmana C', 'Nanjaiah B', 'Munirathna N', 'Channabasava H', 'Shivakumar D', 'Ranganna K',
  'Karigowda B', 'Mallikarjuna P', 'Virupaksha G', 'Chennabasava R', 'Ningappa S', 'Doddanna M',
  'Siddu M', 'Krishna B', 'Gowri S', 'Geetha L', 'Priya M', 'Latha R', 'Savitha K', 'Nirmala D',
  'Usha N', 'Padma P', 'Yellamma T', 'Akka M', 'Bhavani R', 'Mahadevi S', 'Chennamma K', 'Lakshmi B',
  'Sarojamma N', 'Muthulakshmi P', 'Puttaraju M', 'Basavarajappa T', 'Chikka R',
]

const OCCUPATIONS = ['Unemployed', 'Daily Wage', 'Driver', 'Auto Rickshaw Driver', 'Construction Worker', 'Farmer', 'Shopkeeper', 'Tailor', 'Painter', 'Electrician', 'Plumber', 'Carpenter', 'Vendor', 'Security Guard']
const ARREST_STATUSES = ['Arrested', 'Absconding', 'Released on Bail', 'In Custody', 'Surrendered']

export const DEMO_SUSPECTS = Array.from({ length: 60 }, (_, i) => {
  const caseIdx = Math.floor(rand() * DEMO_CASES.length)
  const c = DEMO_CASES[caseIdx]
  const isRepeat = rand() < 0.15
  return {
    ROWID: `susp-${i + 1}`,
    case_rowid: c.ROWID,
    suspect_name: SUSPECT_NAMES[i],
    gender: i < 45 ? 'Male' : 'Female',
    age: String(18 + Math.floor(rand() * 45)),
    phone: '',
    email: '',
    aadhaar_number: '',
    address: `${getDemoDistrictName(c.district_rowid)}`,
    occupation: pick(OCCUPATIONS),
    arrest_status: pick(ARREST_STATUSES),
    is_repeat_offender: isRepeat,
    remarks: isRepeat ? 'Known repeat offender with prior arrests' : '',
  }
})