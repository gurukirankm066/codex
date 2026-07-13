import { create } from 'zustand'

export type TabValue = 'map' | 'dashboard' | 'trends' | 'network' | 'most-wanted' | 'cases' | 'ai'

interface CrimeSightState {
  // ── Navigation ──
  activeTab: TabValue
  setActiveTab: (tab: TabValue) => void

  // ── Cross-Tab Selections ──
  selectedFirId: string | null
  setSelectedFir: (id: string | null) => void
  navigateToFir: (id: string) => void

  selectedDistrict: string | null  // district ROWID
  setSelectedDistrict: (id: string | null) => void
  navigateToDistrict: (id: string) => void

  selectedSuspectName: string | null
  setSelectedSuspect: (name: string | null) => void
  navigateToSuspect: (name: string) => void

  // ── Narrative Arc Navigation ──
  activeNarrativeArc: string | null  // arc id (e.g. 'operation-black-lotus')
  setActiveNarrativeArc: (id: string | null) => void
  /** Navigate to Network tab and highlight this arc's cluster */
  navigateToArcNetwork: (arcId: string) => void
  /** Navigate to Cases tab and filter to this arc's FIRs */
  navigateToArcCases: (arcId: string) => void
  /** Navigate to Cases tab and auto-expand a specific FIR within an arc */
  navigateToArcFir: (arcId: string, firId: string) => void
  /** Clear all arc-related selections */
  clearArcSelection: () => void

  // ── Network Search ──
  networkSearchQuery: string
  setNetworkSearchQuery: (q: string) => void
  navigateToNetworkSearch: (q: string) => void

  // ── Ticker ──
  tickerItems: TickerItem[]
  setTickerItems: (items: TickerItem[]) => void

  // ── Live Feed ──
  lastAlertTime: string | null
  setLastAlertTime: (time: string) => void

  // ── Live Pulse (incremented when a new "case" arrives) ──
  livePulseCount: number
  incrementLivePulse: () => void

  // ── Date Range Filter ──
  dateFrom: string  // ISO date string or '' for no filter
  dateTo: string    // ISO date string or '' for no filter
  setDateRange: (from: string, to: string) => void
  clearDateRange: () => void

  // ── Suspect Dossier ──
  dossierOpen: boolean
  dossierSuspectName: string
  dossierSourceFir: string
  openDossier: (name: string, sourceFir?: string) => void
  closeDossier: () => void
}

export interface TickerItem {
  id: string
  fir: string
  district: string
  crimeType: string
  priority: string
  status: string
  date: string
}

export const useCrimeSightStore = create<CrimeSightState>((set, get) => ({
  // ── Navigation ──
  activeTab: 'map',
  setActiveTab: (tab) => set({ activeTab: tab }),

  // ── FIR Selection ──
  selectedFirId: null,
  setSelectedFir: (id) => set({ selectedFirId: id }),
  navigateToFir: (id) => set({ selectedFirId: id, activeTab: 'cases' }),

  // ── District Selection ──
  selectedDistrict: null,
  setSelectedDistrict: (id) => set({ selectedDistrict: id }),
  navigateToDistrict: (id) => set({ selectedDistrict: id, activeTab: 'map' }),

  // ── Suspect Selection ──
  selectedSuspectName: null,
  setSelectedSuspect: (name) => set({ selectedSuspectName: name }),
  navigateToSuspect: (name) => set({ selectedSuspectName: name, activeTab: 'network' }),

  // ── Narrative Arc Navigation ──
  activeNarrativeArc: null,
  setActiveNarrativeArc: (id) => set({ activeNarrativeArc: id }),
  navigateToArcNetwork: (arcId) => set({ activeNarrativeArc: arcId, activeTab: 'network' }),
  navigateToArcCases: (arcId) => set({ activeNarrativeArc: arcId, selectedFirId: null, activeTab: 'cases' }),
  navigateToArcFir: (arcId, firId) => set({ activeNarrativeArc: arcId, selectedFirId: firId, activeTab: 'cases' }),
  clearArcSelection: () => set({ activeNarrativeArc: null }),

  // ── Network Search ──
  networkSearchQuery: '',
  setNetworkSearchQuery: (q) => set({ networkSearchQuery: q }),
  navigateToNetworkSearch: (q) => set({ networkSearchQuery: q, activeTab: 'network' }),

  // ── Ticker ──
  tickerItems: [],
  setTickerItems: (items) => set({ tickerItems: items }),

  // ── Live Feed ──
  lastAlertTime: null,
  setLastAlertTime: (time) => set({ lastAlertTime: time }),

  // ── Live Pulse ──
  livePulseCount: 0,
  incrementLivePulse: () => set({ livePulseCount: Math.random() }),

  // ── Date Range Filter ──
  dateFrom: '',
  dateTo: '',
  setDateRange: (from, to) => set({ dateFrom: from, dateTo: to }),
  clearDateRange: () => set({ dateFrom: '', dateTo: '' }),

  // ── Suspect Dossier ──
  dossierOpen: false,
  dossierSuspectName: '',
  dossierSourceFir: '',
  openDossier: (name, sourceFir) => set({ dossierOpen: true, dossierSuspectName: name, dossierSourceFir: sourceFir ?? '' }),
  closeDossier: () => set({ dossierOpen: false, dossierSuspectName: '', dossierSourceFir: '' }),
}))