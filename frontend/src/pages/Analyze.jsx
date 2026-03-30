import { useState, useRef } from 'react'
import { useStore } from '../store/useStore'
import { api } from '../api'
import { toast } from '../components/Toast'
import Topbar from '../components/Topbar'
import OutreachPanel from '../components/OutreachPanel'
import { ScoreBadge } from '../components/Badges'

function toCSV(leads) {
  const h = ['Name','Category','Address','Phone','Website','Email','Reviews','Rating','Score','Status','Problems']
  const rows = leads.map(l => [l.name,l.category,l.address,l.phone,l.website,l.email||'',l.reviews,l.rating,l.score,l.status,( l.signals||[]).join('; ')])
  return [h,...rows].map(r => r.map(c => `"${String(c||'').replace(/"/g,'""')}"`).join(',')).join('\n')
}
function download(content, name, type) {
  const b = new Blob([content], {type: type+';charset=utf-8;'})
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click()
}

export default function Analyze() {
  const { fetchLeads, fetchBatches, settings } = useStore()
  const [niche, setNiche] = useState('')
  const [city, setCity] = useState('')
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [statusMsg, setStatusMsg] = useState('')
  const [showProgress, setShowProgress] = useState(false)
  const [results, setResults] = useState(null) // array of leads after job done
  const [expandedId, setExpandedId] = useState(null)
  const [showFallback, setShowFallback] = useState(false)
  const pollRef = useRef(null)

  async function startMining() {
    if (!niche || !city) { toast('⚠️', 'Enter niche and city first.'); return }
    setRunning(true); setShowProgress(true); setResults(null)
    setProgress(0); setStatusMsg('Connecting to local server...')

    try {
      const { job_id } = await api.startScrape(niche, city)
      pollRef.current = setInterval(async () => {
        try {
          const job = await api.getScrapeStatus(job_id)
          setProgress(job.progress || 0)
          setStatusMsg(job.message || 'Running...')
          if (job.status === 'complete' || job.status === 'error') {
            clearInterval(pollRef.current)
            setRunning(false)
            if (job.status === 'error') {
              toast('❌', 'Scrape error: ' + job.error)
              setStatusMsg('Error: ' + job.error)
            } else {
              toast('✅', `Done! ${job.leads?.length || 0} leads saved to database.`)
              // Refresh store from DB
              const fresh = await fetchLeads()
              await fetchBatches()
              // Show only leads from this batch (latest)
              setResults(fresh.slice(0, 20))
            }
          }
        } catch {}
      }, 1000)
    } catch (e) {
      setRunning(false)
      setStatusMsg('Connection failed — is start.bat running?')
      toast('❌', 'Cannot connect to local server. Start start.bat first.')
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Topbar title="⛏️ Mine Leads" subtitle="Deep-scrape Google Maps with the local Playwright engine" />
      <div className="page-content">

        {/* Main mining card */}
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="form-row" style={{ marginBottom: 14 }}>
            <div className="form-group">
              <label className="form-label">Niche / Industry</label>
              <input className="input" placeholder="e.g. dentists, roofers, cafes..." value={niche} onChange={e => setNiche(e.target.value)} disabled={running} />
            </div>
            <div className="form-group">
              <label className="form-label">City / Location</label>
              <input className="input" placeholder="e.g. Dallas, New York..." value={city} onChange={e => setCity(e.target.value)} disabled={running} onKeyDown={e => e.key === 'Enter' && startMining()} />
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            <button className="btn btn-primary btn-lg" style={{ flex: 1 }} onClick={startMining} disabled={running}>
              {running ? <><div className="spinner" />&nbsp;Mining...</> : '🚀 Start Deep Mining'}
            </button>
            <button className="fallback-toggle" onClick={() => setShowFallback(v => !v)}>
              Fallback Mode {showFallback ? '▲' : '▼'}
            </button>
          </div>

          {/* Progress */}
          {showProgress && (
            <div className="scrape-progress-box">
              <div className="scrape-progress-box__header">
                <span className="scrape-status-text">{statusMsg}</span>
                <span className="scrape-percent">{progress}%</span>
              </div>
              <div className="progress-bar-track">
                <div className="progress-bar-fill" style={{ width: progress + '%' }} />
              </div>
            </div>
          )}

          {/* Fallback */}
          {showFallback && (
            <div className="fallback-card" style={{ marginTop: 16 }}>
              <div style={{ fontWeight: 700, marginBottom: 8, fontSize: 13 }}>📋 Manual Clipboard Fallback</div>
              <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginBottom: 10 }}>
                If the server is offline, use this bookmarklet on Google Maps to extract leads manually.
                Copy the bookmarklet to your bookmarks bar, run it on a Google Maps search page, then paste the result below.
              </p>
              <textarea
                className="textarea"
                placeholder="Paste extracted JSON from bookmarklet here..."
                id="fallbackPaste"
                rows={4}
                style={{ marginBottom: 8 }}
              />
              <button className="btn btn-secondary btn-sm" onClick={() => {
                const raw = document.getElementById('fallbackPaste').value.trim()
                if (!raw) { toast('⚠️', 'Paste bookmarklet output first.'); return }
                try {
                  const parsed = JSON.parse(raw)
                  const leads = parsed.leadminer_data || parsed
                  if (!leads.length) throw new Error('No leads found')
                  toast('✅', `Imported ${leads.length} leads from clipboard!`)
                } catch {
                  toast('❌', 'Invalid format. Use the bookmarklet on Google Maps.')
                }
              }}>Import Clipboard Data</button>
            </div>
          )}
        </div>

        {/* Results Table */}
        {results && results.length > 0 && (
          <div className="card">
            <div className="section-header">
              <div>
                <div className="section-title" style={{ fontSize: 17 }}>🎯 Latest Batch Results</div>
                <div className="section-subtitle">Showing {results.length} most recent leads — all saved to database</div>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={() => download(toCSV(results), 'leads_export.csv', 'text/csv')}>
                📥 Export CSV
              </button>
            </div>

            <div className="kpi-grid" style={{ marginBottom: 20 }}>
              <div className="kpi-card">
                <div className="kpi-card__value">{results.length}</div>
                <div className="kpi-card__label">Found</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-card__value kpi-card__value--green">{results.filter(l=>l.score>=(settings.minScore||1)).length}</div>
                <div className="kpi-card__label">Qualified</div>
              </div>
              <div className="kpi-card">
                <div className="kpi-card__value">{results.length?(results.reduce((s,l)=>s+l.score,0)/results.length).toFixed(1):'0'}</div>
                <div className="kpi-card__label">Avg Score</div>
              </div>
            </div>

            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Business</th><th>Phone</th><th>Website</th><th>Reviews</th>
                    <th>Rating</th><th>Score</th><th>Problems</th><th>Scripts</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((l, i) => (
                    <>
                      <tr key={l.id}>
                        <td>
                          <strong>{l.name}</strong>
                          {l.category && <><br /><small style={{color:'var(--text-muted)'}}>{l.category}</small></>}
                          {l.email && <><br /><small style={{color:'var(--blue-500)'}}>✉ {l.email}</small></>}
                        </td>
                        <td>{l.phone || <span style={{color:'var(--text-muted)'}}>N/A</span>}</td>
                        <td>
                          {l.website
                            ? <a className="website-link" href={`https://${l.website}`} target="_blank" rel="noreferrer">{l.website}</a>
                            : <span className="no-website">None ✘</span>}
                        </td>
                        <td>{l.reviews}</td>
                        <td>{l.rating > 0 ? l.rating + '★' : 'N/A'}</td>
                        <td><ScoreBadge score={l.score} /></td>
                        <td>
                          <div className="problem-tags">
                            {(l.signals||[]).map((s,j) => <span key={j} className="tag tag--red">{s}</span>)}
                          </div>
                        </td>
                        <td>
                          <button
                            className={`expand-btn${expandedId === l.id ? ' open' : ''}`}
                            onClick={() => setExpandedId(expandedId === l.id ? null : l.id)}
                          >
                            Scripts <span className="arrow">▼</span>
                          </button>
                        </td>
                      </tr>
                      {expandedId === l.id && (
                        <tr>
                          <td colSpan={8} style={{padding: 0}}>
                            <OutreachPanel lead={l} />
                          </td>
                        </tr>
                      )}
                    </>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {results && results.length === 0 && (
          <div className="empty-state">
            <div className="empty-state__icon">😔</div>
            <div className="empty-state__title">No results returned</div>
            <p className="empty-state__desc">The scraper ran but found no businesses. Try a different niche or city.</p>
          </div>
        )}
      </div>
    </div>
  )
}
