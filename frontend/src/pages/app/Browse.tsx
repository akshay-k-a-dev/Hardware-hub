import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import api from '../../services/api'

interface Listing {
  id: string
  title: string
  listingType: 'RENT' | 'LEND'
  rentalPrice: number | null
  deposit: number | null
  status: string
  condition: string
  pickupLocation: string
  totalQuantity: number
  availableQty: number
  category: { name: string }
  images: { url: string }[]
  provider: { id: string; name: string; photo: string | null; isVerified: boolean; trustScore: { score: number; riskLevel: string } | null }
  _count: { waitingQueues: number }
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
  { value: 'trust', label: 'Trust Score' },
]


function statusBadge(status: string, availableQty: number) {
  if (status === 'OUT_OF_STOCK' || availableQty === 0) return <span className="badge badge-out-of-stock">Out of Stock</span>
  if (status === 'LOW_STOCK') return <span className="badge badge-low-stock">Low Stock</span>
  return <span className="badge badge-available">Available</span>
}

function ListingCard({ listing }: { listing: Listing }) {
  const img = listing.images[0]?.url

  return (
    <Link to={`/listings/${listing.id}`} className="listing-card card card-hover">
      <div className="listing-img">
        {img ? <img src={img} alt={listing.title} /> : <div className="listing-img-placeholder">📦</div>}
        <span className={`badge ${listing.listingType === 'RENT' ? 'badge-rent' : 'badge-lend'} listing-type-badge`}>
          {listing.listingType}
        </span>
      </div>
      <div className="listing-body">
        <div className="listing-category text-xs text-muted">{listing.category.name}</div>
        <h4 className="listing-title truncate">{listing.title}</h4>
        <div className="listing-meta">
          <span className="listing-location text-sm text-muted">📍 {listing.pickupLocation}</span>
          {statusBadge(listing.status, listing.availableQty)}
        </div>
        <div className="listing-footer">
          <div className="listing-price">
            {listing.listingType === 'RENT' && listing.rentalPrice
              ? <><span className="price-amount">₹{listing.rentalPrice}</span><span className="text-muted text-xs">/day</span></>
              : <span className="price-free">Free to Borrow</span>}
          </div>
          <div className="listing-trust text-xs text-muted">
            ⭐ {listing.provider.trustScore?.score ?? 0}
          </div>
        </div>
      </div>
    </Link>
  )
}

export default function BrowsePage() {
  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)

  const [filters, setFilters] = useState({
    q: '',
    categoryId: '',
    listingType: '',
    availability: '',
    sort: 'newest',
  })

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (filters.q) params.set('q', filters.q)
    if (filters.listingType) params.set('listingType', filters.listingType)
    if (filters.availability) params.set('availability', filters.availability)
    params.set('sort', filters.sort)
    params.set('page', String(page))

    const res = await api.get<Listing[]>(`/api/listings?${params}`)
    if (res.success) {
      setListings(res.data)
      setTotal((res as any).meta?.total ?? 0)
    }
    setLoading(false)
  }, [filters, page])

  useEffect(() => { load() }, [load])

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Browse Hardware</h1>
          <p className="text-secondary">{total} listings available</p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="browse-filters card" style={{ marginBottom: 'var(--space-6)', padding: 'var(--space-5)' }}>
        <div className="browse-filter-row">
          <input
            type="text"
            className="input"
            placeholder="Search by name, brand, category…"
            value={filters.q}
            onChange={e => { setFilters(f => ({ ...f, q: e.target.value })); setPage(1) }}
            style={{ flex: 1 }}
          />
          <select
            className="select"
            value={filters.listingType}
            onChange={e => { setFilters(f => ({ ...f, listingType: e.target.value })); setPage(1) }}
            style={{ width: 160 }}
          >
            <option value="">All Types</option>
            <option value="RENT">For Rent</option>
            <option value="LEND">Free Borrow</option>
          </select>
          <select
            className="select"
            value={filters.availability}
            onChange={e => { setFilters(f => ({ ...f, availability: e.target.value })); setPage(1) }}
            style={{ width: 160 }}
          >
            <option value="">Any Availability</option>
            <option value="AVAILABLE">Available Now</option>
            <option value="OUT_OF_STOCK">Out of Stock</option>
          </select>
          <select
            className="select"
            value={filters.sort}
            onChange={e => { setFilters(f => ({ ...f, sort: e.target.value })); setPage(1) }}
            style={{ width: 180 }}
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* Listings Grid */}
      {loading ? (
        <div className="listings-grid">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="card" style={{ height: 280 }}>
              <div className="skeleton" style={{ height: '55%', borderRadius: 8 }} />
              <div style={{ padding: 'var(--space-4)' }}>
                <div className="skeleton" style={{ height: 14, borderRadius: 4, marginBottom: 8, width: '60%' }} />
                <div className="skeleton" style={{ height: 20, borderRadius: 4, marginBottom: 12 }} />
                <div className="skeleton" style={{ height: 14, borderRadius: 4, width: '40%' }} />
              </div>
            </div>
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h3>No listings found</h3>
          <p>Try adjusting your filters or search query.</p>
        </div>
      ) : (
        <div className="listings-grid">
          {listings.map(l => <ListingCard key={l.id} listing={l} />)}
        </div>
      )}

      {/* Pagination */}
      {total > 20 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 'var(--space-3)', marginTop: 'var(--space-8)' }}>
          <button className="btn btn-secondary" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>← Prev</button>
          <span style={{ padding: '10px 16px', color: 'var(--color-text-muted)' }}>Page {page} of {Math.ceil(total / 20)}</span>
          <button className="btn btn-secondary" onClick={() => setPage(p => p + 1)} disabled={page >= Math.ceil(total / 20)}>Next →</button>
        </div>
      )}
    </div>
  )
}
