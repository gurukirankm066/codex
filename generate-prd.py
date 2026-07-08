#!/usr/bin/env python3
"""CrimeSight AI - Product Requirements Document (PDF Body)"""

import hashlib, os, sys
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm, cm
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER, TA_JUSTIFY, TA_RIGHT
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table, TableStyle,
    KeepTogether, HRFlowable, ListFlowable, ListItem,
)
from reportlab.platypus.tableofcontents import TableOfContents
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfbase.pdfmetrics import registerFontFamily

# ━━ Cascade Palette (auto-generated) ━━
PAGE_BG       = colors.HexColor('#f4f5f5')
SECTION_BG    = colors.HexColor('#f0f1f2')
CARD_BG       = colors.HexColor('#e8eaeb')
TABLE_STRIPE  = colors.HexColor('#ebeded')
HEADER_FILL   = colors.HexColor('#32454e')
COVER_BLOCK   = colors.HexColor('#566a74')
BORDER        = colors.HexColor('#acbdc5')
ICON          = colors.HexColor('#4b86a4')
ACCENT        = colors.HexColor('#1f6c92')
ACCENT_2      = colors.HexColor('#c23a50')
TEXT_PRIMARY   = colors.HexColor('#131515')
TEXT_MUTED     = colors.HexColor('#747b7e')
SEM_SUCCESS   = colors.HexColor('#529067')
SEM_WARNING   = colors.HexColor('#8c7443')
SEM_ERROR     = colors.HexColor('#a25b54')
SEM_INFO      = colors.HexColor('#507aa4')

# ━━ Fonts ━━
FONT_DIR = '/usr/share/fonts'
pdfmetrics.registerFont(TTFont('LibSans', f'{FONT_DIR}/truetype/liberation/LiberationSans-Regular.ttf'))
pdfmetrics.registerFont(TTFont('LibSans-Bold', f'{FONT_DIR}/truetype/liberation/LiberationSans-Bold.ttf'))
pdfmetrics.registerFont(TTFont('LibMono', f'{FONT_DIR}/truetype/liberation/LiberationMono-Regular.ttf'))
registerFontFamily('LibSans', normal='LibSans', bold='LibSans-Bold')

# ━━ Styles ━━
styles = getSampleStyleSheet()

s_title = ParagraphStyle('DocTitle', parent=styles['Title'], fontName='LibSans-Bold', fontSize=28, leading=34, textColor=TEXT_PRIMARY, spaceAfter=8, spaceBefore=0)
s_h1 = ParagraphStyle('H1', fontName='LibSans-Bold', fontSize=22, leading=28, textColor=HEADER_FILL, spaceBefore=28, spaceAfter=12, borderPadding=(0,0,4,0))
s_h2 = ParagraphStyle('H2', fontName='LibSans-Bold', fontSize=16, leading=22, textColor=ACCENT, spaceBefore=20, spaceAfter=8)
s_h3 = ParagraphStyle('H3', fontName='LibSans-Bold', fontSize=13, leading=18, textColor=TEXT_PRIMARY, spaceBefore=14, spaceAfter=6)
s_body = ParagraphStyle('Body', fontName='LibSans', fontSize=10.5, leading=16, textColor=TEXT_PRIMARY, spaceAfter=8, alignment=TA_JUSTIFY)
s_body_indent = ParagraphStyle('BodyIndent', parent=s_body, leftIndent=16)
s_bullet = ParagraphStyle('Bullet', parent=s_body, leftIndent=20, bulletIndent=8, spaceBefore=2, spaceAfter=2)
s_code = ParagraphStyle('Code', fontName='Courier', fontSize=8.5, leading=12, textColor=colors.HexColor('#2d2d2d'), backColor=colors.HexColor('#f5f5f5'), borderPadding=6, spaceAfter=8, leftIndent=8)
s_caption = ParagraphStyle('Caption', fontName='LibSans', fontSize=9, leading=13, textColor=TEXT_MUTED, spaceBefore=4, spaceAfter=12, alignment=TA_LEFT)
s_toc_h0 = ParagraphStyle('TOC0', fontName='LibSans-Bold', fontSize=12, leading=20, leftIndent=0, textColor=TEXT_PRIMARY)
s_toc_h1 = ParagraphStyle('TOC1', fontName='LibSans', fontSize=10.5, leading=18, leftIndent=20, textColor=TEXT_MUTED)

PAGE_W, PAGE_H = A4
MARGIN = 56

# ━━ TocDocTemplate ━━
class TocDocTemplate(SimpleDocTemplate):
    def afterFlowable(self, flowable):
        if hasattr(flowable, 'bookmark_name'):
            level = getattr(flowable, 'bookmark_level', 0)
            text = getattr(flowable, 'bookmark_text', '')
            key = getattr(flowable, 'bookmark_key', '')
            self.notify('TOCEntry', (level, text, self.page, key))

# ━━ Helpers ━━
def h1(text):
    key = f'h_{hashlib.md5(text.encode()).hexdigest()[:8]}'
    p = Paragraph(f'<a name="{key}"/>{text}', s_h1)
    p.bookmark_name = key
    p.bookmark_level = 0
    p.bookmark_text = text
    p.bookmark_key = key
    return p

def h2(text):
    key = f'h_{hashlib.md5(text.encode()).hexdigest()[:8]}'
    p = Paragraph(f'<a name="{key}"/>{text}', s_h2)
    p.bookmark_name = key
    p.bookmark_level = 1
    p.bookmark_text = text
    p.bookmark_key = key
    return p

def h3(text):
    return Paragraph(text, s_h3)

def body(text):
    return Paragraph(text, s_body)

def bullet(text):
    return Paragraph(f'<bullet>•</bullet>{text}', s_bullet)

def code(text):
    return Paragraph(text.replace('<','<').replace('>','>'), s_code)

def spacer(h=6):
    return Spacer(1, h)

def hr():
    return HRFlowable(width='100%', thickness=0.5, color=BORDER, spaceBefore=8, spaceAfter=8)

