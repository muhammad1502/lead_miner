import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'
import Topbar from '../components/Topbar'
import { toast } from '../components/Toast'

const FIELDS = [
  { key: 'minScore',      label: 'Minimum Target Score',   min: 0, max: 10, step: 1, tip: 'Leads scoring at or above this are considered "qualified"' },
  { key: 'noWebsite',     label: 'No Website Score',        min: 0, max: 10, step: 0.5, tip: 'Points added when a business has no website' },
  { key: 'noReviews',     label: 'No Reviews Score',        min: 0, max: 10, step: 0.5, tip: 'Points added when reviews < 5' },
  { key: 'fewReviews',    label: 'Few Reviews Score',       min: 0, max: 10, step: 0.5, tip: 'Points added when reviews 5–14' },
  { key: 'lowRating',     label: 'Low Rating Score',        min: 0, max: 10, step: 0.5, tip: 'Points added for rating 3.5–4.1★' },
  { key: 'veryLowRating', label: 'Very Low Rating Score',   min: 0, max: 10, step: 0.5, tip: 'Points added for rating < 3.5★' },
  { key: 'unclaimed',     label: 'Unclaimed Profile Score', min: 0, max: 10, step: 0.5, tip: 'Points added if Google profile appears unclaimed' },
  { key: 'perPage',       label: 'Leads Per Page',          min: 10, max: 100, step: 5, tip: 'How many leads to show per page in the table' },
]

export default function Settings() {
  const { settings, saveSettings, fetchSettings } = useStore()
  const [form, setForm] = useState({})
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetchSettings().then(s => setForm(s))
  }, [])

  async function handleSave() {
    setSaving(true)
    try {
      await saveSettings(form)
      toast('✅', 'Settings saved!')
    } catch {
      toast('❌', 'Failed to save settings.')
    }
    setSaving(false)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Topbar title="⚙️ Settings" subtitle="Scoring weights and display preferences" />
      <div className="page-content">
        <div className="card" style={{ maxWidth: 640 }}>
          <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 20 }}>Scoring Configuration</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {FIELDS.map(f => (
              <div key={f.key}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <label className="form-label" style={{ textTransform: 'none', fontSize: 13, color: 'var(--text-primary)', fontWeight: 600 }}>
                    {f.label}
                  </label>
                  <span style={{ fontWeight: 800, fontSize: 15, color: 'var(--amber-700)', minWidth: 36, textAlign: 'right' }}>
                    {form[f.key] ?? settings[f.key] ?? f.min}
                  </span>
                </div>
                <input
                  type="range"
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  value={form[f.key] ?? settings[f.key] ?? f.min}
                  onChange={e => setForm(prev => ({ ...prev, [f.key]: f.step < 1 ? parseFloat(e.target.value) : parseInt(e.target.value) }))}
                  style={{ width: '100%', accentColor: 'var(--amber-500)' }}
                />
                <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 3 }}>{f.tip}</div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 28, display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : '💾 Save Settings'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => {
                const defaults = { noWebsite:3, fewReviews:2, noReviews:3, lowRating:1.5, veryLowRating:2.5, unclaimed:2, minScore:1, perPage:25 }
                setForm(defaults)
              }}
            >
              Reset Defaults
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
