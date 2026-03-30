import { useState, useEffect, useMemo } from 'react'
import { useStore } from '../store/useStore'
import { toast } from '../components/Toast'
import Topbar from '../components/Topbar'
import OutreachPanel from '../components/OutreachPanel'
import { ScoreBadge } from '../components/Badges'

const STATUS_OPTIONS = ['new','contacted','meeting','proposal','won','lost']

function toCSV(leads) {
  const h = ['Name','Category','Address','Phone','Website','Email','Reviews','Rating','Score','Status','Problems','Notes']
  const rows = leads.map(l => [l.name,l.category,l.address,l.phone,l.website,l.email||'',l.reviews,l.rating,l.score,l.status,(l.signals||[]).join('; '),l.userNotes||''])
  return [h,...rows].map(r => r.map(c => `"${String(c||'').replace(/"/g,'""')}"`).join(',')).join('\n')
}
function download(content, name, type) {
  const b = new Blob([content],{type:type+';charset=utf-8;'})
  const a = document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; a.click()
}

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'score-9', label: '🔥 Score 9–10' },
  { id: 'score-7', label: '⚡ Score 7–8' },
  { id: 'no-website', label: '🌐 No Website' },
  { id: 'favorites', label: '⭐ Favorites' },
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'won', label: '🏆 Won' },
]

