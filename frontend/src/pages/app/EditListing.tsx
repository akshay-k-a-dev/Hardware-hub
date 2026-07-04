import { useEffect, useState } from 'react'
import { useNavigate, useParams, Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

interface Category {
  id: string
  name: string
}

interface Listing {
  id: string
  title: string
  description: string
  categoryId: string
  brand: string | null
  condition: 'NEW' | 'USED' | 'REFURBISHED'
  listingType: 'RENT' | 'LEND'
  rentalPrice: number | null
  deposit: number | null
  pickupLocation: string
  rules: string | null
  totalQuantity: number
  providerId: string
  images: { url: string }[]
}

export default function EditListingPage() {
  const { user } = useAuth()
  const { id } = useParams<{ id: string }>()
  const { toast } = useToast()
  const navigate = useNavigate()

  // Protect page
  if (user?.providerStatus !== 'APPROVED') {
    return <Navigate to="/dashboard" replace />
  }

  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    title: '',
    description: '',
    categoryId: '',
    brand: '',
    condition: 'USED' as 'NEW' | 'USED' | 'REFURBISHED',
    listingType: 'LEND' as 'RENT' | 'LEND',
    rentalPrice: '',
    deposit: '',
    pickupLocation: '',
    rules: '',
    totalQuantity: 1,
    imageUrl: '',
  })

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      const [catsRes, listingRes] = await Promise.all([
        api.get<Category[]>('/api/categories'),
        api.get<Listing>(`/api/listings/${id}`),
      ])

      if (catsRes.success) {
        setCategories(catsRes.data)
      }

      if (listingRes.success) {
        const item = listingRes.data
        // Verify ownership
        if (item.providerId !== user?.id) {
          toast('error', 'You are not authorized to edit this listing')
          navigate('/my-listings')
          return
        }

        setForm({
          title: item.title,
          description: item.description,
          categoryId: item.categoryId,
          brand: item.brand || '',
          condition: item.condition,
          listingType: item.listingType,
          rentalPrice: item.rentalPrice ? String(item.rentalPrice) : '',
          deposit: item.deposit ? String(item.deposit) : '',
          pickupLocation: item.pickupLocation,
          rules: item.rules || '',
          totalQuantity: item.totalQuantity,
          imageUrl: item.images[0]?.url || '',
        })
      } else {
        toast('error', 'Listing not found')
        navigate('/my-listings')
      }
      setLoading(false)
    }
    loadData()
  }, [id, user, navigate, toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.categoryId) {
      toast('error', 'Please select a category')
      return
    }
    if (form.listingType === 'RENT' && !form.rentalPrice) {
      toast('error', 'Rental price is required for RENT listings')
      return
    }

    setSaving(true)
    const payload = {
      title: form.title,
      description: form.description,
      categoryId: form.categoryId,
      brand: form.brand || undefined,
      condition: form.condition,
      listingType: form.listingType,
      rentalPrice: form.listingType === 'RENT' ? parseFloat(form.rentalPrice) : null,
      deposit: form.deposit ? parseFloat(form.deposit) : null,
      pickupLocation: form.pickupLocation,
      rules: form.rules || null,
      totalQuantity: parseInt(String(form.totalQuantity), 10) || 1,
    }

    const res = await api.patch<any>(`/api/listings/${id}`, payload)
    setSaving(false)

    if (!res.success) {
      toast('error', (res as any).error || 'Failed to update listing')
    } else {
      toast('success', 'Listing updated successfully!')
      navigate('/my-listings')
    }
  }

  if (loading) {
    return <div className="skeleton" style={{ height: '300px', margin: '40px auto', maxWidth: '700px', borderRadius: '8px' }} />
  }

  return (
    <div style={{ maxWidth: '700px', margin: '0 auto', padding: 'var(--space-4) 0' }}>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Edit Listing</h1>
          <p className="text-secondary">Update your hardware information.</p>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="title">Item Title *</label>
            <input
              id="title"
              type="text"
              className="input"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              required
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="category">Category *</label>
              <select
                id="category"
                className="select"
                value={form.categoryId}
                onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                required
              >
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="brand">Brand / Manufacturer</label>
              <input
                id="brand"
                type="text"
                className="input"
                value={form.brand}
                onChange={e => setForm(f => ({ ...f, brand: e.target.value }))}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 'var(--space-4)' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="condition">Condition *</label>
              <select
                id="condition"
                className="select"
                value={form.condition}
                onChange={e => setForm(f => ({ ...f, condition: e.target.value as any }))}
                required
              >
                <option value="NEW">New / Sealed</option>
                <option value="USED">Used / Functional</option>
                <option value="REFURBISHED">Refurbished</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="listingType">Sharing Model *</label>
              <select
                id="listingType"
                className="select"
                value={form.listingType}
                onChange={e => setForm(f => ({ ...f, listingType: e.target.value as any }))}
                required
              >
                <option value="LEND">Lending (Free Borrow)</option>
                <option value="RENT">Renting (Charged Fee)</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="totalQuantity">Total Quantity *</label>
              <input
                id="totalQuantity"
                type="number"
                min="1"
                className="input"
                value={form.totalQuantity}
                onChange={e => setForm(f => ({ ...f, totalQuantity: parseInt(e.target.value, 10) || 1 }))}
                required
              />
            </div>
          </div>

          {form.listingType === 'RENT' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="rentalPrice">Rental Price (₹ per day) *</label>
                <input
                  id="rentalPrice"
                  type="number"
                  min="0.1"
                  step="any"
                  className="input"
                  value={form.rentalPrice}
                  onChange={e => setForm(f => ({ ...f, rentalPrice: e.target.value }))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="deposit">Refundable Deposit (₹)</label>
                <input
                  id="deposit"
                  type="number"
                  min="0"
                  step="any"
                  className="input"
                  value={form.deposit}
                  onChange={e => setForm(f => ({ ...f, deposit: e.target.value }))}
                />
              </div>
            </div>
          )}

          <div className="form-group">
            <label className="form-label" htmlFor="pickupLocation">Pickup Location *</label>
            <input
              id="pickupLocation"
              type="text"
              className="input"
              value={form.pickupLocation}
              onChange={e => setForm(f => ({ ...f, pickupLocation: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">Detailed Description *</label>
            <textarea
              id="description"
              className="input"
              rows={4}
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              required
              style={{ resize: 'vertical' }}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="rules">Lending Rules / Restrictions</label>
            <textarea
              id="rules"
              className="input"
              rows={2}
              value={form.rules}
              onChange={e => setForm(f => ({ ...f, rules: e.target.value }))}
              style={{ resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/my-listings')}
              disabled={saving}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={saving}
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
