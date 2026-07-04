import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './Sidebar.css'

const navItems = [
  { to: '/dashboard', icon: '⬡', label: 'Dashboard' },
  { to: '/browse', icon: '🔍', label: 'Browse Hardware' },
  { to: '/my-listings', icon: '📦', label: 'My Listings' },
  { to: '/rentals', icon: '📋', label: 'Requests' },
  { to: '/transactions', icon: '🔄', label: 'Transactions' },
  { to: '/waiting-list', icon: '⏳', label: 'Waiting List' },
  { to: '/notifications', icon: '🔔', label: 'Notifications' },
  { to: '/settings', icon: '⚙', label: 'Settings' },
]

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span className="logo-icon">⬡</span>
        <span className="logo-text">Hardware<span className="logo-accent">Hub</span></span>
      </div>

      <nav className="sidebar-nav">
        {navItems.filter(item => {
          if (item.to === '/my-listings' && user?.providerStatus !== 'APPROVED') {
            return false
          }
          return true
        }).map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <span className="sidebar-link-icon">{item.icon}</span>
            <span>{item.label}</span>
          </NavLink>
        ))}

        {(user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN') && (
          <>
            <div className="sidebar-divider" />
            <NavLink
              to="/admin"
              className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
            >
              <span className="sidebar-link-icon">🛡</span>
              <span>Admin Portal</span>
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        {user && (
          <div
            className="sidebar-user"
            onClick={() => navigate(`/profile/${user.id}`)}
          >
            <div className="sidebar-avatar">
              {user.photo ? (
                <img src={user.photo} alt={user.name} />
              ) : (
                <span>{user.name[0].toUpperCase()}</span>
              )}
            </div>
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user.name}</span>
              <span className="sidebar-user-role">{user.role}</span>
            </div>
          </div>
        )}
        <button
          className="btn btn-ghost btn-sm sidebar-logout"
          onClick={logout}
        >
          Sign Out
        </button>
      </div>
    </aside>
  )
}
