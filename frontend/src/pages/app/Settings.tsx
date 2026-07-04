import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

export default function SettingsPage() {
  const { user, refreshUser } = useAuth()
  const { toast } = useToast()
  
  const [form, setForm] = useState({
    name: user?.name || '',
    bio: user?.bio || '',
    location: user?.location || '',
    photo: user?.photo || '',
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    const res = await api.patch<any>('/api/users/me', {
      name: form.name,
      bio: form.bio || undefined,
      location: form.location || undefined,
      photo: form.photo || undefined,
    })

    setLoading(false)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to update profile')
    } else {
      toast('success', 'Profile updated successfully!')
      await refreshUser()
    }
  }

  return (
    <div style={{ maxWidth: '600px', margin: '0 auto', padding: 'var(--space-4) 0' }}>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Profile Settings</h1>
          <p className="text-secondary">Update your public profile details.</p>
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="name">Full Name *</label>
            <input
              id="name"
              type="text"
              className="input"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="location">Location</label>
            <input
              id="location"
              type="text"
              className="input"
              placeholder="e.g. Bangalore, India"
              value={form.location}
              onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="photo">Profile Photo URL</label>
            <input
              id="photo"
              type="url"
              className="input"
              placeholder="https://example.com/avatar.jpg"
              value={form.photo}
              onChange={e => setForm(f => ({ ...f, photo: e.target.value }))}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="bio">About Me / Bio</label>
            <textarea
              id="bio"
              className="input"
              rows={4}
              placeholder="Tell others what kind of projects you work on, or what hardware you usually lend/borrow."
              value={form.bio}
              onChange={e => setForm(f => ({ ...f, bio: e.target.value }))}
              style={{ resize: 'vertical' }}
            />
          </div>

          <div style={{ marginTop: 'var(--space-2)' }}>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
            >
              {loading ? 'Saving Changes...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
