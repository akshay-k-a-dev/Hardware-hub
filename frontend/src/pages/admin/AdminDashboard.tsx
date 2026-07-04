import { useEffect, useState } from 'react'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'
import './AdminDashboard.css'

interface DashboardStats {
  openReports: number
  activeDisputes: number
  flaggedUsers: number
  totalUsers: number
  totalListings: number
  totalTransactions: number
}

interface PendingProvider {
  id: string
  name: string
  email: string
  location: string | null
  providerStatus: string
  createdAt: string
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [providers, setProviders] = useState<PendingProvider[]>([])
  const [loading, setLoading] = useState(true)
  const [actioningId, setActioningId] = useState<string | null>(null)
  const { toast } = useToast()

  const loadData = async () => {
    setLoading(true)
    const [statsRes, providersRes] = await Promise.all([
      api.get<DashboardStats>('/api/admin/dashboard'),
      api.get<PendingProvider[]>('/api/admin/providers?status=PENDING'),
    ])

    if (statsRes.success) setStats(statsRes.data)
    if (providersRes.success) setProviders(providersRes.data)
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleApprove = async (id: string) => {
    setActioningId(id)
    const res = await api.patch<any>(`/api/admin/providers/${id}/approve`, {})
    setActioningId(null)
    if (res.success) {
      toast('success', 'Provider account approved successfully!')
      loadData()
    } else {
      toast('error', (res as any).error || 'Approval failed')
    }
  }

  const handleReject = async (id: string) => {
    setActioningId(id)
    const res = await api.patch<any>(`/api/admin/providers/${id}/reject`, {})
    setActioningId(null)
    if (res.success) {
      toast('success', 'Provider account application rejected.')
      loadData()
    } else {
      toast('error', (res as any).error || 'Rejection failed')
    }
  }

  return (
    <div className="admin-dashboard">
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="text-secondary">System stats and user application moderation.</p>
        </div>
      </div>

      {loading && !stats ? (
        <div className="skeleton-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          {[1, 2, 3, 4].map(n => <div key={n} className="skeleton card" style={{ height: '100px' }} />)}
        </div>
      ) : stats ? (
        <div className="stats-grid">
          <div className="stat-card card">
            <div className="stat-card-label">Pending Providers</div>
            <div className="stat-card-value" style={{ color: 'var(--color-warning)' }}>
              {providers.length}
            </div>
            <div className="stat-card-sub text-muted">Awaiting approval</div>
          </div>
          <div className="stat-card card">
            <div className="stat-card-label">Open Reports</div>
            <div className="stat-card-value" style={{ color: 'var(--color-error)' }}>
              {stats.openReports}
            </div>
            <div className="stat-card-sub text-muted">Active complaints</div>
          </div>
          <div className="stat-card card">
            <div className="stat-card-label">Active Disputes</div>
            <div className="stat-card-value" style={{ color: 'var(--color-cta)' }}>
              {stats.activeDisputes}
            </div>
            <div className="stat-card-sub text-muted">Requires mediation</div>
          </div>
          <div className="stat-card card">
            <div className="stat-card-label">Total Users</div>
            <div className="stat-card-value" style={{ color: 'var(--color-success)' }}>
              {stats.totalUsers}
            </div>
            <div className="stat-card-sub text-muted">Registered accounts</div>
          </div>
        </div>
      ) : null}

      <div className="dashboard-content" style={{ marginTop: '24px' }}>
        <div className="card">
          <h3 style={{ marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>👤</span> Pending Provider Registrations
          </h3>

          {loading && providers.length === 0 ? (
            <div className="skeleton" style={{ height: '120px', borderRadius: '8px' }} />
          ) : providers.length === 0 ? (
            <div className="empty-state" style={{ padding: '40px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🎉</div>
              <h4>No Pending Provider Applications</h4>
              <p className="text-secondary" style={{ fontSize: '0.9rem' }}>All hardware provider requests have been processed.</p>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <th style={{ padding: '12px' }}>Name</th>
                    <th style={{ padding: '12px' }}>Email</th>
                    <th style={{ padding: '12px' }}>Location</th>
                    <th style={{ padding: '12px' }}>Requested At</th>
                    <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {providers.map(p => (
                    <tr key={p.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '12px', fontWeight: 600 }}>{p.name}</td>
                      <td style={{ padding: '12px' }}>{p.email}</td>
                      <td style={{ padding: '12px' }}>{p.location || '—'}</td>
                      <td style={{ padding: '12px', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                        {new Date(p.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                          <button
                            className="btn btn-success btn-sm"
                            style={{ background: 'var(--color-success)', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}
                            onClick={() => handleApprove(p.id)}
                            disabled={actioningId !== null}
                          >
                            {actioningId === p.id ? '...' : 'Approve'}
                          </button>
                          <button
                            className="btn btn-error btn-sm"
                            style={{ background: 'var(--color-error)', color: '#fff', border: 'none', padding: '6px 12px', borderRadius: '4px', cursor: 'pointer' }}
                            onClick={() => handleReject(p.id)}
                            disabled={actioningId !== null}
                          >
                            {actioningId === p.id ? '...' : 'Reject'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