def make_table(headers, rows, col_widths=None):
    """Create a styled table with proper wrapping."""
    avail = PAGE_W - 2*MARGIN
    if not col_widths:
        n = len(headers)
        col_widths = [avail/n] * n

    th_style = ParagraphStyle('TH', fontName='LibSans-Bold', fontSize=9.5, leading=13, textColor=colors.white)
    data = [[Paragraph(f'<b>{h}</b>', th_style) for h in headers]]
    cell_style = ParagraphStyle('TC', fontName='LibSans', fontSize=9, leading=13, textColor=TEXT_PRIMARY)
    for row in rows:
        data.append([Paragraph(str(c), cell_style) for c in row])

    t = Table(data, colWidths=col_widths, repeatRows=1)
    style_cmds = [
        ('BACKGROUND', (0,0), (-1,0), HEADER_FILL),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('FONTSIZE', (0,0), (-1,0), 10),
        ('BOTTOMPADDING', (0,0), (-1,0), 8),
        ('TOPPADDING', (0,0), (-1,0), 8),
        ('BOTTOMPADDING', (0,1), (-1,-1), 6),
        ('TOPPADDING', (0,1), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
        ('GRID', (0,0), (-1,-1), 0.4, BORDER),
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ]
    for i in range(1, len(data)):
        if i % 2 == 0:
            style_cmds.append(('BACKGROUND', (0,i), (-1,i), TABLE_STRIPE))
    t.setStyle(TableStyle(style_cmds))
    return t

# ━━ BUILD DOCUMENT ━━
OUTPUT = '/home/z/my-project/CrimeSight_AI_PRD.pdf'

doc = TocDocTemplate(
    OUTPUT,
    pagesize=A4,
    leftMargin=MARGIN, rightMargin=MARGIN,
    topMargin=50, bottomMargin=50,
    title='CrimeSight AI - Product Requirements Document',
    author='KSP Datathon 2026 Team',
    subject='CrimeSight AI PRD for Karnataka State Police Datathon 2026',
)

def add_page_number(canvas, doc):
    page_num = doc.page
    if page_num > 0:
        canvas.saveState()
        canvas.setFont('LibSans', 8)
        canvas.setFillColor(TEXT_MUTED)
        canvas.drawCentredString(PAGE_W / 2, 25, f'CrimeSight AI PRD  |  Page {page_num}')
        canvas.restoreState()

story = []

# ── TOC ──
toc = TableOfContents()
toc.levelStyles = [s_toc_h0, s_toc_h1]
story.append(Paragraph('Table of Contents', s_title))
story.append(spacer(8))
story.append(toc)
story.append(PageBreak())

# ═══════════════════════════════════════════════════════════════════════
# 1. EXECUTIVE SUMMARY
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('1. Executive Summary'))
story.append(body(
    'CrimeSight AI is a comprehensive, AI-powered crime analytics and intelligence platform '
    'designed and built as a submission for the Karnataka State Police (KSP) Datathon 2026. '
    'The platform transforms raw First Information Report (FIR) data from across all districts '
    'of Karnataka into actionable intelligence through interactive visualizations, AI-driven '
    'anomaly detection, risk scoring, and a natural-language chat interface. The system is '
    'built on a modern technology stack comprising Next.js 16, TypeScript, Tailwind CSS 4, '
    'Prisma ORM with SQLite, D3.js for geographic and network visualizations, Recharts for '
    'statistical charts, and Framer Motion for fluid animations.'
))
story.append(body(
    'The database contains 8,353 case records across 24 normalized Prisma models covering '
    'every aspect of criminal case lifecycle: from FIR registration through investigation, '
    'evidence collection, arrests, charge-sheeting, and case assignment. The platform exposes '
    '17 RESTful API endpoints organized into six functional domains: Dashboard, Cases, Map, '
    'Network, Trends, and AI Analysis. The frontend presents a single-page application with '
    'five core tab views (Crime Map, Network, AI Analysis, Trends, Cases) plus a persistent '
    'AI chat bar, all wrapped in a professional dark-themed design system.'
))
story.append(body(
    'The key differentiators of CrimeSight AI include: a real geographic map of Karnataka '
    'rendered using D3 geoMercator projection from actual GeoJSON district boundaries; '
    'interactive district drill-down with case pins, police station markers, and location '
    'clusters; percentile-based color coding (green/yellow/red) for instant visual threat '
    'assessment; a canvas-based criminal network graph using d3-force simulation; statistical '
    'anomaly detection across districts, crime types, and temporal patterns; a composite '
    'risk scoring engine; and an LLM-powered chat assistant that queries live database '
    'context to answer natural-language questions about crime data.'
))

# ═══════════════════════════════════════════════════════════════════════
# 2. PROJECT OVERVIEW & VISION
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('2. Project Overview & Vision'))

story.append(h2('2.1 Problem Statement'))
story.append(body(
    'Law enforcement agencies in India, including the Karnataka State Police, generate '
    'massive volumes of crime data through FIR registrations. However, this data often '
    'remains siloed in disparate databases, making it extremely difficult for decision-makers '
    'to gain a holistic view of crime patterns across districts, identify emerging hotspots, '
    'detect repeat offenders, and allocate resources proactively. Traditional static reports '
    'and manual analysis cannot keep pace with the volume, velocity, and variety of modern '
    'crime data. There is a critical need for an intelligent, real-time analytics platform '
    'that can transform raw FIR data into actionable intelligence.'
))

story.append(h2('2.2 Solution Overview'))
story.append(body(
    'CrimeSight AI addresses this challenge by providing a unified, interactive dashboard '
    'that aggregates crime data from all 31 districts of Karnataka and presents it through '
    'five specialized analytical views. The platform goes beyond simple data visualization '
    'by incorporating AI-powered features such as anomaly detection, composite risk scoring, '
    'and a natural-language query interface. Officers can explore the geographic distribution '
    'of crimes on a real Karnataka map, drill down into individual districts to see case-level '
    'details, visualize criminal networks to identify repeat offenders and connections between '
    'cases, analyze temporal and categorical crime trends, and manage cases through a full-featured '
    'CRUD interface with pagination, filtering, and detailed case views.'
))

story.append(h2('2.3 Target Audience'))
story.append(body(
    'The primary users of CrimeSight AI are officers and analysts within the Karnataka State '
    'Police. The platform is designed to serve multiple user personas: senior officers who need '
    'a high-level overview of crime statistics and district-level comparisons; investigation '
    'officers who need to drill into specific cases, track suspects, and manage evidence; '
    'intelligence analysts who need to identify patterns, anomalies, and emerging threats; '
    'and station-level officers who need to understand crime hotspots within their jurisdiction. '
    'The dark-themed, professional UI is optimized for extended use in control room and '
    'operations center environments.'
))

story.append(h2('2.4 Competition Context'))
story.append(body(
    'CrimeSight AI is being submitted as a project for the Karnataka State Police Datathon 2026. '
    'The datathon challenges participants to build innovative solutions using crime data '
    'provided by the KSP. The project demonstrates proficiency in full-stack web development, '
    'data visualization, geospatial analysis, network analysis, AI/ML integration, and '
    'database design. The platform is designed to be a working prototype that could be '
    'extended into a production-grade system for actual law enforcement use.'
))

# ═══════════════════════════════════════════════════════════════════════
# 3. TECHNOLOGY STACK
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('3. Technology Stack'))

story.append(h2('3.1 Core Framework'))
story.append(body(
    'The application is built on Next.js 16 (App Router) with TypeScript 5 as the core '
    'framework. Next.js 16 provides server-side rendering, API route handlers, and an '
    'optimized development experience with Hot Module Replacement (HMR). TypeScript ensures '
    'type safety across the entire codebase, reducing runtime errors and improving '
    'maintainability. The App Router pattern is used throughout, with all API endpoints '
    'implemented as Next.js route handlers in the src/app/api/ directory.'
))

avail = PAGE_W - 2*MARGIN
story.append(make_table(
    ['Layer', 'Technology', 'Purpose'],
    [
        ['Framework', 'Next.js 16 (App Router)', 'Full-stack React framework with SSR and API routes'],
        ['Language', 'TypeScript 5', 'Type-safe JavaScript superset'],
        ['Styling', 'Tailwind CSS 4', 'Utility-first CSS framework'],
        ['UI Components', 'shadcn/ui (New York)', 'Radix-based component library'],
        ['Icons', 'Lucide React', 'Open-source icon set'],
        ['Database', 'SQLite via Prisma ORM', 'Embedded relational database'],
        ['ORM', 'Prisma 6.11', 'Type-safe database access layer'],
        ['State Mgmt', 'Zustand + TanStack Query', 'Client and server state management'],
        ['Maps', 'D3.js (d3-geo, d3-force)', 'Geographic projection and force simulation'],
        ['Charts', 'Recharts 2.15', 'React charting library'],
        ['Animation', 'Framer Motion 12', 'React animation library'],
        ['AI/LLM', 'z-ai-web-dev-sdk', 'AI chat completions for the assistant'],
        ['Auth', 'NextAuth.js v4', 'Authentication framework (available)'],
    ],
    col_widths=[avail*0.18, avail*0.30, avail*0.52]
))
story.append(Paragraph('Table 1: Complete Technology Stack', s_caption))

story.append(h2('3.2 Development Tooling'))
story.append(body(
    'The project uses Bun as the JavaScript runtime and package manager, providing faster '
    'installations and script execution compared to npm. ESLint is configured for code quality '
    'enforcement with Next.js-specific rules. Prisma CLI handles database schema management '
    'with the db push command for rapid prototyping. The development server runs on port 3000 '
    'with output logged to dev.log for debugging. A Caddy-based gateway handles port '
    'forwarding for external access, with the XTransformPort query parameter mechanism for '
    'routing requests to different service ports.'
))

story.append(h2('3.3 Data Visualization Libraries'))
story.append(body(
    'The platform uses three complementary visualization libraries, each serving a distinct '
    'purpose. D3.js (specifically d3-geo and d3-force modules) powers the geographic Karnataka '
    'map and the criminal network graph. The geoMercator projection converts GeoJSON coordinates '
    'to SVG paths, while geoPath generates the actual path data for rendering. The d3-force '
    'module provides physics-based node layout for the network visualization, using forceLink, '
    'forceManyBody, forceCenter, and forceCollide to create an organic, readable graph layout. '
    'Recharts provides the statistical charts in the Trends tab, including bar charts, area '
    'charts, and line charts with proper axis labels, tooltips, and responsive containers. '
    'Framer Motion handles all UI animations including tab transitions, card enter/exit '
    'animations, and the spring-animated tab underline indicator.'
))

