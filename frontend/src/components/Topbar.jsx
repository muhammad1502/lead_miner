import { useStore } from '../store/useStore'

export default function Topbar({ title, subtitle }) {
  const { leads, settings } = useStore()
  const qualified = leads.filter(l => l.score >= (settings.minScore || 1)).length

  return (
    <header className="topbar">
      <div style={{ flex: 1 }}>
        <div className="topbar__title">{title}</div>
        {subtitle && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{subtitle}</div>}
      </div>
      <div className="topbar__stats">
        <span><strong>{leads.length}</strong> leads</span>
        <span><strong>{qualified}</strong> qualified</span>
      </div>
    </header>
  )
}
