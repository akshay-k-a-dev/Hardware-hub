import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

interface Request {
  id: string
  quantity: number
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED'
  notes: string | null
  startDate: string | null
  endDate: string | null
  createdAt: string
  listing: {
    id: string
    title: string
    listingType: 'RENT' | 'LEND'
    rentalPrice: number | null
    provider?: { id: string; name: string }
  }
  borrower?: {
    id: string
    name: string
    trustScore: { score: number; riskLevel: string } | null
  }
}

export default function RentalsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState<'outgoing' | 'incoming'>('outgoing')
  const [outgoing, setOutgoing] = useState<Request[]>([])
  const [incoming, setIncoming] = useState<Request[]>([])
  const [loading, setLoading] = useState(true)
  const [actioningId, setActioningId] = useState<string | null>(null)

  const isProvider = user?.providerStatus === 'APPROVED'

  const loadRequests = async () => {
    setLoading(true)
    const [outgoingRes, incomingRes] = await Promise.all([
      api.get<Request[]>('/api/rentals'),
      isProvider ? api.get<Request[]>('/api/rentals/incoming') : Promise.resolve({ success: true, data: [] }),
    ])

    if (outgoingRes.success) setOutgoing(outgoingRes.data)
    if (incomingRes.success) setIncoming(incomingRes.data)
    setLoading(false)
  }

  useEffect(() => {
    loadRequests()
  }, [user, isProvider])

  const handleApprove = async (id: string) => {
    setActioningId(id)
    const res = await api.patch<any>(`/api/rentals/${id}/approve`, {})
    setActioningId(null)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to approve request')
    } else {
      toast('success', 'Request approved! Transaction scheduled.')
      loadRequests()
    }
  }

  const handleReject = async (id: string) => {
    const reason = window.prompt('Enter rejection reason (optional):')
    if (reason === null) return // cancelled prompt
    setActioningId(id)
    const res = await api.patch<any>(`/api/rentals/${id}/reject`, { reason })
    setActioningId(null)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to reject request')
    } else {
      toast('success', 'Request rejected')
      loadRequests()
    }
  }

  const handleCancel = async (id: string) => {
    if (!window.confirm('Are you sure you want to cancel this request?')) return
    setActioningId(id)
    const res = await api.patch<any>(`/api/rentals/${id}/cancel`, {})
    setActioningId(null)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to cancel request')
    } else {
      toast('success', 'Request cancelled successfully')
      loadRequests()
    }
  }

  return (
    <div style={{ padding: 'var(--space-4) 0' }}>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Requests & Borrowing</h1>
          <p className="text-secondary">Track your outgoing requests or manage incoming item requests.</p>
        </div>
      </div>

      {isProvider && (
        <div className="tabs" style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-5)', borderBottom: '1px solid var(--color-border)', paddingBottom: '8px' }}>
          <button
            className={`btn ${activeTab === 'outgoing' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setActiveTab('outgoing')}
            style={{ padding: '8px 16px', borderRadius: '4px' }}
          >
            My Borrow Requests ({outgoing.length})
          </button>
          <button
            className={`btn ${activeTab === 'incoming' ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setActiveTab('incoming')}
            style={{ padding: '8px 16px', borderRadius: '4px' }}
          >
            Incoming Requests ({incoming.length})
          </button>
        </div>
      )}

      {loading ? (
        <div className="skeleton" style={{ height: '160px', borderRadius: '8px' }} />
      ) : activeTab === 'outgoing' ? (
        /* OUTGOING REQUESTS */
        outgoing.length === 0 ? (
          <div className="card empty-state" style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div className="empty-icon">🔍</div>
            <h4>No Borrow Requests</h4>
            <p className="text-secondary" style={{ fontSize: '0.9rem', marginBottom: '16px' }}>You haven't requested to borrow or rent any items yet.</p>
            <Link to="/browse" className="btn btn-primary">Browse Hardware</Link>
          </div>
        ) : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table-responsive">
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'rgba(255,255,255,0.01)' }}>
                    <th style={{ padding: '12px' }}>Hardware Item</th>
                    <th style={{ padding: '12px' }}>Provider</th>
                    <th style={{ padding: '12px' }}>Qty</th>
                    <th style={{ padding: '12px' }}>Model</th>
                    <th style={{ padding: '12px' }}>Dates Requested</th>
                    <th style={{ padding: '12px' }}>Status</th>
                    <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {outgoing.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '12px', fontWeight: 600 }}>
                        <Link to={`/listings/${r.listing.id}`} style={{ color: 'var(--color-text)', textDecoration: 'none' }}>
                          {r.listing.title}
                        </Link>
                      </td>
                      <td style={{ padding: '12px' }}>{r.listing.provider?.name || '—'}</td>
                      <td style={{ padding: '12px' }}>{r.quantity}</td>
                      <td style={{ padding: '12px' }}>
                        <span className={`badge ${r.listing.listingType === 'RENT' ? 'badge-rent' : 'badge-lend'}`} style={{ fontSize: '0.75rem', padding: '2px 6px' }}>
                          {r.listing.listingType}
                        </span>
                      </td>
                      <td style={{ padding: '12px', fontSize: '0.85rem' }}>
                        {r.startDate ? `${new Date(r.startDate).toLocaleDateString()} - ${new Date(r.endDate!).toLocaleDateString()}` : 'Indefinite'}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span className="badge" style={{
                          background: r.status === 'PENDING' ? 'rgba(251, 191, 36, 0.1)' : r.status === 'APPROVED' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255,255,255,0.05)',
                          color: r.status === 'PENDING' ? 'var(--color-warning)' : r.status === 'APPROVED' ? 'var(--color-success)' : 'var(--color-text-secondary)',
                          fontSize: '0.75rem', fontWeight: 600, padding: '4px 8px', borderRadius: '4px'
                        }}>
                          {r.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        {['PENDING', 'APPROVED'].includes(r.status) && (
                          <button
                            className="btn btn-secondary btn-sm"
                            style={{ color: 'var(--color-error)' }}
                            onClick={() => handleCancel(r.id)}
                            disabled={actioningId !== null}
                          >
                            Cancel
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        /* INCOMING REQUESTS */
        incoming.length === 0 ? (
          <div className="card empty-state" style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div className="empty-icon">📋</div>
            <h4>No Incoming Requests</h4>
            <p className="text-secondary" style={{ fontSize: '0.9rem' }}>No one has requested your hardware yet.</p>
          </div>
        ) : (
          <div className="card" style={{ padding: 0 }}>
            <div className="table-responsive">
              <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'rgba(255,255,255,0.01)' }}>
                    <th style={{ padding: '12px' }}>Requested Item</th>
                    <th style={{ padding: '12px' }}>Borrower</th>
                    <th style={{ padding: '12px' }}>Trust Score</th>
                    <th style={{ padding: '12px' }}>Qty</th>
                    <th style={{ padding: '12px' }}>Dates</th>
                    <th style={{ padding: '12px' }}>Status</th>
                    <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {incoming.map(r => (
                    <tr key={r.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '12px', fontWeight: 600 }}>
                        <Link to={`/listings/${r.listing.id}`} style={{ color: 'var(--color-text)', textDecoration: 'none' }}>
                          {r.listing.title}
                        </Link>
                      </td>
                      <td style={{ padding: '12px' }}>{r.borrower?.name || '—'}</td>
                      <td style={{ padding: '12px' }}>
                        <span style={{ fontWeight: 600, color: 'var(--color-accent)' }}>
                          ⭐ {r.borrower?.trustScore?.score ?? 0}
                        </span>
                        <span className="text-muted text-xs" style={{ marginLeft: '4px' }}>
                          ({r.borrower?.trustScore?.riskLevel || 'NEW'})
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>{r.quantity}</td>
                      <td style={{ padding: '12px', fontSize: '0.85rem' }}>
                        {r.startDate ? `${new Date(r.startDate).toLocaleDateString()} - ${new Date(r.endDate!).toLocaleDateString()}` : 'Indefinite'}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span className="badge" style={{
                          background: r.status === 'PENDING' ? 'rgba(251, 191, 36, 0.1)' : r.status === 'APPROVED' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255,255,255,0.05)',
                          color: r.status === 'PENDING' ? 'var(--color-warning)' : r.status === 'APPROVED' ? 'var(--color-success)' : 'var(--color-text-secondary)',
                          fontSize: '0.75rem', fontWeight: 600, padding: '4px 8px', borderRadius: '4px'
                        }}>
                          {r.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        {r.status === 'PENDING' && (
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                            <button
                              className="btn btn-success btn-sm"
                              onClick={() => handleApprove(r.id)}
                              disabled={actioningId !== null}
                            >
                              Approve
                            </button>
                            <button
                              className="btn btn-error btn-sm"
                              onClick={() => handleReject(r.id)}
                              disabled={actioningId !== null}
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )
      )}
    </div>
  )
}
