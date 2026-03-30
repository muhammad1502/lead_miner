import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { useStore } from './store/useStore'
import Sidebar from './components/Sidebar'
import { ToastContainer } from './components/Toast'

import Dashboard from './pages/Dashboard'
import Analyze   from './pages/Analyze'
import Leads     from './pages/Leads'
import Pipeline  from './pages/Pipeline'
import History   from './pages/History'
import NewBiz    from './pages/NewBiz'
import Settings  from './pages/Settings'

export default function App() {
  const { init, serverOnline } = useStore()

  useEffect(() => {
    init()
    // Poll server status every 10s
    const id = setInterval(init, 10000)
    return () => clearInterval(id)
  }, [])

  return (
    <BrowserRouter>
      <div className="app-layout">
        <Sidebar />
        <div className="main-content">
          {!serverOnline && (
            <div className="offline-banner" style={{ margin: '8px 24px 0', borderRadius: 10 }}>
              ⚠️ &nbsp;<strong>Server offline.</strong>&nbsp; Run <code style={{ background: '#fee2e2', padding: '1px 5px', borderRadius: 4 }}>start.bat</code> to enable mining and data persistence.
            </div>
          )}
          <Routes>
            <Route path="/"         element={<Dashboard />} />
            <Route path="/analyze"  element={<Analyze />} />
            <Route path="/leads"    element={<Leads />} />
            <Route path="/pipeline" element={<Pipeline />} />
            <Route path="/history"  element={<History />} />
            <Route path="/newbiz"   element={<NewBiz />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </div>
        <ToastContainer />
      </div>
    </BrowserRouter>
  )
}
