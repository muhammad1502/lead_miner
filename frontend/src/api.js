const BASE = '/api'

async function req(method, path, body) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' },
  }
  if (body !== undefined) opts.body = JSON.stringify(body)
  const res = await fetch(BASE + path, opts)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }))
    throw new Error(err.error || res.statusText)
  }
  return res.json()
}

export const api = {
  // Health
  health: () => req('GET', '/health'),

  // Leads
  getLeads: () => req('GET', '/leads'),
  getLead: (id) => req('GET', `/leads/${id}`),
  createLeads: (leads) => req('POST', '/leads', Array.isArray(leads) ? leads : [leads]),
  updateLead: (id, data) => req('PUT', `/leads/${id}`, data),
  deleteLead: (id) => req('DELETE', `/leads/${id}`),
  deleteLeadsBulk: (ids) => req('POST', '/leads/bulk-delete', { ids }),

  // Batches
  getBatches: () => req('GET', '/batches'),
  createBatch: (batch) => req('POST', '/batches', batch),

  // Activity
  getActivity: (limit = 100) => req('GET', `/activity?limit=${limit}`),
  addActivity: (icon, text) => req('POST', '/activity', { icon, text }),

  // Settings
  getSettings: () => req('GET', '/settings'),
  saveSettings: (data) => req('PUT', '/settings', data),

  // Scrape
  startScrape: (niche, city) => req('POST', '/scrape/start', { niche, city }),
  getScrapeStatus: (jobId) => req('GET', `/scrape/status?job_id=${jobId}`),
}
