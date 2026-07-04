import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import './AppTopbar.css'

interface Props {
  isAdmin?: boolean
}

export default function AppTopbar({ isAdmin }: Props) {
  const { user } = useAuth()
  const navigate = useNavigate()

  return (
    <header className="app-topbar">
      <div className="topbar-left">
        {isAdmin && (
          <span className="topbar-admin-badge">Admin Mode</span>
        )}
      </div>
      <div className="topbar-right">
        <button
          className="topbar-notif btn btn-icon btn-ghost"
          onClick={() => navigate('/notifications')}
          title="Notifications"
        >
          🔔
        </button>
        <button
          className="topbar-avatar"
          onClick={() => user && navigate(`/profile/${user.id}`)}
        >
          {user?.photo ? (
            <img src={user.photo} alt={user.name} />
          ) : (
            <span>{user?.name?.[0]?.toUpperCase() ?? 'U'}</span>
          )}
        </button>
      </div>
    </header>
  )
}
