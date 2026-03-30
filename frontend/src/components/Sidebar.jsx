import { NavLink, useLocation } from 'react-router-dom'
import { useStore } from '../store/useStore'

const NAV = [
  { path: '/',         icon: '📊', label: 'Dashboard' },
  { path: '/analyze',  icon: '⛏️',  label: 'Mine Leads' },
  { path: '/leads',    icon: '🗂️',  label: 'All Leads' },
  { path: '/pipeline', icon: '📋', label: 'Pipeline' },
  { path: '/history',  icon: '🕐',  label: 'History' },
  { path: '/newbiz',   icon: '🔍', label: 'New Biz Search' },
  { path: '/settings', icon: '⚙️',  label: 'Settings' },
]

export default function Sidebar() {
  const { leads, serverOnline } = useStore()
  const location = useLocation()

  return (
    <nav className="sidebar">
      <div className="sidebar__logo">
        <h1>⛏️ LeadMiner</h1>
        <p>Local Lead Mining CRM</p>
      </div>

      <div className="sidebar__nav">
        {NAV.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <span className="nav-item__icon">{item.icon}</span>
            <span className="nav-item__label">{item.label}</span>
            {item.path === '/leads' && leads.length > 0 && (
              <span className="nav-item__count">{leads.length}</span>
            )}
          </NavLink>
        ))}
      </div>

      <div className="sidebar__server">
        <div className={`server-dot ${serverOnline ? 'online' : 'offline'}`} />
        {serverOnline ? 'Server online' : 'Server offline'}
      </div>
    </nav>
  )
}