# ═══════════════════════════════════════════════════════════════════════
# 4. SYSTEM ARCHITECTURE
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('4. System Architecture'))

story.append(h2('4.1 Application Architecture'))
story.append(body(
    'CrimeSight AI follows a monolithic architecture with clear separation between the '
    'frontend presentation layer and the backend API layer, both served by a single Next.js '
    'application. The frontend is a single-page application (SPA) rendered entirely on the '
    'client side, with the main entry point at src/app/page.tsx. The backend consists of '
    '17 API route handlers organized under src/app/api/, each following the Next.js App '
    'Router convention of exporting named HTTP method functions (GET, POST). The data access '
    'layer (src/lib/dal.ts) provides cached lookup maps and enrichment functions that are '
    'shared across API routes. The database layer uses Prisma Client (src/lib/db.ts) with '
    'a singleton pattern to prevent connection leaks during development hot-reloading.'
))

story.append(h2('4.2 Request Flow'))
story.append(body(
    'When a user interacts with the application, the flow follows a clear pattern. Client-side '
    'React components use the native fetch API to make HTTP requests to Next.js API routes. '
    'The API routes receive the request, query the SQLite database through Prisma Client, '
    'enrich the results using the Data Access Layer (dal.ts) to resolve foreign key references '
    'into human-readable names, and return JSON responses. The frontend receives the JSON, '
    'updates component state, and React re-renders the affected UI elements. For the AI chat '
    'feature, the API route additionally calls the z-ai-web-dev-sdk to generate LLM-powered '
    'responses with database context injected into the prompt.'
))

story.append(h2('4.3 Data Access Layer (DAL)'))
story.append(body(
    'Because the Prisma schema does not define explicit @relation directives between models '
    '(a deliberate design choice to match the legacy database structure), foreign key '
    'relationships are resolved manually through a fetch-then-merge pattern implemented in '
    'src/lib/dal.ts. This module provides lazy-loaded, module-scoped cached Map objects for '
    'each lookup entity (District, Unit, CrimeType, CrimeCategory, Act, Section, Employee, '
    'Rank, Designation, EvidenceType, VehicleType, UserRole). The enrichCases function accepts '
    'an array of case objects and resolves their district_rowid and crime_type_rowid fields '
    'into human-readable district_name and crime_type_name values by joining against the cached '
    'lookup maps. Helper functions like parseDatetime, extractHour, and extractMonth handle '
    'the non-standard datetime formats found in the legacy data. The clearLookups function '
    'resets all caches, called at the start of each request to ensure data freshness.'
))

story.append(h2('4.4 Frontend Component Architecture'))
story.append(body(
    'The frontend is organized into a main page component (page.tsx) that manages tab '
    'navigation and global state, and five specialized tab components in the '
    'src/components/crimesight/ directory. Each tab component is fully self-contained, '
    'managing its own data fetching, state, and rendering. The page component provides the '
    'shared header (with brand, live stats, clock, and LIVE indicator), tab navigation bar '
    '(with Framer Motion animated underline), and the AI chat bar footer. The AnimatePresence '
    'component from Framer Motion provides smooth fade transitions when switching between tabs. '
    'The boot screen component uses sessionStorage gating to show a loading animation only '
    'once per session, creating a professional "system initialization" experience on first visit.'
))

# ═══════════════════════════════════════════════════════════════════════
# 5. DATA ARCHITECTURE
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('5. Data Architecture'))

story.append(h2('5.1 Database Overview'))
story.append(body(
    'The CrimeSight AI database uses SQLite as the storage engine, accessed through Prisma ORM. '
    'The database file is located at db/custom.db and contains 8,353 case records along with '
    'associated master data and sub-entity records. The schema is defined in prisma/schema.prisma '
    'and contains 24 Prisma models organized into four logical groups: Master Data, Crime '
    'Taxonomy, Case Management, and Investigation. All models use String-typed ROWID fields '
    'as primary keys (UUIDs), with standard audit fields (CREATORID, CREATEDTIME, MODIFIEDTIME) '
    'on every model. This design mirrors the legacy KSP database structure while providing '
    'type-safe access through Prisma.'
))

story.append(h2('5.2 Master Data Models (7 models)'))
story.append(body(
    'The master data group contains reference tables that store organizational hierarchy and '
    'lookup values. These models are relatively static and are heavily cached in the Data Access '
    'Layer for performance.'
))

story.append(make_table(
    ['Model', 'Description', 'Key Fields'],
    [
        ['State', 'Indian state reference', 'state_name, state_code, is_active'],
        ['District', 'Karnataka district reference', 'district_name, district_code, state_rowid'],
        ['Unit', 'Police stations and units', 'unit_name, unit_type, district_rowid, latitude, longitude'],
        ['Rank', 'Police officer ranks', 'rank_name, hierarchy, rank_code'],
        ['Designation', 'Officer designations', 'designation_name, sort_order, designation_code'],
        ['UserRole', 'System user roles', 'role_name, role_code, description'],
        ['Employee', 'Police personnel', 'full_name, badge_number, rank_rowid, unit_rowid, role_rowid'],
    ],
    col_widths=[avail*0.15, avail*0.35, avail*0.50]
))
story.append(Paragraph('Table 2: Master Data Models', s_caption))

story.append(h2('5.3 Crime Taxonomy Models (5 models)'))
story.append(body(
    'The crime taxonomy group defines the classification system used to categorize criminal '
    'offenses. These models provide the hierarchical structure for crime type classification, '
    'legal act references, and evidence/vehicle categorization.'
))

story.append(make_table(
    ['Model', 'Description', 'Key Fields'],
    [
        ['CrimeType', 'Types of crimes (Theft, Murder, etc.)', 'crime_type_name, crime_type_code'],
        ['CrimeCategory', 'Broad crime categories', 'crime_category_name, crime_category_code'],
        ['Act', 'Legal acts (IPC, CrPC, etc.)', 'act_name, act_code'],
        ['Section', 'Specific sections of acts', 'section_code, section_title, act_rowid'],
        ['EvidenceType', 'Types of evidence', 'evidence_type_name, evidence_type_code'],
        ['VehicleType', 'Vehicle classifications', 'vehicle_type_name, vehicle_type_code'],
    ],
    col_widths=[avail*0.15, avail*0.40, avail*0.45]
))
story.append(Paragraph('Table 3: Crime Taxonomy Models', s_caption))

story.append(h2('5.4 Case Management Models (8 models)'))
story.append(body(
    'The case management group contains the core operational models. CaseMaster is the central '
    'entity, linked to all other models through foreign key references (stored as String ROWIDs '
    'without explicit Prisma relations). Each case can have multiple suspects, victims, witnesses, '
    'evidence items, properties, and vehicles. The model also supports AI-enhanced fields '
    '(ai_risk_score, ai_summary) for future ML integration.'
))

story.append(make_table(
    ['Model', 'Description', 'Key Fields'],
    [
        ['CaseMaster', 'Central case/FIR record', 'fir_number, crime_type_rowid, district_rowid, latitude, longitude, case_priority, case_status, ai_risk_score'],
        ['Suspect', 'Accused persons', 'suspect_name, gender, age, occupation, is_repeat_offender'],
        ['Victim', 'Victim information', 'victim_name, gender, age, injury_details, statement'],
        ['Witness', 'Witness information', 'witness_name, witness_type, statement'],
        ['Evidence', 'Collected evidence', 'evidence_name, file_url, forensic_status'],
        ['Property', 'Seized/involved property', 'property_name, property_type, estimated_value'],
        ['Vehicle', 'Involved vehicles', 'vehicle_number, make, model, chassis_number'],
    ],
    col_widths=[avail*0.13, avail*0.25, avail*0.62]
))
story.append(Paragraph('Table 4: Case Management Models', s_caption))

