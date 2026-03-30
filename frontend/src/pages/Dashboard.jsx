import { useEffect } from 'react'
import { useStore } from '../store/useStore'
import Topbar from '../components/Topbar'
import { useNavigate } from 'react-router-dom'

function timeAgo(iso) {
  if (!iso) return ''
  const d = Date.now() - new Date(iso).getTime()
  const m = d / 60000
  if (m < 1) return 'just now'
  if (m < 60) return Math.floor(m) + 'm ago'
  const h = m / 60
  if (h < 24) return Math.floor(h) + 'h ago'
  return Math.floor(h / 24) + 'd ago'
}

export default function Dashboard() {
  const { leads, settings, activity, fetchLeads, fetchActivity } = useStore()
  const navigate = useNavigate()

  useEffect(() => {
    fetchLeads()
    fetchActivity()
  }, [])

  const minScore = settings.minScore || 1
  const qualified = leads.filter(l => l.score >= minScore)
  const avgScore = leads.length ? (leads.reduce((s, l) => s + l.score, 0) / leads.length).toFixed(1) : '0'
  const won = leads.filter(l => l.status === 'won').length
  const top = [...leads].sort((a, b) => b.score - a.score).slice(0, 5)

  // Score distribution chart (1–10)
  const dist = Array(10).fill(0)
  leads.forEach(l => { if (l.score >= 1 && l.score <= 10) dist[l.score - 1]++ })
  const maxBar = Math.max(...dist, 1)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Topbar title="Dashboard" subtitle="Your lead mining overview" />
      <div className="page-content">
        {/* KPI Row */}
        <div className="kpi-grid" style={{ marginBottom: 24 }}>
          <div className="kpi-card">
            <div className="kpi-card__icon">📊</div>
            <div className="kpi-card__value">{leads.length}</div>
            <div className="kpi-card__label">Total Leads</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card__icon">🎯</div>
            <div className="kpi-card__value kpi-card__value--green">{qualified.length}</div>
            <div className="kpi-card__label">Qualified</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card__icon">⭐</div>
            <div className="kpi-card__value">{avgScore}</div>
            <div className="kpi-card__label">Avg Score</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-card__icon">🏆</div>
            <div className="kpi-card__value kpi-card__value--blue">{won}</div>
            <div className="kpi-card__label">Won</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          {/* Score chart */}
          <div className="card">
            <div style={{ fontWeight: 700, marginBottom: 16, fontSize: 14 }}>Score Distribution</div>
            <div className="bar-chart" style={{ marginBottom: 22 }}>
              {dist.map((c, i) => (
                <div
                  key={i}
                  className="bar-chart__bar"
                  style={{ height: `${(c / maxBar) * 100}%` }}
                  title={`Score ${i + 1}: ${c} leads`}
                >
                  <span className="bar-chart__bar-label">{i + 1}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Activity Feed */}
          <div className="card" style={{ maxHeight: 280, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontWeight: 700, marginBottom: 12, fontSize: 14 }}>Activity Feed</div>
            <div className="activity-feed" style={{ overflow: 'auto', flex: 1 }}>
              {activity.length === 0 && (
                <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No activity yet. Start mining!</div>
              )}
              {activity.slice(0, 8).map(a => (
                <div key={a.id} className="activity-item">
                  <div className="activity-icon">{a.icon}</div>
                  <div className="activity-text" dangerouslySetInnerHTML={{ __html: a.text }} />
                  <div className="activity-time">{timeAgo(a.created_at)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Top Leads */}
        <div className="card">
          <div style={{ fontWeight: 700, marginBottom: 16, fontSize: 14 }}>🔥 Top Scored Leads</div>
          {top.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">📡</div>
              <div className="empty-state__title">No leads yet</div>
              <p className="empty-state__desc">Go to Mine Leads to extract your first batch!</p>
              <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/analyze')}>
                ⛏️ Start Mining
              </button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
              {top.map(l => (
                <div
                  key={l.id}
                  className="card"
                  style={{ cursor: 'pointer', padding: 14, border: '1.5px solid var(--border)' }}
                  onClick={() => navigate('/leads')}
                >
                  <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>{l.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 8 }}>{l.category}</div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {l.phone ? '📞' : ''} {l.website ? '🌐' : ''}
                    </span>
                    <span className={`score-badge ${l.score >= 9 ? 'score-badge--high' : 'score-badge--medium'}`}>{l.score}</span>
                  </div>
                  <div style={{ marginTop: 8, display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                    {l.signals?.slice(0, 2).map((s, i) => (
                      <span key={i} className="tag tag--red" style={{ fontSize: 10 }}>{s}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
