import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'
import './Dashboard.css'

interface DashboardData {
  trustScore: { 
    score: number
    riskLevel: string
    totalBorrows: number
    onTimeReturns: number
    lateReturns: number
    completedRentals: number
    completedBorrows: number
  } | null
  returnReliability: number | null
  activeTransactions: number
  notifications: number
}

export default function DashboardPage() {
  const { user, refreshUser } = useAuth()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [applying, setApplying] = useState(false)

  useEffect(() => {
    async function load() {
      const [trustRes, notifRes] = await Promise.all([
        api.get<any>('/api/trust/me'),
        api.get<any>('/api/notifications'),
      ])
      const trust = trustRes.success ? trustRes.data : null
      const unread = notifRes.success ? notifRes.meta?.unreadCount ?? 0 : 0
      setData({
        trustScore: trust,
        returnReliability: trust?.returnReliability ?? null,
        activeTransactions: 0,
        notifications: unread,
      })
      setLoading(false)
    }
    load()
  }, [])

  const handleApplyProvider = async () => {
    setApplying(true)
    const res = await api.post<any>('/api/users/apply-provider', {})
    setApplying(false)
    if (res.success) {
      await refreshUser()
    }
  }

  const riskColor = (level: string) =>
    level === 'LOW' ? 'var(--color-success)' :
    level === 'HIGH' ? 'var(--color-error)' :
    'var(--color-warning)'

  return (
    <div className="dashboard">
      <div className="page-header">
        <div>
          <h1>Welcome back, {user?.name?.split(' ')[0]} 👋</h1>
          <p className="text-secondary">Here's what's happening on your account.</p>
        </div>
        {user?.providerStatus === 'APPROVED' ? (
          <Link to="/listings/create" className="btn btn-primary">
            + Create Listing
          </Link>
        ) : (
          <button className="btn btn-primary" disabled style={{ opacity: 0.5, cursor: 'not-allowed' }}>
            + Create Listing
          </button>
        )}
      </div>

      {user?.providerStatus === 'PENDING' && (
        <div className="provider-status-banner warning-banner card" style={{
          background: 'rgba(251, 191, 36, 0.1)',
          borderLeft: '4px solid var(--color-warning)',
          padding: '16px',
          marginBottom: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div className="font-semibold" style={{ color: 'var(--color-warning)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🟡</span> Provider Account Pending Approval
            </div>
            <p className="text-sm text-secondary" style={{ margin: 0, marginTop: '4px' }}>
              Your application to list hardware is currently being reviewed by our administrators.
            </p>
          </div>
          <span className="badge warning-badge" style={{ background: 'var(--color-warning)', color: '#000', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600 }}>
            Pending Approval
          </span>
        </div>
      )}

      {user?.providerStatus === 'REJECTED' && (
        <div className="provider-status-banner error-banner card" style={{
          background: 'rgba(239, 68, 68, 0.1)',
          borderLeft: '4px solid var(--color-error)',
          padding: '16px',
          marginBottom: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div className="font-semibold" style={{ color: 'var(--color-error)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🔴</span> Provider Application Rejected
            </div>
            <p className="text-sm text-secondary" style={{ margin: 0, marginTop: '4px' }}>
              Your application to list hardware was rejected. Please contact support.
            </p>
          </div>
          <span className="badge error-badge" style={{ background: 'var(--color-error)', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600 }}>
            Rejected
          </span>
        </div>
      )}

      {user?.providerStatus === 'NONE' && (
        <div className="provider-status-banner info-banner card" style={{
          background: 'rgba(124, 160, 229, 0.1)',
          borderLeft: '4px solid var(--color-accent)',
          padding: '16px',
          marginBottom: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div className="font-semibold" style={{ color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>ℹ️</span> Become a Hardware Provider
            </div>
            <p className="text-sm text-secondary" style={{ margin: 0, marginTop: '4px' }}>
              Want to list and lend/rent your hardware? Apply to become an approved provider.
            </p>
          </div>
          <button 
            className="btn btn-secondary btn-sm"
            onClick={handleApplyProvider}
            disabled={applying}
          >
            {applying ? 'Applying...' : 'Apply Now'}
          </button>
        </div>
      )}

      {/* Stats Row */}
      <div className="stats-row">
        <div className="stat-card card">
          {loading ? (
            <div className="skeleton" style={{ height: 60, borderRadius: 8 }} />
          ) : (
            <>
              <div className="stat-card-label">Trust Score</div>
              <div className="stat-card-value" style={{ color: 'var(--color-accent)' }}>
                {data?.trustScore?.score ?? 0}
              </div>
              <div className="stat-card-sub text-muted text-sm">points</div>
            </>
          )}
        </div>

        <div className="stat-card card">
          {loading ? (
            <div className="skeleton" style={{ height: 60, borderRadius: 8 }} />
          ) : (
            <>
              <div className="stat-card-label">Return Reliability</div>
              <div className="stat-card-value" style={{ color: 'var(--color-success)' }}>
                {data?.returnReliability !== null && data?.returnReliability !== undefined
                  ? `${data.returnReliability}%`
                  : '—'}
              </div>
              <div className="stat-card-sub text-muted text-sm">
                {data?.trustScore?.totalBorrows === 0 ? 'New Borrower' : 'on-time rate'}
              </div>
            </>
          )}
        </div>

        <div className="stat-card card">
          {loading ? (
            <div className="skeleton" style={{ height: 60, borderRadius: 8 }} />
          ) : (
            <>
              <div className="stat-card-label">Risk Level</div>
              <div className="stat-card-value" style={{ color: riskColor(data?.trustScore?.riskLevel ?? 'MEDIUM') }}>
                {data?.trustScore?.riskLevel ?? 'MEDIUM'}
              </div>
              <div className="stat-card-sub text-muted text-sm">borrow risk</div>
            </>
          )}
        </div>

        <div className="stat-card card">
          {loading ? (
            <div className="skeleton" style={{ height: 60, borderRadius: 8 }} />
          ) : (
            <>
              <div className="stat-card-label">Notifications</div>
              <div className="stat-card-value" style={{ color: data?.notifications ? 'var(--color-cta)' : 'var(--color-text)' }}>
                {data?.notifications ?? 0}
              </div>
              <div className="stat-card-sub text-muted text-sm">unread</div>
            </>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <h3 style={{ marginBottom: 'var(--space-4)' }}>Quick Actions</h3>
      <div className="quick-actions-grid">
        {[
          { to: '/browse', icon: '🔍', title: 'Browse Hardware', desc: 'Search and filter listings' },
          { to: '/listings/create', icon: '📦', title: 'Create Listing', desc: 'Share your hardware' },
          { to: '/my-listings', icon: '🗂', title: 'My Listings', desc: 'Manage your inventory' },
          { to: '/rentals', icon: '📋', title: 'My Requests', desc: 'View rental & borrow requests' },
          { to: '/transactions', icon: '🔄', title: 'Transactions', desc: 'Active and past transactions' },
          { to: '/notifications', icon: '🔔', title: 'Notifications', desc: `${data?.notifications ?? 0} unread` },
        ].map(action => (
          <Link key={action.to} to={action.to} className="quick-action-card card card-hover">
            <span className="quick-action-icon">{action.icon}</span>
            <div>
              <div className="font-semibold">{action.title}</div>
              <div className="text-sm text-muted">{action.desc}</div>
            </div>
          </Link>
        ))}
      </div>

      {/* Trust summary */}
      {!loading && data?.trustScore && (
        <div className="trust-summary card" style={{ marginTop: 'var(--space-8)' }}>
          <h4 style={{ marginBottom: 'var(--space-5)' }}>Trust Summary</h4>
          <div className="trust-stats">
            {[
              { label: 'Completed Rentals', value: data.trustScore.completedRentals ?? 0, color: 'var(--color-accent)' },
              { label: 'Completed Borrows', value: data.trustScore.completedBorrows ?? 0, color: 'var(--color-success)' },
              { label: 'Late Returns', value: data.trustScore.lateReturns, color: 'var(--color-warning)' },
              { label: 'Total Borrows', value: data.trustScore.totalBorrows, color: 'var(--color-text)' },
            ].map(s => (
              <div key={s.label} className="trust-stat-item">
                <div className="trust-stat-value" style={{ color: s.color }}>{s.value}</div>
                <div className="trust-stat-label text-sm text-muted">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