story.append(h2('5.5 Investigation Models (4 models)'))
story.append(body(
    'The investigation group tracks the post-FIR lifecycle of a case, including arrests, '
    'charge-sheet filings, investigation activities, and case assignments to officers.'
))

story.append(make_table(
    ['Model', 'Description', 'Key Fields'],
    [
        ['ArrestSurrender', 'Arrest records', 'arrest_type, arrest_datetime, arresting_officer_rowid'],
        ['Chargesheet', 'Court charge-sheet filings', 'filing_date, court_name, chargesheet_number'],
        ['InvestigationActivity', 'Investigation activity log', 'activity_type, activity_description, officer_rowid'],
        ['CaseAssignment', 'Case-to-officer assignments', 'assigned_to_rowid, assigned_by_rowid, assignment_status'],
    ],
    col_widths=[avail*0.18, avail*0.30, avail*0.52]
))
story.append(Paragraph('Table 5: Investigation Models', s_caption))

story.append(h2('5.6 Case Priority and Status Values'))
story.append(body(
    'The CaseMaster model uses controlled vocabulary for two critical fields. Case priority '
    'values are: Critical, High, Medium, and Low. These determine the visual treatment of '
    'cases in the map view (color-coded pins) and feed into the AI risk scoring algorithm. '
    'Case status values represent the lifecycle stages: Open, Under Investigation, Charge Sheet '
    'Filed, and Closed. These are used for filtering in the Cases tab and for calculating '
    'active investigation counts in the dashboard statistics.'
))

# ═══════════════════════════════════════════════════════════════════════
# 6. FEATURE SPECIFICATIONS
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('6. Feature Specifications'))

# --- 6.1 CRIME MAP ---
story.append(h2('6.1 Crime Map Tab'))
story.append(body(
    'The Crime Map tab is the most complex and visually impactful feature of CrimeSight AI. '
    'It provides a real, geographically accurate interactive map of Karnataka state with all '
    '31 districts rendered as SVG polygons using D3.js geoMercator projection. The map supports '
    'two view modes: a state-level overview showing all districts color-coded by case volume, '
    'and a district-level drill-down view showing individual case locations, police stations, '
    'and crime hotspots.'
))

story.append(h3('6.1.1 Geographic Rendering'))
story.append(body(
    'The map is built using real GeoJSON data stored in public/karnataka.geojson, containing '
    '27 district features with Polygon and MultiPolygon geometries. The D3 geoMercator projection '
    'is configured with fitSize to fill the SVG container, and geoPath generates SVG path '
    'strings from the projected features. A ResizeObserver attached to the container div '
    'dynamically recalculates the projection and re-renders the SVG when the container size '
    'changes, ensuring the map remains responsive across different screen sizes and panel widths.'
))
story.append(body(
    'A critical name-mapping system (GEOJSON_TO_DB) bridges the gap between GeoJSON district '
    'names and database district names. For example, the GeoJSON uses "Bangalore Urban" while '
    'the database uses "Bengaluru Urban", and "Gulbarga" in the GeoJSON maps to "Kalaburagi" '
    'in the database. This mapping ensures that statistics from the API are correctly matched '
    'to the geographic features on the map. Currently, 27 of Karnataka\'s 31 districts have '
    'valid GeoJSON polygons; four districts (Chikkaballapur, Ramanagara, Yadgir, and '
    'Vijayanagara) are not displayed due to missing or broken polygon geometries in the source data.'
))

story.append(h3('6.1.2 Color Coding System'))
story.append(body(
    'Districts are color-coded using a percentile-based three-tier system that provides '
    'instant visual threat assessment. The system calculates the 33rd percentile (p33) and '
    '66th percentile (p66) of the total case counts across all districts. Districts with case '
    'counts below p33 are colored green (#22c55e), indicating relatively low crime volume. '
    'Districts between p33 and p66 are colored yellow (#eab308), indicating moderate crime '
    'volume. Districts above p66 are colored red (#ef4444), indicating high crime volume. '
    'This approach is superior to fixed thresholds because it automatically adapts to the '
    'actual data distribution, ensuring meaningful visual differentiation regardless of the '
    'overall crime rate.'
))

story.append(h3('6.1.3 District Drill-Down'))
story.append(body(
    'When a user clicks on a district in the state view, the system transitions to a detailed '
    'drill-down view for that district. The D3 projection is reconfigured using fitExtent to '
    'zoom into the selected district\'s geographic bounds, filling the SVG viewport with just '
    'that district\'s polygon. The system simultaneously fetches detailed data from the '
    '/api/map/district-detail endpoint, which returns: all cases in the district (with FIR number, '
    'location, coordinates, crime type, priority, status, and date); all police stations in the '
    'district (with name, type, address, and coordinates); and computed location clusters '
    '(areas with multiple cases, with aggregated coordinates and FIR lists).'
))

story.append(h3('6.1.4 Map Markers and Overlays'))
story.append(body(
    'In drill-down view, three types of markers are rendered on top of the district polygon. '
    'Case pins are placed at each case\'s latitude/longitude coordinates, color-coded by priority '
    '(red for Critical, orange for High, yellow for Medium, green for Low), with Critical-priority '
    'pins featuring a pulsing CSS animation to draw immediate attention. Police station markers '
    'are rendered as blue shield icons at each station\'s coordinates. Location clusters are '
    'displayed as amber-colored circles sized proportionally to the number of cases in that area, '
    'providing an instant visual indication of crime density hotspots. A hover tooltip on each '
    'district in the state view displays the district name, case count, and a "Click to explore" '
    'prompt. A back button returns to the state-level view.'
))

story.append(h3('6.1.5 Right Information Panel'))
story.append(body(
    'The map tab includes a right-side information panel that provides contextual details. '
    'In state view, the panel shows a District Overview section listing all districts with '
    'their case counts (clicking a district name selects it on the map and triggers drill-down), '
    'plus a Threat Alerts section listing high-priority and critical cases. In district drill-down '
    'view, the panel shows: a District Intelligence section with key stats (total cases, active, '
    'critical) in a grid layout; a Crime Breakdown section with horizontal bars showing the count '
    'of each crime type in the district; a Crime Hotspots section with expandable area cards, '
    'each listing individual cases within that area; and a Police Stations section listing all '
    'stations in the district with their addresses.'
))

# --- 6.2 NETWORK ---
story.append(h2('6.2 Criminal Network Tab'))
story.append(body(
    'The Network tab provides a force-directed graph visualization of criminal connections, '
    'revealing relationships between suspects and cases that would be difficult to identify '
    'in tabular data. The visualization is rendered on an HTML5 Canvas element for '
    'high-performance rendering of large graphs.'
))

story.append(h3('6.2.1 Graph Data and Construction'))
story.append(body(
    'The graph is constructed from the suspect and case data in the database. The /api/network/graph '
    'endpoint identifies suspects who appear in multiple cases (repeat offenders) and creates '
    'graph nodes for both suspects and cases, with edges linking each suspect to their associated '
    'cases. Multi-case suspects are prioritized, and up to 50 additional single-case suspects '
    'are included for visual density. Each node carries metadata: suspect nodes include name, '
    'repeat-offender flag, and case count; case nodes include the FIR number and crime type. '
    'The graph typically contains 100-200 nodes and 150-300 edges.'
))

story.append(h3('6.2.2 D3 Force Simulation'))
story.append(body(
    'The graph layout is computed using D3\'s forceSimulation with four force types. forceLink '
    'creates spring-like connections between linked nodes, with a configurable distance of 80px. '
    'forceManyBody applies a repulsive charge between all nodes to prevent overlap. forceCenter '
    'keeps the graph centered in the viewport. forceCollide adds a circular collision radius '
    'of 25px to each node, preventing visual overlap. The simulation runs on each animation '
    'frame, with nodes rendered as colored circles (teal for suspects, slate for cases) and '
    'edges rendered as semi-transparent lines. Repeat offenders are visually distinguished '
    'with a red ring around their node.'
))

