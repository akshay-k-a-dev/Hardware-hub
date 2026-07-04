import { NavLink } from 'react-router-dom'
import './Sidebar.css'

const adminNav = [
  { to: '/admin', icon: '📊', label: 'Dashboard', end: true },
  { to: '/admin/users', icon: '👥', label: 'Users' },
  { to: '/admin/reports', icon: '🚨', label: 'Reports' },
  { to: '/admin/disputes', icon: '⚖', label: 'Disputes' },
  { to: '/admin/audit-logs', icon: '📜', label: 'Audit Logs' },
]

export default function AdminSidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="logo-icon">🛡</span>
        <span className="logo-text">Admin<span className="logo-accent"> Portal</span></span>
      </div>
      <nav className="sidebar-nav">
        {adminNav.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <span className="sidebar-link-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}
        <div className="sidebar-divider" />
        <NavLink
          to="/dashboard"
          className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
        >
          <span className="sidebar-link-icon">↩</span>
          <span>User Portal</span>
        </NavLink>
      </nav>
    </aside>
  )
}
