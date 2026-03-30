import { useState, useEffect, useCallback } from 'react'
import { useStore } from '../store/useStore'

let toasts = []
let setToastsGlobal = null

export function ToastContainer() {
  const [items, setItems] = useState([])
  setToastsGlobal = setItems

  return (
    <div className="toast-container">
      {items.map(t => (
        <div key={t.id} className="toast">
          <span>{t.icon}</span>
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  )
}

export function toast(icon, msg, duration = 3000) {
  if (!setToastsGlobal) return
  const id = Date.now()
  setToastsGlobal(prev => [...prev, { id, icon, msg }])
  setTimeout(() => setToastsGlobal(prev => prev.filter(t => t.id !== id)), duration)
}
