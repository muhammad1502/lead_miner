import { useState } from 'react'
import Topbar from '../components/Topbar'
import { toast } from '../components/Toast'

function genQueries(niche, city) {
  const y = new Date().getFullYear()
  return [
    `"grand opening" "${niche}" "${city}"`,
    `"now open" "${niche}" "${city}"`,
    `"just opened" "${niche}" "${city}"`,
    `"new ${niche}" "${city}" ${y}`,
    `"coming soon" "${niche}" "${city}"`,
    `"ribbon cutting" "${niche}" "${city}"`,
    `site:facebook.com "grand opening" "${niche}" "${city}"`,
    `site:instagram.com "now open" "${niche}" "${city}"`,
    `site:yelp.com "newly opened" "${niche}" "${city}"`,
    `"${niche}" "${city}" "opening" ${y}`,
    `"${city}" "new" "${niche}" "opening soon"`,
    `"${niche}" "${city}" site:google.com/maps`,
  ]
}

export default function NewBiz() {
  const [niche, setNiche] = useState('')
  const [city, setCity] = useState('')
  const [queries, setQueries] = useState([])

  function generate() {
    if (!niche || !city) { toast('⚠️', 'Enter niche and city first.'); return }
    setQueries(genQueries(niche, city))
    toast('✅', `${genQueries(niche, city).length} search queries generated!`)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Topbar title="🔍 New Biz Search" subtitle="Generate Google search queries to find new businesses" />
      <div className="page-content">
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="form-row" style={{ marginBottom: 14 }}>
            <div className="form-group">
              <label className="form-label">Niche / Industry</label>
              <input className="input" placeholder="e.g. dentists, roofers..." value={niche} onChange={e => setNiche(e.target.value)} />
            </div>
            <div className="form-group">
              <label className="form-label">City</label>
              <input className="input" placeholder="e.g. Dallas" value={city} onChange={e => setCity(e.target.value)} onKeyDown={e => e.key === 'Enter' && generate()} />
            </div>
          </div>
          <button className="btn btn-primary" onClick={generate}>🔍 Generate Queries</button>
        </div>

        {queries.length > 0 && (
          <div className="card">
            <div style={{ fontWeight: 700, marginBottom: 14, fontSize: 15 }}>
              🎯 {queries.length} Search Queries for "{niche}" in "{city}"
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {queries.map((q, i) => (
                <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 12px', background: 'var(--amber-50)', borderRadius: 8, border: '1px solid var(--border)' }}>
                  <span style={{ color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, minWidth: 20 }}>{i + 1}</span>
                  <code style={{ flex: 1, fontSize: 12.5, color: 'var(--amber-800)' }}>{q}</code>
                  <a
                    href={`https://www.google.com/search?q=${encodeURIComponent(q)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    Open →
                  </a>
                  <button
                    className="copy-btn"
                    onClick={() => {
                      navigator.clipboard.writeText(q)
                      toast('📋', 'Query copied!')
                    }}
                  >
                    Copy
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
