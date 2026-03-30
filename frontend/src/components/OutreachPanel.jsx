import { useState } from 'react'
import { toast } from './Toast'

export default function OutreachPanel({ lead }) {
  const { outreach, name } = lead
  if (!outreach) return null

  function copyText(text) {
    navigator.clipboard.writeText(text).catch(() => {
      const ta = document.createElement('textarea')
      ta.value = text
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    })
    toast('📋', 'Copied to clipboard!')
  }

  return (
    <div className="outreach-panel">
      <div className="outreach-grid">
        <div className="outreach-card">
          <div className="outreach-card__header">
            <span className="outreach-card__type">📞 Cold Call</span>
            <button className="copy-btn" onClick={() => copyText(outreach.coldCall)}>Copy</button>
          </div>
          <div className="outreach-card__body">{outreach.coldCall}</div>
        </div>
        <div className="outreach-card">
          <div className="outreach-card__header">
            <span className="outreach-card__type">📧 Email</span>
            <button className="copy-btn" onClick={() => copyText(outreach.coldEmail)}>Copy</button>
          </div>
          <div className="outreach-card__subject">📌 {outreach.emailSubject}</div>
          <div className="outreach-card__body">{outreach.coldEmail}</div>
        </div>
        <div className="outreach-card">
          <div className="outreach-card__header">
            <span className="outreach-card__type">💬 DM</span>
            <button className="copy-btn" onClick={() => copyText(outreach.instagramDM)}>Copy</button>
          </div>
          <div className="outreach-card__body">{outreach.instagramDM}</div>
        </div>
      </div>
    </div>
  )
}
