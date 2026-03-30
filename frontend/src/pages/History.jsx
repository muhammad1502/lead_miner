import { useEffect } from 'react'
import { useStore } from '../store/useStore'
import Topbar from '../components/Topbar'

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

export default function History() {
  const { batches, fetchBatches } = useStore()
  useEffect(() => { fetchBatches() }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Topbar title="🕐 Mining History" subtitle="All past scraping sessions" />
      <div className="page-content">
        {batches.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">📂</div>
            <div className="empty-state__title">No batches yet</div>
            <p className="empty-state__desc">Run a mining session to see history here.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Batch</th><th>Niche</th><th>City</th>
                  <th>Found</th><th>Qualified</th><th>When</th>
                </tr>
              </thead>
              <tbody>
                {batches.map(b => (
                  <tr key={b.id}>
                    <td><strong>{b.name}</strong></td>
                    <td>{b.niche}</td>
                    <td>{b.city}</td>
                    <td>{b.total_parsed}</td>
                    <td>
                      <span className="tag tag--green">{b.qualified}</span>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      {timeAgo(b.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
