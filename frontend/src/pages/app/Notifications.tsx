import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

interface Notification {
  id: string
  title: string
  description: string
  actionLink: string | null
  read: boolean
  createdAt: string
}

export default function NotificationsPage() {
  const { toast } = useToast()
  const [notifs, setNotifs] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)

  const loadData = async () => {
    setLoading(true)
    const res = await api.get<Notification[]>('/api/notifications')
    if (res.success) {
      setNotifs(res.data)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const markAsRead = async (id: string) => {
    const res = await api.patch<any>(`/api/notifications/${id}/read`, {})
    if (res.success) {
      setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    }
  }

  const markAllRead = async () => {
    const res = await api.patch<any>('/api/notifications/read-all', {})
    if (res.success) {
      toast('success', 'All notifications marked as read')
      setNotifs(prev => prev.map(n => ({ ...n, read: true })))
    } else {
      toast('error', 'Failed to mark notifications read')
    }
  }

  return (
    <div style={{ maxWidth: '700px', margin: '0 auto', padding: 'var(--space-4) 0' }}>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Notifications</h1>
          <p className="text-secondary">Stay updated with requests, approvals, and transaction returns.</p>
        </div>
        {notifs.some(n => !n.read) && (
          <button className="btn btn-secondary" onClick={markAllRead}>
            Mark all read
          </button>
        )}
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '200px', borderRadius: '8px' }} />
      ) : notifs.length === 0 ? (
        <div className="card empty-state" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <div className="empty-icon">🔔</div>
          <h4>All Caught Up!</h4>
          <p className="text-secondary" style={{ fontSize: '0.9rem' }}>You have no new or past notifications.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          {notifs.map(n => (
            <div
              key={n.id}
              className="card"
              style={{
                borderLeft: n.read ? '1px solid var(--color-border)' : '4px solid var(--color-accent)',
                opacity: n.read ? 0.7 : 1,
                padding: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                background: n.read ? 'var(--color-surface)' : 'rgba(124, 160, 229, 0.05)',
                transition: 'opacity 0.2s ease, background 0.2s ease',
              }}
            >
              <div style={{ flex: 1, marginRight: '16px' }}>
                <h4 style={{ margin: 0, fontWeight: n.read ? 500 : 700, fontSize: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {!n.read && <span style={{ width: '8px', height: '8px', background: 'var(--color-accent)', borderRadius: '50%', display: 'inline-block' }} />}
                  {n.title}
                </h4>
                <p className="text-secondary text-sm" style={{ margin: '4px 0 0 0' }}>{n.description}</p>
                <span className="text-xs text-muted" style={{ display: 'block', marginTop: '6px' }}>
                  {new Date(n.createdAt).toLocaleString()}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                {n.actionLink && (
                  <Link
                    to={n.actionLink}
                    className="btn btn-secondary btn-sm"
                    onClick={() => !n.read && markAsRead(n.id)}
                    style={{ whiteSpace: 'nowrap', padding: '6px 12px', fontSize: '0.8rem' }}
                  >
                    View Details
                  </Link>
                )}
                {!n.read && (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => markAsRead(n.id)}
                    style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                  >
                    Mark read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
