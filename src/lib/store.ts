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

  // ── Date Range Filter ──
  dateFrom: string  // ISO date string or '' for no filter
  dateTo: string    // ISO date string or '' for no filter
  setDateRange: (from: string, to: string) => void
  clearDateRange: () => void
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
  navigateToSuspect: (name) => set({ selectedSuspectName: name, activeTab: 'most-wanted' }),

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

  // ── Date Range Filter ──
  dateFrom: '',
  dateTo: '',
  setDateRange: (from, to) => set({ dateFrom: from, dateTo: to }),
  clearDateRange: () => set({ dateFrom: '', dateTo: '' }),
}))