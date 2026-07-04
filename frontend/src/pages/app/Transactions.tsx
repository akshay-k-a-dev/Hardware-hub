import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../services/api'

interface Transaction {
  id: string
  status: 'SCHEDULED' | 'ACTIVE' | 'RETURNED' | 'COMPLETED' | 'OVERDUE'
  createdAt: string
  pickupDate: string | null
  returnedAt: string | null
  request: {
    quantity: number
    listing: {
      id: string
      title: string
      listingType: 'RENT' | 'LEND'
      provider: { id: string; name: string }
    }
    borrower: { id: string; name: string }
  }
}

export default function TransactionsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [txs, setTxs] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const res = await api.get<Transaction[]>('/api/transactions')
      if (res.success) {
        setTxs(res.data)
      }
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div style={{ padding: 'var(--space-4) 0' }}>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>My Transactions</h1>
          <p className="text-secondary">Track active checkouts, pickups, and returns.</p>
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '160px', borderRadius: '8px' }} />
      ) : txs.length === 0 ? (
        <div className="card empty-state" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <div className="empty-icon">🔄</div>
          <h4>No Transactions Found</h4>
          <p className="text-secondary" style={{ fontSize: '0.9rem', marginBottom: '16px' }}>Once your requests are approved, transaction agreements will appear here.</p>
          <Link to="/rentals" className="btn btn-primary">Check Requests</Link>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'rgba(255,255,255,0.01)' }}>
                  <th style={{ padding: '12px' }}>Transaction ID</th>
                  <th style={{ padding: '12px' }}>Hardware Item</th>
                  <th style={{ padding: '12px' }}>Role</th>
                  <th style={{ padding: '12px' }}>Quantity</th>
                  <th style={{ padding: '12px' }}>Status</th>
                  <th style={{ padding: '12px' }}>Date</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {txs.map(t => {
                  const isBorrower = t.request.borrower.id === user?.id
                  return (
                    <tr key={t.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '12px', fontSize: '0.85rem', fontFamily: 'monospace' }}>
                        {t.id.slice(0, 8)}...
                      </td>
                      <td style={{ padding: '12px', fontWeight: 600 }}>{t.request.listing.title}</td>
                      <td style={{ padding: '12px' }}>
                        <span className={`badge ${isBorrower ? 'badge-borrower' : 'badge-provider'}`} style={{
                          background: isBorrower ? 'rgba(59, 130, 246, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                          color: isBorrower ? 'var(--color-accent)' : 'var(--color-success)',
                          fontSize: '0.75rem', padding: '2px 6px', borderRadius: '4px'
                        }}>
                          {isBorrower ? 'Borrower' : 'Lender'}
                        </span>
                      </td>
                      <td style={{ padding: '12px' }}>{t.request.quantity}</td>
                      <td style={{ padding: '12px' }}>
                        <span className="badge" style={{
                          background: t.status === 'ACTIVE' ? 'rgba(16, 185, 129, 0.1)' : t.status === 'COMPLETED' ? 'rgba(255,255,255,0.05)' : 'rgba(251, 191, 36, 0.1)',
                          color: t.status === 'ACTIVE' ? 'var(--color-success)' : t.status === 'COMPLETED' ? 'var(--color-text-secondary)' : 'var(--color-warning)',
                          fontSize: '0.75rem', fontWeight: 600, padding: '4px 8px', borderRadius: '4px'
                        }}>
                          {t.status}
                        </span>
                      </td>
                      <td style={{ padding: '12px', fontSize: '0.85rem', color: 'var(--color-text-secondary)' }}>
                        {new Date(t.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => navigate(`/transactions/${t.id}`)}
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