story.append(h3('6.2.3 Interactive Features'))
story.append(body(
    'The network graph supports several interactive features. Users can zoom in/out using '
    'mouse wheel or control buttons, pan by clicking and dragging the background, and click '
    'on individual nodes to see detailed information in a side panel. Hovering over a node '
    'highlights it and dims other nodes, making it easier to trace connections. A controls '
    'panel provides zoom in, zoom out, fit-to-screen, reset, and crosshair (re-center) buttons. '
    'The right panel displays a Repeat Offenders list fetched from /api/network/repeat-offenders, '
    'showing each repeat offender\'s name, age, gender, occupation, address, and a clickable '
    'list of their associated cases with crime type, district, and status.'
))

# --- 6.3 AI ANALYSIS ---
story.append(h2('6.3 AI Analysis Tab'))
story.append(body(
    'The AI Analysis tab provides two AI-powered analytical features: an Anomaly Detection '
    'dashboard that identifies statistical outliers in the crime data, and a Risk Score '
    'assessment that computes composite risk levels for individual cases.'
))

story.append(h3('6.3.1 Anomaly Detection'))
story.append(body(
    'The anomaly detection engine, implemented in the /api/ai/anomalies endpoint, uses four '
    'complementary detection algorithms to identify unusual patterns in the crime data. '
    'First, District Crime Spikes: compares each district\'s total case count against the '
    'state-wide average, flagging districts that exceed 1.5x the average (warning severity) '
    'or 2x the average (critical severity). Second, Crime Type Outliers: for each district, '
    'compares the ratio between the most prevalent and second-most prevalent crime types, '
    'flagging districts where one crime type dominates by more than 3x (warning) or 5x '
    '(critical). Third, Temporal Anomalies: identifies months where crime counts exceed '
    '1.5x the monthly average, with severity escalating from info to warning to critical '
    'based on the magnitude of the spike. Fourth, Priority Concentration: identifies districts '
    'with disproportionately high numbers of critical/high-priority cases compared to the '
    'district average. Anomalies are sorted by severity (critical first) and limited to the '
    'top 10 for display.'
))

story.append(h3('6.3.2 Risk Scoring'))
story.append(body(
    'The risk scoring engine, implemented in /api/ai/risk-scores, computes a composite risk '
    'score for each case based on four factors. The base score is derived from a severity '
    'mapping that assigns point values to crime types (Murder=9, Robbery=8, Burglary=7, '
    'Drug Offence=7, Cyber Crime=6, Assault=6, Fraud=5, Theft=4, Missing Person=3, '
    'Traffic Offence=2). A priority bonus adds 0-3 points based on the case priority level '
    '(Critical=3, High=2, Medium=1, Low=0). A repeat offender bonus adds 2 points if any '
    'suspect in the case is flagged as a repeat offender. A status bonus adds 1 point if the '
    'case is still under investigation. The final score is capped at 10 and classified into '
    'risk levels: Critical (score >= 9), High (>= 7), Medium (>= 5), and Low (< 5). The '
    'endpoint returns a summary count by level and the top 50 critical/high-risk cases.'
))

story.append(h3('6.3.3 AI Analysis Tab UI'))
story.append(body(
    'The AI Analysis tab features an idle-state neural network SVG animation that creates a '
    'visually engaging "thinking" display when no analysis is running. The animation renders '
    '18 nodes with pulsing connections on an SVG canvas using requestAnimationFrame for smooth '
    '60fps animation. The anomaly detection results are displayed as severity-coded cards with '
    'type badges (spike, pattern, outlier), district names, descriptions, and metrics. The risk '
    'score summary is shown as a horizontal bar chart with color-coded segments for each risk '
    'level. A "Run Analysis" button triggers a loading state and refreshes the data. The entire '
    'component uses Framer Motion for smooth entry/exit transitions on the analysis cards.'
))

# --- 6.4 TRENDS ---
story.append(h2('6.4 Crime Trends Tab'))
story.append(body(
    'The Trends tab provides four distinct analytical visualizations of crime data, each '
    'designed to reveal different temporal and categorical patterns. All charts are built '
    'with Recharts and use a consistent dark-theme styling with emerald accents.'
))

story.append(h3('6.4.1 Overview Statistics Cards'))
story.append(body(
    'At the top of the Trends tab, four animated stat cards display key metrics: Total Crime '
    'Types (unique crime categories in the database), Peak Crime Hour (the hour of day with '
    'the highest crime occurrence rate), Top District (the district with the most cases), and '
    'Monthly Average (the average number of cases per month). These cards use Framer Motion '
    'staggered entry animations and color-coded icons for quick visual scanning.'
))

story.append(h3('6.4.2 Crime Type Distribution (Bar Chart)'))
story.append(body(
    'A horizontal bar chart displays the count of cases for each crime type, sorted from '
    'highest to lowest. The chart uses the full Recharts BarChart component with responsive '
    'container, custom tooltips, and individual bar coloring based on relative magnitude. '
    'Data is fetched from /api/trends/crime-types which aggregates all cases by crime type '
    'and returns them sorted by count. The chart provides an immediate visual understanding '
    'of which crime types are most prevalent across the state.'
))

story.append(h3('6.4.3 Monthly Crime Trend (Area Chart)'))
story.append(body(
    'An area chart shows the monthly trend of crime occurrences over time, using the '
    'complaint_datetime field from each case. Data is fetched from /api/trends/monthly which '
    'groups cases by YYYY-MM and returns a time-ordered array. The chart uses a gradient fill '
    'and a reference line at the average to quickly identify months above or below the norm. '
    'This visualization helps identify seasonal patterns and long-term trends in crime rates.'
))

story.append(h3('6.4.4 Time-of-Day Analysis (Bar Chart)'))
story.append(body(
    'A 24-hour bar chart shows the distribution of crimes across hours of the day, using the '
    'occurrence_datetime field. Data is fetched from /api/trends/time-of-day which pre-computes '
    'counts for all 24 hours (00:00 through 23:00). The chart highlights the peak crime hours '
    'with accent-colored bars, helping officers understand when crimes are most likely to occur '
    'and plan patrol schedules accordingly.'
))

story.append(h3('6.4.5 District Comparison (Bar Chart)'))
story.append(body(
    'A vertical bar chart compares total crime counts across all districts, sorted from highest '
    'to lowest. Data is fetched from /api/trends/district-comparison which groups cases by '
    'district and returns them sorted by count. The chart provides a quick comparative view '
    'of crime distribution across the state, making it easy to identify the most affected districts.'
))

# --- 6.5 CASES ---
story.append(h2('6.5 Case Management Tab'))
story.append(body(
    'The Cases tab provides a full-featured case management interface with search, filtering, '
    'pagination, and a detailed case view dialog. It serves as the operational hub for officers '
    'who need to browse, search, and inspect individual cases.'
))

story.append(h3('6.5.1 Case Listing'))
story.append(body(
    'Cases are displayed in a table format with columns for FIR Number, Crime Type, District, '
    'Status (color-coded badge), Priority (color-coded badge), and Date. The table supports '
    'client-side pagination with configurable page size (default 20 cases per page), '
    'navigable via Previous/Next buttons and a page indicator showing current position. Data '
    'is fetched from /api/cases with server-side pagination, meaning only the requested page '
    'of data is transferred over the network.'
))

story.append(h3('6.5.2 Search and Filtering'))
story.append(body(
    'The search bar supports real-time FIR number search using a debounced input handler. '
    'Four filter dropdowns allow narrowing cases by: District (dynamically populated from '
    '/api/districts), Crime Type (dynamically populated from /api/master/crime-type), '
    'Status (Open, Under Investigation, Charge Sheet Filed, Closed), and Priority (Critical, '
    'High, Medium, Low). Filters are applied server-side by passing query parameters to the '
    '/api/cases endpoint, ensuring efficient filtering even with large datasets. A "Clear All" '
    'button resets all filters simultaneously.'
))

story.append(h3('6.5.3 Case Creation'))
story.append(body(
    'A "New FIR" button opens a dialog form for creating new cases. The form requires three '
    'mandatory fields: District (dropdown), Crime Type (dropdown), and Priority (dropdown). '
    'Optional fields include Place of Occurrence and Complaint Mode. On submission, the system '
    'auto-generates a unique FIR number in the format FIR/YYYY/KSP/NNNN (where NNNN is a '
    'zero-padded sequential number) and creates a new CaseMaster record with status "Under '
    'Investigation". The new case immediately appears in the listing.'
))

