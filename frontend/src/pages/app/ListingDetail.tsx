import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

export default function ListingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()
  const [listing, setListing] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [requesting, setRequesting] = useState(false)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (!id) return
    api.get<any>(`/api/listings/${id}`).then(res => {
      if (res.success) setListing(res.data)
      setLoading(false)
    })
  }, [id])

  const handleRequest = async () => {
    if (!listing) return
    setRequesting(true)
    const res = await api.post<any>('/api/rentals', { listingId: listing.id, notes })
    setRequesting(false)
    if (res.success) {
      toast('success', 'Request submitted!')
      navigate('/rentals')
    } else {
      toast('error', (res as any).error || 'Request failed')
    }
  }

  const handleJoinWaitlist = async () => {
    if (!listing) return
    const res = await api.post<any>(`/api/waiting-list/${listing.id}/join`, {})
    if (res.success) toast('success', 'Joined waiting list!')
    else toast('error', (res as any).error || 'Failed')
  }

  if (loading) return <div className="skeleton" style={{ height: 400, borderRadius: 12 }} />
  if (!listing) return <div className="empty-state"><div className="empty-icon">❌</div><h3>Listing not found</h3></div>

  const isOwner = user?.id === listing.providerId
  const isAvailable = ['AVAILABLE', 'LOW_STOCK'].includes(listing.status) && listing.availableQty > 0

  return (
    <div>
      <button className="btn btn-ghost btn-sm" onClick={() => navigate(-1)} style={{ marginBottom: 'var(--space-4)' }}>← Back</button>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 'var(--space-8)', alignItems: 'start' }}>
        {/* Main */}
        <div>
          <div className="card" style={{ overflow: 'hidden', padding: 0, marginBottom: 'var(--space-6)' }}>
            {listing.images[0] ? (
              <img src={listing.images[0].url} alt={listing.title} style={{ width: '100%', height: 320, objectFit: 'cover' }} />
            ) : (
              <div style={{ height: 200, background: 'var(--color-bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '4rem', opacity: 0.3 }}>📦</div>
            )}
          </div>

          <div className="card">
            <div style={{ display: 'flex', gap: 'var(--space-3)', marginBottom: 'var(--space-4)', flexWrap: 'wrap' }}>
              <span className={`badge ${listing.listingType === 'RENT' ? 'badge-rent' : 'badge-lend'}`}>{listing.listingType}</span>
              <span className={`badge badge-${listing.status.toLowerCase().replace('_', '-')}`}>{listing.status.replace('_', ' ')}</span>
              <span className="badge" style={{ background: 'var(--color-bg-elevated)' }}>{listing.condition}</span>
            </div>
            <h2 style={{ marginBottom: 'var(--space-2)' }}>{listing.title}</h2>
            <p style={{ marginBottom: 'var(--space-4)' }}>{listing.category.name} {listing.brand ? `· ${listing.brand}` : ''}</p>
            <div className="divider" />
            <h4 style={{ marginBottom: 'var(--space-3)' }}>Description</h4>
            <p style={{ whiteSpace: 'pre-wrap' }}>{listing.description}</p>
            {listing.rules && (<><div className="divider" /><h4 style={{ marginBottom: 'var(--space-3)' }}>Rules</h4><p>{listing.rules}</p></>)}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="card">
            <div style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--font-display)', marginBottom: 'var(--space-2)' }}>
              {listing.listingType === 'RENT' && listing.rentalPrice ? `₹${listing.rentalPrice}/day` : 'Free to Borrow'}
            </div>
            {listing.deposit && <p className="text-sm text-muted">Deposit: ₹{listing.deposit}</p>}
            <p className="text-sm" style={{ margin: 'var(--space-3) 0' }}>📍 {listing.pickupLocation}</p>
            <p className="text-sm text-muted">{listing.availableQty} of {listing.totalQuantity} available</p>
            <div className="divider" />
            {!isOwner && (
              <>
                {isAvailable ? (
                  <>
                    <div className="form-group" style={{ marginBottom: 'var(--space-4)' }}>
                      <label className="form-label">Notes (optional)</label>
                      <textarea className="textarea" style={{ minHeight: 70 }} value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any message to provider…" />
                    </div>
                    <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleRequest} disabled={requesting}>
                      {requesting ? 'Sending…' : listing.listingType === 'RENT' ? 'Request Rental' : 'Request Borrow'}
                    </button>
                  </>
                ) : (
                  <button className="btn btn-secondary" style={{ width: '100%' }} onClick={handleJoinWaitlist}>Join Waiting List</button>
                )}
              </>
            )}
            {isOwner && <p className="text-sm text-muted text-center">This is your listing</p>}
          </div>

          {/* Provider */}
          <div className="card">
            <h5 style={{ marginBottom: 'var(--space-4)' }}>Provider</h5>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--color-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: 'var(--color-accent)' }}>
                {listing.provider.name[0]}
              </div>
              <div>
                <div className="font-semibold">{listing.provider.name}</div>
                <div className="text-sm text-muted">Trust: {listing.provider.trustScore?.score ?? 0}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
