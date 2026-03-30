import { create } from 'zustand'
import { api } from '../api'

export const useStore = create((set, get) => ({
  // ─── State ────────────────────────────────────────────────────
  leads: [],
  batches: [],
  activity: [],
  settings: {},
  serverOnline: false,
  loading: false,

  // ─── Init ─────────────────────────────────────────────────────
  async init() {
    try {
      await api.health()
      set({ serverOnline: true })
      await Promise.all([
        get().fetchLeads(),
        get().fetchBatches(),
        get().fetchActivity(),
        get().fetchSettings(),
      ])
    } catch {
      set({ serverOnline: false })
    }
  },

  // ─── Leads ────────────────────────────────────────────────────
  async fetchLeads() {
    const leads = await api.getLeads()
    set({ leads })
    return leads
  },

  async updateLeadStatus(id, status) {
    await api.updateLead(id, { status })
    set(s => ({ leads: s.leads.map(l => l.id === id ? { ...l, status } : l) }))
  },

  async toggleFavorite(id) {
    const lead = get().leads.find(l => l.id === id)
    if (!lead) return
    const fav = !lead.favorite
    await api.updateLead(id, { favorite: fav })
    set(s => ({ leads: s.leads.map(l => l.id === id ? { ...l, favorite: fav } : l) }))
  },

  async saveNote(id, note) {
    await api.updateLead(id, { user_notes: note })
    set(s => ({ leads: s.leads.map(l => l.id === id ? { ...l, userNotes: note } : l) }))
  },

  async deleteLead(id) {
    await api.deleteLead(id)
    set(s => ({ leads: s.leads.filter(l => l.id !== id) }))
  },

  async deleteBulk(ids) {
    await api.deleteLeadsBulk(ids)
    set(s => ({ leads: s.leads.filter(l => !ids.includes(l.id)) }))
  },

  async saveScrapedLeads(rawLeads) {
    const existing = get().leads
    const all = [...existing, ...rawLeads]
    set({ leads: all })
  },

  // ─── Batches ──────────────────────────────────────────────────
  async fetchBatches() {
    const batches = await api.getBatches()
    set({ batches })
  },

  // ─── Activity ─────────────────────────────────────────────────
  async fetchActivity() {
    const activity = await api.getActivity()
    set({ activity })
  },

  async addActivity(icon, text) {
    await api.addActivity(icon, text)
    const activity = await api.getActivity()
    set({ activity })
  },

  // ─── Settings ─────────────────────────────────────────────────
  async fetchSettings() {
    const settings = await api.getSettings()
    set({ settings })
    return settings
  },

  async saveSettings(data) {
    const settings = await api.saveSettings(data)
    set({ settings })
    return settings
  },
}))
