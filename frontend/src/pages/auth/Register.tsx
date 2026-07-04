import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import './Auth.css'

export default function RegisterPage() {
  const { register } = useAuth()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [form, setForm] = useState({ name: '', email: '', password: '', location: '', registerAsProvider: false })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters')
      return
    }
    setLoading(true)
    setError('')
    const res = await register(form)
    setLoading(false)
    if (res.success) {
      toast('success', 'Account created! Welcome to HardwareHub.')
      navigate('/dashboard')
    } else {
      setError(res.error || 'Registration failed')
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-bg" />
      <div className="auth-card card">
        <div className="auth-logo">
          <span>⬡</span>
          <span>Hardware<span className="logo-accent">Hub</span></span>
        </div>
        <h2>Create your account</h2>
        <p className="auth-subtitle">Join the hardware sharing community</p>

        {error && <div className="auth-error">{error}</div>}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label" htmlFor="name">Full Name</label>
            <input
              id="name"
              type="text"
              className="input"
              placeholder="John Doe"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className="input"
              placeholder="you@example.com"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="location">Location <span className="text-muted">(optional)</span></label>
            <input
              id="location"
              type="text"
              className="input"
              placeholder="City, Country"
              value={form.location}
              onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="input"
              placeholder="Min. 8 characters"
              value={form.password}
              onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
              required
            />
          </div>
          <div className="form-group checkbox-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '15px 0' }}>
            <input
              id="registerAsProvider"
              type="checkbox"
              style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              checked={form.registerAsProvider}
              onChange={e => setForm(f => ({ ...f, registerAsProvider: e.target.checked }))}
            />
            <label htmlFor="registerAsProvider" style={{ fontSize: '0.9rem', cursor: 'pointer', userSelect: 'none' }}>
              Register as a Hardware Provider / Lender <br/>
              <span className="text-muted" style={{ fontSize: '0.75rem' }}>(Requires admin manual approval)</span>
            </label>
          </div>
          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in →</Link>
        </p>
      </div>
    </div>
  )
}
