import { useEffect, useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

interface Category {
  id: string
  name: string
}

export default function CreateListingPage() {
  const { user } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  // Protect page
  if (user?.providerStatus !== 'APPROVED') {
    return <Navigate to="/dashboard" replace />
  }

  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(false)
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
    async function loadCategories() {
      const res = await api.get<Category[]>('/api/categories')
      if (res.success && res.data.length > 0) {
        setCategories(res.data)
        setForm(f => ({ ...f, categoryId: res.data[0].id }))
      }
    }
    loadCategories()
  }, [])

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

    setLoading(true)
    const payload = {
      title: form.title,
      description: form.description,
      categoryId: form.categoryId,
      brand: form.brand || undefined,
      condition: form.condition,
      listingType: form.listingType,
      rentalPrice: form.listingType === 'RENT' ? parseFloat(form.rentalPrice) : undefined,
      deposit: form.deposit ? parseFloat(form.deposit) : undefined,
      pickupLocation: form.pickupLocation,
      rules: form.rules || undefined,
      totalQuantity: parseInt(String(form.totalQuantity), 10) || 1,
      images: form.imageUrl ? [{ url: form.imageUrl, altText: form.title, order: 0 }] : undefined,
    }

    const res = await api.post<any>('/api/listings', payload)
    setLoading(false)

    if (!res.success) {
      toast('error', (res as any).error || 'Failed to create listing')
    } else {
      toast('success', 'Listing created successfully!')
      navigate('/my-listings')
    }
  }

  return (
    <div style={{ maxWidth: '700px', margin: '0 auto', padding: 'var(--space-4) 0' }}>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Create New Listing</h1>
          <p className="text-secondary">Share your hardware with the community.</p>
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
              placeholder="e.g. Raspberry Pi 4 Model B (4GB)"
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
                placeholder="e.g. Raspberry Pi Foundation"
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
                  placeholder="e.g. 50"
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
                  placeholder="e.g. 500 (optional)"
                  value={form.deposit}
                  onChange={e => setForm(f => ({ ...f, deposit: e.target.value }))}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
            <div className="form-group">
              <label className="form-label" htmlFor="pickupLocation">Pickup Location *</label>
              <input
                id="pickupLocation"
                type="text"
                className="input"
                placeholder="e.g. Lab 4B, Campus Hostel"
                value={form.pickupLocation}
                onChange={e => setForm(f => ({ ...f, pickupLocation: e.target.value }))}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="imageUrl">Image URL</label>
              <input
                id="imageUrl"
                type="url"
                className="input"
                placeholder="https://example.com/image.jpg"
                value={form.imageUrl}
                onChange={e => setForm(f => ({ ...f, imageUrl: e.target.value }))}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">Detailed Description *</label>
            <textarea
              id="description"
              className="input"
              rows={4}
              placeholder="Provide a detailed description of the item, condition, accessories included, etc."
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
              placeholder="e.g. Do not solder on board, return with all jumper cables..."
              value={form.rules}
              onChange={e => setForm(f => ({ ...f, rules: e.target.value }))}
              style={{ resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => navigate('/dashboard')}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create Listing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
