import { useEffect, useState } from 'react'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

interface AdminUser {
  id: string
  name: string
  email: string
  role: 'USER' | 'ADMIN' | 'SUPER_ADMIN'
  photo: string | null
  isBanned: boolean
  bannedAt: string | null
  createdAt: string
  trustScore: {
    score: number
    riskLevel: string
  } | null
}

export default function AdminUsersPage() {
  const { toast } = useToast()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [loading, setLoading] = useState(true)
  const [actioningId, setActioningId] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  const loadUsers = async () => {
    setLoading(true)
    const res = await api.get<AdminUser[]>(`/api/admin/users?q=${query}`)
    if (res.success) {
      setUsers(res.data)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadUsers()
  }, [query])

  const handleBan = async (id: string) => {
    const reason = window.prompt('Enter ban reason:')
    if (!reason) return
    setActioningId(id)
    const res = await api.patch<any>(`/api/admin/users/${id}/ban`, { reason })
    setActioningId(null)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to ban user')
    } else {
      toast('success', 'User banned successfully')
      loadUsers()
    }
  }

  const handleReinstate = async (id: string) => {
    if (!window.confirm('Are you sure you want to reinstate this user?')) return
    setActioningId(id)
    const res = await api.patch<any>(`/api/admin/users/${id}/reinstate`, {})
    setActioningId(null)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to reinstate user')
    } else {
      toast('success', 'User reinstated successfully')
      loadUsers()
    }
  }

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>User Moderation</h1>
          <p className="text-secondary">View trust statistics and ban/reinstate accounts.</p>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 'var(--space-5)' }}>
        <input
          type="text"
          className="input"
          placeholder="Search by name or email..."
          value={query}
          onChange={e => setQuery(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '200px', borderRadius: '8px' }} />
      ) : users.length === 0 ? (
        <div className="card empty-state" style={{ textAlign: 'center' }}>
          <h4>No Users Found</h4>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <th style={{ padding: '12px' }}>User</th>
                  <th style={{ padding: '12px' }}>Email</th>
                  <th style={{ padding: '12px' }}>Role</th>
                  <th style={{ padding: '12px' }}>Trust Score</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{u.name}</td>
                    <td style={{ padding: '12px' }}>{u.email}</td>
                    <td style={{ padding: '12px' }}>{u.role}</td>
                    <td style={{ padding: '12px' }}>
                      {u.trustScore ? (
                        <span style={{ fontWeight: 600, color: 'var(--color-accent)' }}>
                          ⭐ {u.trustScore.score} ({u.trustScore.riskLevel})
                        </span>
                      ) : '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span className="badge" style={{
                        background: u.isBanned ? 'rgba(239, 68, 68, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                        color: u.isBanned ? 'var(--color-error)' : 'var(--color-success)',
                        padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600
                      }}>
                        {u.isBanned ? 'Banned' : 'Active'}
                      </span>
                    </td>
                    <td style={{ padding: '12px', textAlign: 'right' }}>
                      {u.isBanned ? (
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleReinstate(u.id)}
                          disabled={actioningId !== null}
                        >
                          Reinstate
                        </button>
                      ) : (
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ color: 'var(--color-error)' }}
                          onClick={() => handleBan(u.id)}
                          disabled={actioningId !== null || u.role === 'SUPER_ADMIN'}
                        >
                          Ban User
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
