export function ScoreBadge({ score }) {
  const cls = score >= 9 ? 'score-badge--high' : score >= 5 ? 'score-badge--medium' : 'score-badge--low'
  return <span className={`score-badge ${cls}`}>{score}</span>
}

export function StatusBadge({ status }) {
  return <span className={`status-badge ${status}`}>{status}</span>
}

export function esc(s = '') {
  const d = document.createElement('div')
  d.textContent = s
  return d.innerHTML
}