export default function Leads() {
  const { leads, settings, updateLeadStatus, toggleFavorite, saveNote, deleteLead, deleteBulk, fetchLeads } = useStore()
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState('score')
  const [sortAsc, setSortAsc] = useState(false)
  const [page, setPage] = useState(1)
  const [expandedId, setExpandedId] = useState(null)
  const [selected, setSelected] = useState(new Set())

  const perPage = settings.perPage || 25

  useEffect(() => { fetchLeads() }, [])

  const filtered = useMemo(() => {
    let data = [...leads]
    if (search) {
      const q = search.toLowerCase()
      data = data.filter(l =>
        (l.name||'').toLowerCase().includes(q) ||
        (l.phone||'').includes(q) ||
        (l.category||'').toLowerCase().includes(q) ||
        (l.address||'').toLowerCase().includes(q) ||
        (l.website||'').toLowerCase().includes(q)
      )
    }
    if (filter === 'score-9') data = data.filter(l => l.score >= 9)
    else if (filter === 'score-7') data = data.filter(l => l.score >= 7 && l.score < 9)
    else if (filter === 'no-website') data = data.filter(l => !l.website)
    else if (filter === 'favorites') data = data.filter(l => l.favorite)
    else if (['new','contacted','meeting','proposal','won','lost'].includes(filter)) data = data.filter(l => l.status === filter)

    data.sort((a, b) => {
      let va, vb
      switch (sortKey) {
        case 'name': va = (a.name||'').toLowerCase(); vb = (b.name||'').toLowerCase(); break
        case 'reviews': va = a.reviews; vb = b.reviews; break
        case 'rating': va = a.rating; vb = b.rating; break
        default: va = a.score; vb = b.score
      }
      return typeof va === 'string'
        ? (sortAsc ? va.localeCompare(vb) : vb.localeCompare(va))
        : (sortAsc ? va - vb : vb - va)
    })
    return data
  }, [leads, filter, search, sortKey, sortAsc])

  const totalPages = Math.ceil(filtered.length / perPage) || 1
  const paged = filtered.slice((page - 1) * perPage, page * perPage)

  function toggleSort(key) {
    if (sortKey === key) setSortAsc(v => !v)
    else { setSortKey(key); setSortAsc(true) }
    setPage(1)
  }

  function handleSelectAll(e) {
    if (e.target.checked) setSelected(new Set(paged.map(l => l.id)))
    else setSelected(new Set())
  }

  async function bulkDelete() {
    if (!selected.size) return
    if (!window.confirm(`Delete ${selected.size} lead(s)?`)) return
    await deleteBulk([...selected])
    setSelected(new Set())
    toast('🗑️', `Deleted ${selected.size} leads`)
  }

  const SortTh = ({ k, children }) => (
    <th onClick={() => toggleSort(k)} style={{ cursor: 'pointer' }}>
      {children} {sortKey === k ? (sortAsc ? '↑' : '↓') : ''}
    </th>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Topbar title="🗂️ All Leads" subtitle={`${filtered.length} leads in view`} />
      <div className="page-content">
        {/* toolbar */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <input
            className="input" style={{ maxWidth: 260 }}
            placeholder="🔍  Search leads..."
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }}
          />
          {selected.size > 0 && (
            <button className="btn btn-danger btn-sm" onClick={bulkDelete}>
              🗑️ Delete {selected.size}
            </button>
          )}
          <button
            className="btn btn-secondary btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() => download(toCSV(filtered), 'leads.csv', 'text/csv')}
          >
            📥 Export CSV
          </button>
        </div>

        {/* filter chips */}
        <div className="filter-bar">
          {FILTERS.map(f => (
            <button
              key={f.id}
              className={`filter-chip${filter === f.id ? ' active' : ''}`}
              onClick={() => { setFilter(f.id); setPage(1) }}
            >
              {f.label}
            </button>
          ))}
        </div>

        {paged.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state__icon">🔍</div>
            <div className="empty-state__title">No leads found</div>
            <p className="empty-state__desc">Adjust filters or mine a new batch.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="checkbox-cell">
                    <input type="checkbox" onChange={handleSelectAll} checked={selected.size === paged.length && paged.length > 0} />
                  </th>
                  <th>⭐</th>
                  <SortTh k="name">Business</SortTh>
                  <th>Phone</th>
                  <th>Website</th>
                  <SortTh k="reviews">Reviews</SortTh>
                  <SortTh k="rating">Rating</SortTh>
                  <SortTh k="score">Score</SortTh>
                  <th>Status</th>
                  <th>Problems</th>
                  <th>Notes</th>
                  <th>Scripts</th>
                </tr>
              </thead>
              <tbody>
                {paged.map(l => (
                  <>
                    <tr key={l.id} style={{ background: selected.has(l.id) ? 'var(--amber-50)' : undefined }}>
                      <td className="checkbox-cell">
                        <input
                          type="checkbox"
                          checked={selected.has(l.id)}
                          onChange={e => {
                            const s = new Set(selected)
                            e.target.checked ? s.add(l.id) : s.delete(l.id)
                            setSelected(s)
                          }}
                        />
                      </td>
                      <td>
                        <button className={`fav-btn${l.favorite ? ' active' : ''}`} onClick={() => toggleFavorite(l.id)}>⭐</button>
                      </td>
                      <td>
                        <strong>{l.name}</strong>
                        {l.category && <><br /><small style={{color:'var(--text-muted)'}}>{l.category}</small></>}
                        {l.address && <><br /><small style={{color:'var(--text-muted)'}}>📍{l.address}</small></>}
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
                        <select
                          className="status-select"
                          value={l.status}
                          onChange={e => updateLeadStatus(l.id, e.target.value)}
                        >
                          {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase()+s.slice(1)}</option>)}
                        </select>
                      </td>
                      <td>
                        <div className="problem-tags">
                          {(l.signals||[]).slice(0,3).map((s,i) => <span key={i} className="tag tag--red">{s}</span>)}
                        </div>
                      </td>
                      <td>
                        <input
                          className="inline-note"
                          defaultValue={l.userNotes || ''}
                          placeholder="Add note..."
                          onBlur={e => saveNote(l.id, e.target.value)}
                        />
                      </td>
                      <td>
                        <button
                          className={`expand-btn${expandedId===l.id?' open':''}`}
                          onClick={() => setExpandedId(expandedId===l.id ? null : l.id)}
                        >
                          Scripts <span className="arrow">▼</span>
                        </button>
                      </td>
                    </tr>
                    {expandedId === l.id && (
                      <tr key={l.id+'-out'}>
                        <td colSpan={12} style={{padding:0}}>
                          <OutreachPanel lead={l} />
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="pagination__btn" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}>‹</button>
            {Array.from({length: Math.min(7, totalPages)}, (_, i) => {
              const p = page <= 4 ? i+1 : page-3+i
              if (p < 1 || p > totalPages) return null
              return <button key={p} className={`pagination__btn${page===p?' active':''}`} onClick={() => setPage(p)}>{p}</button>
            })}
            <button className="pagination__btn" onClick={() => setPage(p => Math.min(totalPages, p+1))} disabled={page === totalPages}>›</button>
            <span className="pagination__info">Page {page} of {totalPages} • {filtered.length} leads</span>
          </div>
        )}
      </div>
    </div>
  )
}
