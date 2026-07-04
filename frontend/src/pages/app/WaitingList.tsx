import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

interface WaitlistEntry {
  listingId: string
  position: number
  joinedAt: string
  listing: {
    id: string
    title: string
    _count: {
      waitingQueues: number
    }
  }
}

export default function WaitingListPage() {
  const { toast } = useToast()
  const [entries, setEntries] = useState<WaitlistEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [actioningId, setActioningId] = useState<string | null>(null)

  const loadData = async () => {
    setLoading(true)
    const res = await api.get<WaitlistEntry[]>('/api/waiting-list/my/entries')
    if (res.success) {
      setEntries(res.data)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const handleLeave = async (listingId: string) => {
    if (!window.confirm('Are you sure you want to leave this waiting list queue?')) return
    setActioningId(listingId)
    const res = await api.delete<any>(`/api/waiting-list/${listingId}/leave`)
    setActioningId(null)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to leave queue')
    } else {
      toast('success', 'Left waiting list queue.')
      loadData()
    }
  }

  return (
    <div style={{ padding: 'var(--space-4) 0' }}>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>My Waiting Lists</h1>
          <p className="text-secondary">Keep track of your queue positions for hot items currently checked out.</p>
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '160px', borderRadius: '8px' }} />
      ) : entries.length === 0 ? (
        <div className="card empty-state" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <div className="empty-icon">⏳</div>
          <h4>No Waiting List Positions</h4>
          <p className="text-secondary" style={{ fontSize: '0.9rem', marginBottom: '16px' }}>When you request an item that has no available stock, you can join its waitlist.</p>
          <Link to="/browse" className="btn btn-primary">Browse Hardware</Link>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'rgba(255,255,255,0.01)' }}>
                  <th style={{ padding: '16px' }}>Hardware Item</th>
                  <th style={{ padding: '16px' }}>Queue Position</th>
                  <th style={{ padding: '16px' }}>Total Waiting</th>
                  <th style={{ padding: '16px' }}>Joined At</th>
                  <th style={{ padding: '16px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {entries.map(e => (
                  <tr key={e.listingId} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '16px', fontWeight: 600 }}>
                      <Link to={`/listings/${e.listing.id}`} style={{ color: 'var(--color-text)', textDecoration: 'none' }}>
                        {e.listing.title}
                      </Link>
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span className="badge" style={{
                        background: e.position === 1 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(251, 191, 36, 0.1)',
                        color: e.position === 1 ? 'var(--color-success)' : 'var(--color-warning)',
                        padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 600
                      }}>
                        #{e.position} {e.position === 1 ? '(Next in Line)' : ''}
                      </span>
                    </td>
                    <td style={{ padding: '16px' }}>{e.listing._count.waitingQueues} user(s)</td>
                    <td style={{ padding: '16px', fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>
                      {new Date(e.joinedAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: '16px', textAlign: 'right' }}>
                      <button
                        className="btn btn-secondary btn-sm"
                        style={{ color: 'var(--color-error)' }}
                        onClick={() => handleLeave(e.listingId)}
                        disabled={actioningId !== null}
                      >
                        Leave Queue
                      </button>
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