story.append(h3('6.5.4 Case Detail View'))
story.append(body(
    'Clicking on a case row opens a detailed view dialog that fetches comprehensive case '
    'information from /api/cases/[id]. This endpoint performs a complex multi-table join, '
    'fetching the case master record plus all associated sub-entities: suspects, victims, '
    'witnesses, evidence items, properties, vehicles, arrest records, chargesheet, investigation '
    'activities, and case assignments. The detail view presents this information in a '
    'well-organized layout with sections for each entity type, all enriched with human-readable '
    'names resolved from lookup tables (district names, crime type names, officer names, etc.).'
))

# --- 6.6 AI CHAT ---
story.append(h2('6.6 AI Chat Assistant'))
story.append(body(
    'The AI Chat Assistant is a persistent, always-visible component at the bottom of the '
    'application. It provides a natural-language interface for querying crime data using an '
    'LLM powered by the z-ai-web-dev-sdk.'
))

story.append(h3('6.6.1 Chat Interface'))
story.append(body(
    'The chat bar appears as a compact single-line input field at the bottom of the screen, '
    'with a blinking emerald cursor, a "Crimesight AI Query >" label, a Send button, and an '
    'expand/collapse toggle. When the user sends their first message, the bar automatically '
    'expands to reveal a 208px-tall chat history area above the input field. The chat history '
    'shows user messages (right-aligned, emerald left border) and AI responses (left-aligned, '
    'cyan left border), each with a timestamp. Error messages appear with a red left border. '
    'A typing indicator with three animated dots and "Analyzing" text appears while the AI '
    'is processing. All transitions are animated with Framer Motion.'
))

story.append(h3('6.6.2 Context-Aware AI Responses'))
story.append(body(
    'The /api/ai/chat endpoint implements a keyword-based context injection system. When a '
    'user question contains keywords like "district", "area", or "region", the endpoint queries '
    'the database for district-level case counts and injects this data into the LLM prompt. '
    'Questions about crime types trigger a crime type distribution query. Questions about '
    'repeat offenders trigger a suspect aggregation query. For general questions, the system '
    'injects aggregate statistics (total cases, active investigations, arrests, chargesheets). '
    'This ensures that the AI responses are grounded in actual database content rather than '
    'generating generic or hallucinated answers.'
))

# ═══════════════════════════════════════════════════════════════════════
# 7. API ENDPOINTS
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('7. API Endpoints'))
story.append(body(
    'CrimeSight AI exposes 17 RESTful API endpoints organized into six functional groups. '
    'All endpoints follow the Next.js App Router convention and return JSON responses. '
    'Each endpoint is documented below with its HTTP method, URL path, query parameters, '
    'and response structure.'
))

story.append(h2('7.1 Dashboard'))
story.append(make_table(
    ['Method', 'Endpoint', 'Description'],
    [
        ['GET', '/api/dashboard', 'Aggregate stats, recent cases, threat alerts'],
    ],
    col_widths=[avail*0.10, avail*0.30, avail*0.60]
))
story.append(Paragraph('Table 6: Dashboard API', s_caption))
story.append(body(
    'Returns: stats object (totalCases, activeInvestigations, arrests, chargesheets, districts, '
    'officers), alerts array (high-priority cases with district, crime type, FIR, date), '
    'recentCases array (latest 10 cases), and hasRepeatAlerts boolean.'
))

story.append(h2('7.2 Cases'))
story.append(make_table(
    ['Method', 'Endpoint', 'Parameters', 'Description'],
    [
        ['GET', '/api/cases', 'page, limit, search, district, status, priority', 'List cases with pagination and filters'],
        ['POST', '/api/cases', 'Body: district_rowid, crime_type_rowid, case_priority, place_of_occurrence, complaint_mode', 'Create a new FIR'],
        ['GET', '/api/cases/[id]', 'id (path)', 'Get full case detail with all sub-entities'],
    ],
    col_widths=[avail*0.08, avail*0.18, avail*0.36, avail*0.38]
))
story.append(Paragraph('Table 7: Cases API', s_caption))

story.append(h2('7.3 Map'))
story.append(make_table(
    ['Method', 'Endpoint', 'Parameters', 'Description'],
    [
        ['GET', '/api/map/stats', 'None', 'Per-district stats (total, active, critical, byType)'],
        ['GET', '/api/map/district-detail', 'district (query)', 'Cases, stations, clusters for a district'],
    ],
    col_widths=[avail*0.08, avail*0.25, avail*0.22, avail*0.45]
))
story.append(Paragraph('Table 8: Map API', s_caption))

story.append(h2('7.4 Network'))
story.append(make_table(
    ['Method', 'Endpoint', 'Description'],
    [
        ['GET', '/api/network/graph', 'Nodes and edges for force-directed graph'],
        ['GET', '/api/network/repeat-offenders', 'Repeat offender profiles with case history'],
    ],
    col_widths=[avail*0.10, avail*0.35, avail*0.55]
))
story.append(Paragraph('Table 9: Network API', s_caption))

story.append(h2('7.5 Trends'))
story.append(make_table(
    ['Method', 'Endpoint', 'Description'],
    [
        ['GET', '/api/trends/monthly', 'Monthly case counts (YYYY-MM format)'],
        ['GET', '/api/trends/time-of-day', '24-hour crime distribution'],
        ['GET', '/api/trends/crime-types', 'Case counts by crime type'],
        ['GET', '/api/trends/district-comparison', 'Case counts by district'],
    ],
    col_widths=[avail*0.10, avail*0.38, avail*0.52]
))
story.append(Paragraph('Table 10: Trends API', s_caption))

story.append(h2('7.6 AI Analysis'))
story.append(make_table(
    ['Method', 'Endpoint', 'Description'],
    [
        ['GET', '/api/ai/anomalies', 'Statistical anomaly detection results'],
        ['GET', '/api/ai/risk-scores', 'Composite risk scores for all cases'],
        ['POST', '/api/ai/chat', 'Body: {question: string} - AI chat with DB context'],
    ],
    col_widths=[avail*0.10, avail*0.35, avail*0.55]
))
story.append(Paragraph('Table 11: AI Analysis API', s_caption))

story.append(h2('7.7 Master Data'))
story.append(make_table(
    ['Method', 'Endpoint', 'Valid [type] Values'],
    [
        ['GET', '/api/master/[type]', 'rank, designation, user-role, crime-type, crime-category, act, section, evidence-type, vehicle-type, district, unit'],
        ['GET', '/api/districts', 'None - returns all districts with case stats'],
        ['GET', '/api/districts/[id]', 'id (path) - district detail with enriched cases'],
    ],
    col_widths=[avail*0.10, avail*0.30, avail*0.60]
))
story.append(Paragraph('Table 12: Master Data API', s_caption))

# ═══════════════════════════════════════════════════════════════════════
# 8. UI/UX DESIGN SYSTEM
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('8. UI/UX Design System'))

story.append(h2('8.1 Design Philosophy'))
story.append(body(
    'CrimeSight AI uses a dark-themed, professional design system optimized for law enforcement '
    'use in control rooms and operations centers. The design prioritizes information density, '
    'readability in low-light environments, and rapid visual scanning. The UI avoids flashy '
    'or gimmicky effects in favor of clean, data-focused presentation. All interactive elements '
    'have clear visual affordances and feedback. The emerald green accent color (#10b981) '
    'is used consistently as the primary action and highlight color, providing visual coherence '
    'across all components.'
))

story.append(h2('8.2 Color System'))
story.append(make_table(
    ['Element', 'Color', 'Usage'],
    [
        ['Background', '#030712', 'Main application background (very dark blue-gray)'],
        ['Card Surface', '#111118', 'Card and panel backgrounds'],
        ['Border', 'white/[0.06]', 'Subtle borders between sections'],
        ['Primary Accent', '#10b981', 'Emerald green for active states, buttons, highlights'],
        ['Text Primary', '#e2e8f0', 'Main body text (light gray)'],
        ['Text Muted', '#64748b', 'Secondary text, labels, captions'],
        ['Critical', '#ef4444', 'Critical priority, errors, high-risk indicators'],
        ['Warning', '#eab308', 'Medium priority, caution indicators'],
        ['Success', '#22c55e', 'Low priority, positive indicators'],
        ['Info', '#06b6d4', 'Informational indicators, AI responses'],
    ],
    col_widths=[avail*0.20, avail*0.20, avail*0.60]
))
story.append(Paragraph('Table 13: UI Color System', s_caption))

