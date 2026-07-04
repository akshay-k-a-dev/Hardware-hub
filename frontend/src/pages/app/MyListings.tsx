import { useEffect, useState } from 'react'
import { Link, useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

interface Listing {
  id: string
  title: string
  listingType: 'RENT' | 'LEND'
  rentalPrice: number | null
  status: 'AVAILABLE' | 'PAUSED' | 'DELETED' | 'LOW_STOCK' | 'OUT_OF_STOCK'
  availableQty: number
  totalQuantity: number
  category: { name: string }
  _count: { waitingQueues: number; rentalRequests: number }
}

export default function MyListingsPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  // Protect page
  if (user?.providerStatus !== 'APPROVED') {
    return <Navigate to="/dashboard" replace />
  }

  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)

  const loadListings = async () => {
    setLoading(true)
    const res = await api.get<Listing[]>('/api/listings/my/listings')
    if (res.success) {
      setListings(res.data)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadListings()
  }, [])

  const handleStatusChange = async (id: string, newStatus: 'AVAILABLE' | 'PAUSED' | 'DELETED') => {
    const confirmMsg = newStatus === 'DELETED' 
      ? 'Are you sure you want to delete this listing? This action cannot be undone.'
      : `Are you sure you want to ${newStatus.toLowerCase()} this listing?`
    
    if (!window.confirm(confirmMsg)) return

    const res = await api.patch<any>(`/api/listings/${id}/status`, { status: newStatus })
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to update status')
    } else {
      toast('success', `Listing status updated to ${newStatus.toLowerCase()}!`)
      loadListings()
    }
  }

  return (
    <div style={{ padding: 'var(--space-4) 0' }}>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>My Inventory & Listings</h1>
          <p className="text-secondary">Manage the hardware items you share or rent out.</p>
        </div>
        <Link to="/listings/create" className="btn btn-primary">
          + Add New Item
        </Link>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '200px', borderRadius: '8px' }} />
      ) : listings.length === 0 ? (
        <div className="card empty-state" style={{ textAlign: 'center', padding: '60px var(--space-6)' }}>
          <div className="empty-icon">📦</div>
          <h3>Your Inventory is Empty</h3>
          <p className="text-secondary" style={{ maxWidth: '400px', margin: '0 auto var(--space-4)' }}>
            Start sharing your single board computers, microcontrollers, sensors, or developer tools.
          </p>
          <Link to="/listings/create" className="btn btn-primary">
            List Your First Item
          </Link>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-responsive">
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)', background: 'rgba(255,255,255,0.01)' }}>
                  <th style={{ padding: '16px' }}>Item Title</th>
                  <th style={{ padding: '16px' }}>Category</th>
                  <th style={{ padding: '16px' }}>Type</th>
                  <th style={{ padding: '16px' }}>Pricing</th>
                  <th style={{ padding: '16px' }}>Stock</th>
                  <th style={{ padding: '16px' }}>Status</th>
                  <th style={{ padding: '16px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {listings.map(l => (
                  <tr key={l.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                    <td style={{ padding: '16px' }}>
                      <Link to={`/listings/${l.id}`} style={{ fontWeight: 600, color: 'var(--color-text)', textDecoration: 'none' }}>
                        {l.title}
                      </Link>
                    </td>
                    <td style={{ padding: '16px', color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
                      {l.category.name}
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span className={`badge ${l.listingType === 'RENT' ? 'badge-rent' : 'badge-lend'}`} style={{
                        background: l.listingType === 'RENT' ? 'rgba(228, 47, 69, 0.1)' : 'rgba(124, 160, 229, 0.1)',
                        color: l.listingType === 'RENT' ? 'var(--color-error)' : 'var(--color-accent)',
                        padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600
                      }}>
                        {l.listingType}
                      </span>
                    </td>
                    <td style={{ padding: '16px', fontWeight: 500 }}>
                      {l.listingType === 'RENT' && l.rentalPrice ? `₹${l.rentalPrice}/day` : 'Free'}
                    </td>
                    <td style={{ padding: '16px', fontSize: '0.9rem' }}>
                      {l.availableQty} / {l.totalQuantity} available
                    </td>
                    <td style={{ padding: '16px' }}>
                      <span className="badge" style={{
                        background: l.status === 'AVAILABLE' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(255,255,255,0.05)',
                        color: l.status === 'AVAILABLE' ? 'var(--color-success)' : 'var(--color-text-secondary)',
                        padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600
                      }}>
                        {l.status}
                      </span>
                    </td>
                    <td style={{ padding: '16px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => navigate(`/listings/${l.id}/edit`)}
                          style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                        >
                          Edit
                        </button>
                        {l.status === 'PAUSED' ? (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleStatusChange(l.id, 'AVAILABLE')}
                            style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                          >
                            Resume
                          </button>
                        ) : (
                          <button
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleStatusChange(l.id, 'PAUSED')}
                            style={{ padding: '4px 8px', fontSize: '0.8rem' }}
                          >
                            Pause
                          </button>
                        )}
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleStatusChange(l.id, 'DELETED')}
                          style={{ padding: '4px 8px', fontSize: '0.8rem', color: 'var(--color-error)' }}
                        >
                          Delete
                        </button>
                      </div>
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