story.append(h2('8.3 Layout Structure'))
story.append(body(
    'The application uses a fixed-height viewport layout with three zones. The header zone '
    '(shrink-0) contains the brand identity, live statistics counters, clock, LIVE indicator, '
    'and tab navigation bar with a spring-animated underline. The main content zone '
    '(flex-1, min-h-0, overflow-y-auto) hosts the active tab component with custom scrollbar '
    'styling. The footer zone (shrink-0) contains the AI Chat Bar. This layout ensures that '
    'the header and footer are always visible regardless of content scroll position, which is '
    'critical for a monitoring/analytics application. The custom scrollbar uses thin, '
    'subtle styling that integrates with the dark theme without being distracting.'
))

story.append(h2('8.4 Animation System'))
story.append(body(
    'Animations are implemented with Framer Motion and serve functional purposes rather than '
    'being purely decorative. The tab underline uses layoutId="tab-line" with spring physics '
    '(stiffness: 400, damping: 30) to create a smooth, physical sliding effect when switching '
    'tabs. Tab content transitions use AnimatePresence with mode="wait" and opacity fade '
    '(0.2s duration) to prevent visual jarring during tab switches. Cards in the Trends and '
    'AI Analysis tabs use staggered entry animations (staggerChildren: 0.07) with a spring-like '
    'ease curve [0.22, 1, 0.36, 1] for a polished reveal effect. The boot screen uses a '
    'progress bar with opacity fade-out on completion.'
))

story.append(h2('8.5 Boot Screen'))
story.append(body(
    'The application features a boot screen that displays on first visit, showing the '
    'CrimeSight AI logo, a loading progress bar that fills over 1.3 seconds, and a '
    '"LOADING SYSTEMS..." text with percentage counter. The boot screen is gated by '
    'sessionStorage: once the user has seen it, it is skipped on subsequent page loads '
    'within the same browser session. The implementation uses a lazy state initializer '
    '(useState with a function) to safely read sessionStorage without causing hydration '
    'mismatches in the Next.js SSR environment.'
))

# ═══════════════════════════════════════════════════════════════════════
# 9. FILE STRUCTURE
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('9. Project File Structure'))

story.append(body(
    'The project follows the standard Next.js App Router structure with clear separation '
    'between API routes, page components, shared components, utility libraries, and database '
    'configuration. Below is the complete file structure with descriptions of each file.'
))

story.append(code(
    'src/<br/>'
    '  app/<br/>'
    '    page.tsx              # Main page with header, tabs, boot screen<br/>'
    '    layout.tsx             # Root layout<br/>'
    '    globals.css            # Design tokens, custom scrollbar<br/>'
    '    api/<br/>'
    '      dashboard/route.ts     # Aggregate stats<br/>'
    '      cases/route.ts         # List/Create cases<br/>'
    '      cases/[id]/route.ts     # Case detail<br/>'
    '      map/stats/route.ts       # District map stats<br/>'
    '      map/district-detail/route.ts # District drill-down<br/>'
    '      network/graph/route.ts     # Network graph data<br/>'
    '      network/repeat-offenders/route.ts # Repeat offenders<br/>'
    '      trends/monthly/route.ts    # Monthly trends<br/>'
    '      trends/time-of-day/route.ts  # Hourly distribution<br/>'
    '      trends/crime-types/route.ts  # Crime type counts<br/>'
    '      trends/district-comparison/route.ts # District comparison<br/>'
    '      ai/anomalies/route.ts     # Anomaly detection<br/>'
    '      ai/risk-scores/route.ts    # Risk scoring<br/>'
    '      ai/chat/route.ts         # AI chat (LLM)<br/>'
    '      master/[type]/route.ts    # Generic master data<br/>'
    '      districts/route.ts       # All districts<br/>'
    '      districts/[id]/route.ts    # District detail<br/>'
    '  components/<br/>'
    '    crimesight/<br/>'
    '      crime-map-tab.tsx       # Map with D3 GeoJSON<br/>'
    '      network-tab.tsx         # Force-directed graph<br/>'
    '      ai-intel-tab.tsx         # Anomaly + Risk UI<br/>'
    '      trends-tab.tsx          # Recharts analytics<br/>'
    '      cases-tab.tsx           # Case management<br/>'
    '      ai-chat-bar.tsx          # AI chat footer<br/>'
    '    ui/                      # 45+ shadcn/ui components<br/>'
    '  lib/<br/>'
    '    db.ts                   # Prisma client singleton<br/>'
    '    dal.ts                  # Data access layer<br/>'
    '    utils.ts                  # Utility functions<br/>'
    'prisma/<br/>'
    '  schema.prisma              # 24-model database schema<br/>'
    'public/<br/>'
    '  karnataka.geojson            # 27-district GeoJSON<br/>'
    'db/<br/>'
    '  custom.db                  # SQLite database (8,353 cases)'
))
story.append(Paragraph('Listing 1: Complete project file structure', s_caption))

# ═══════════════════════════════════════════════════════════════════════
# 10. DEPLOYMENT GUIDE
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('10. Deployment Guide'))

story.append(h2('10.1 Prerequisites'))
story.append(bullet('Node.js 18+ or Bun runtime'))
story.append(bullet('SQLite3 (bundled with Bun/Prisma)'))
story.append(bullet('Git for version control'))
story.append(bullet('Domain name and hosting platform'))

story.append(h2('10.2 Deployment Options'))
story.append(body(
    'The application can be deployed on multiple platforms depending on the team\'s '
    'infrastructure preferences and budget. Below are the recommended options, listed '
    'from simplest to most customizable.'
))

story.append(h3('10.2.1 Vercel (Recommended for Quick Deploy)'))
story.append(body(
    'Vercel provides the simplest deployment experience for Next.js applications. Push the '
    'code to a GitHub repository, connect the repo to Vercel, and deploy with zero '
    'configuration. Vercel automatically detects the Next.js framework, configures the build '
    'pipeline, and provides SSL certificates and a CDN. The SQLite database file needs to be '
    'stored in a persistent volume or migrated to a cloud database (Turso, PlanetScale) for '
    'production use, as Vercel\'s serverless functions have an ephemeral filesystem.'
))

story.append(h3('10.2.2 Docker Deployment'))
story.append(body(
    'For self-hosted deployments, the project can be containerized with Docker. The Dockerfile '
    'should use a multi-stage build: the first stage installs dependencies and builds the '
    'Next.js application (next build), and the second stage copies the build output, the '
    'public directory (including karnataka.geojson), and the SQLite database file into a '
    'minimal Node.js image. The container exposes port 3000 and can be deployed on any '
    'platform that supports Docker, including AWS ECS, Google Cloud Run, DigitalOcean App '
    'Platform, or a bare-metal server.'
))

story.append(h3('10.2.3 Railway or Fly.io'))
story.append(body(
    'Railway and Fly.io are modern deployment platforms that support both the Next.js '
    'application and a persistent SQLite volume. They provide automatic SSL, custom domains, '
    'and Git-based deployments. These platforms are well-suited for datathon demonstrations '
    'because they offer free tiers and rapid deployment from GitHub.'
))

story.append(h2('10.3 Environment Variables'))
story.append(body(
    'The application requires the following environment variables: DATABASE_URL pointing '
    'to the SQLite database file (e.g., "file:db/custom.db"); optionally, AUTH_SECRET for '
    'NextAuth.js if authentication is enabled; and optionally, any API keys required by the '
    'z-ai-web-dev-sdk for the AI chat feature.'
))

# ═══════════════════════════════════════════════════════════════════════
# 11. KNOWN LIMITATIONS & FUTURE WORK
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('11. Known Limitations & Future Work'))

story.append(h2('11.1 Current Limitations'))

story.append(h3('11.1.1 Missing District GeoJSON'))
story.append(body(
    'Four Karnataka districts (Chikkaballapur, Ramanagara, Yadgir, and Vijayanagara) do not '
    'have valid GeoJSON polygon geometries in the current dataset. These districts were '
    'attempted to be added but their polygon data caused D3\'s geoMercator projection to '
    'generate a "sphere outline" path that covered the entire SVG viewport, squishing all '
    '27 valid districts into tiny dots. The four districts were removed to preserve the map\'s '
    'usability. Future work should source accurate GeoJSON boundaries for these districts from '
    'official government GIS databases.'
))

story.append(h3('11.1.2 SQLite Scalability'))
story.append(body(
    'SQLite is an excellent choice for prototyping and single-server deployments but has '
    'limitations for production use: it does not support concurrent writes from multiple '
    'server instances, and performance degrades with very large datasets. For a production '
    'deployment serving multiple users, the database should be migrated to PostgreSQL or MySQL '
    'with Prisma\'s provider configuration change (a single line in schema.prisma).'
))

story.append(h3('11.1.3 No Authentication'))
story.append(body(
    'While NextAuth.js v4 is included as a dependency, the application does not currently '
    'implement authentication or authorization. In a production environment, role-based access '
    'control would be essential to restrict sensitive case information to authorized personnel.'
))

story.append(h2('11.2 Future Enhancements'))
story.append(bullet('<b>Real-time Data Streaming:</b> Implement WebSocket connections for live case updates, replacing the current polling-based approach.'))
story.append(bullet('<b>Mobile Application:</b> Develop a companion mobile app using React Native for field officers to report crimes and access intelligence on the go.'))
story.append(bullet('<b>Predictive Analytics:</b> Integrate machine learning models (time-series forecasting, hotspot prediction) to move from descriptive to predictive analytics.'))
story.append(bullet('<b>Advanced Network Analysis:</b> Implement community detection algorithms (Louvain, Label Propagation) to automatically identify criminal organizations.'))
story.append(bullet('<b>Geospatial Clustering:</b> Replace the basic area-based clustering with DBSCAN or HDBSCAN algorithms for more accurate hotspot detection.'))
story.append(bullet('<b>Multi-language Support:</b> Add Kannada language support for officers who prefer the local language.'))
story.append(bullet('<b>Case Timeline:</b> Add a visual timeline view for each case showing all activities, arrests, and evidence collection events chronologically.'))
story.append(bullet('<b>Export and Reporting:</b> Add PDF/Excel export capabilities for case reports, district summaries, and analytical dashboards.'))
story.append(bullet('<b>Complete GeoJSON Coverage:</b> Source accurate polygon data for all 31 Karnataka districts from official government GIS databases.'))

# ═══════════════════════════════════════════════════════════════════════
# 12. DATA MODEL RELATIONSHIPS
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('12. Data Model Relationships'))
story.append(body(
    'The CrimeSight AI data model follows a hub-and-spoke design centered on the CaseMaster '
    'table. While the Prisma schema does not define explicit @relation directives (to match '
    'the legacy database structure), the logical relationships are maintained through ROWID '
    'foreign key references. The CaseMaster record stores rowid references to District, '
    'CrimeType, CrimeCategory, Act, Section, Unit, State, Employee (investigation officer), '
    'and Employee (creator). Seven sub-entity tables (Suspect, Victim, Witness, Evidence, '
    'Property, Vehicle, InvestigationActivity) reference back to CaseMaster via case_rowid. '
    'The ArrestSurrender table references both CaseMaster (case_rowid) and Employee '
    '(arresting_officer_rowid). The CaseAssignment table references CaseMaster and two '
    'Employee records (assigned_to and assigned_by). The Evidence table also references '
    'EvidenceType and Employee (collected_by).'
))
story.append(body(
    'This design allows the system to reconstruct the complete context of any case through '
    'a series of database queries, as demonstrated by the /api/cases/[id] endpoint which '
    'performs 10 parallel database queries to fetch all related data for a single case. '
    'The Data Access Layer (dal.ts) then resolves all ROWID references into human-readable '
    'names using the cached lookup maps, producing a fully enriched response that the frontend '
    'can display without additional lookups.'
))

# ═══════════════════════════════════════════════════════════════════════
# 13. GEOJSON INTEGRATION DETAIL
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('13. GeoJSON Integration Detail'))
story.append(body(
    'The geographic map feature is one of the most technically complex components of CrimeSight '
    'AI. This section provides additional detail on the GeoJSON integration that was not '
    'covered in the feature specification.'
))

story.append(h2('13.1 GeoJSON Data Source'))
story.append(body(
    'The Karnataka district boundaries are stored in public/karnataka.geojson as a standard '
    'GeoJSON FeatureCollection. Each feature has a "ST_NM" property (state name, "Karnataka") '
    'and a "DISTRICT" property containing the district name. The geometry types are Polygon '
    'and MultiPolygon, using WGS84 coordinates (longitude, latitude). The file contains 27 '
    'valid district features covering the geographic area of Karnataka state.'
))

story.append(h2('13.2 Name Mapping System'))
story.append(body(
    'A critical bridge between the GeoJSON data and the database is the GEOJSON_TO_DB mapping '
    'object defined in crime-map-tab.tsx. This mapping handles discrepancies between the '
    'district names used in the GeoJSON file and those stored in the database. The following '
    'mappings are defined in the system.'
))

story.append(make_table(
    ['GeoJSON Name', 'Database Name'],
    [
        ['Bangalore Urban', 'Bengaluru Urban'],
        ['Bangalore Rural', 'Bengaluru Rural'],
        ['Gulbarga', 'Kalaburagi'],
        ['Mysore', 'Mysuru'],
        ['Chikmagalur', 'Chikkamagaluru'],
        ['Bellary', 'Ballari'],
        ['Shimoga', 'Shivamogga'],
        ['Chamarajanagar', 'Chamarajanagara'],
    ],
    col_widths=[avail*0.45, avail*0.55]
))
story.append(Paragraph('Table 14: GeoJSON-to-Database Name Mappings', s_caption))

story.append(h2('13.3 Projection Configuration'))
story.append(body(
    'The D3 geoMercator projection is configured to fit the full Karnataka state within the '
    'SVG viewport. The fitSize function scales and translates the projection so that the '
    'geoBounds of all features exactly fill the specified width and height. In drill-down mode, '
    'fitExtent is used with padding to zoom into the selected district\'s bounds with some '
    'margin. The projection is recalculated whenever the container size changes, detected via '
    'a ResizeObserver, ensuring the map remains properly scaled during window resizes and '
    'panel toggles.'
))

# ═══════════════════════════════════════════════════════════════════════
# 14. CONCLUSION
# ═══════════════════════════════════════════════════════════════════════
story.append(h1('14. Conclusion'))
story.append(body(
    'CrimeSight AI represents a comprehensive approach to modernizing crime data analytics '
    'for the Karnataka State Police. The platform successfully demonstrates the integration '
    'of multiple advanced technologies: geographic information systems (D3.js GeoJSON rendering), '
    'network analysis (d3-force simulation), statistical anomaly detection, AI-powered risk '
    'scoring, natural-language query interfaces, and responsive data visualization. The '
    '24-model database schema captures the full complexity of criminal case management, from '
    'FIR registration through investigation and charge-sheeting.'
))
story.append(body(
    'The platform is designed as a working prototype that showcases what is possible when '
    'modern web technologies are applied to law enforcement data. The modular architecture '
    'allows each component to be independently enhanced, replaced, or extended. The 17 API '
    'endpoints provide a solid foundation for future integration with external systems, '
    'mobile applications, and real-time data feeds. With the addition of authentication, '
    'a production database, and the future enhancements outlined in this document, CrimeSight '
    'AI has the potential to evolve from a datathon prototype into a production-grade '
    'intelligence platform for the Karnataka State Police.'
))

# ━━ BUILD ━━
doc.multiBuild(story, onLaterPages=add_page_number, onFirstPage=lambda c,d: None)
print(f'PDF generated: {OUTPUT}')