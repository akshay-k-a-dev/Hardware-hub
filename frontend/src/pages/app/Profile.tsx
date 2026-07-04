import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../../services/api'

interface UserProfile {
  id: string
  name: string
  photo: string | null
  bio: string | null
  location: string | null
  isVerified: boolean
  createdAt: string
  trustScore: {
    score: number
    totalBorrows: number
    onTimeReturns: number
    lateReturns: number
    completedRentals: number
    completedLending: number
    completedBorrows: number
    disputesLost: number
    riskLevel: 'LOW' | 'MEDIUM' | 'HIGH'
  }
  returnReliability: number | null
}

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>()
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const res = await api.get<UserProfile>(`/api/users/${id}`)
      if (res.success) {
        setProfile(res.data)
      }
      setLoading(false)
    }
    load()
  }, [id])

  if (loading) {
    return <div className="skeleton" style={{ height: '300px', margin: '40px auto', maxWidth: '800px', borderRadius: '8px' }} />
  }

  if (!profile) {
    return (
      <div className="card empty-state" style={{ textAlign: 'center', margin: '40px auto', maxWidth: '600px' }}>
        <h3>Profile Not Found</h3>
        <p>The requested user profile does not exist or has been deactivated.</p>
        <Link to="/dashboard" className="btn btn-primary">Go to Dashboard</Link>
      </div>
    )
  }

  const riskColor = (level: string) =>
    level === 'LOW' ? 'var(--color-success)' :
    level === 'HIGH' ? 'var(--color-error)' :
    'var(--color-warning)'

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: 'var(--space-4) 0' }}>
      <div className="card" style={{ padding: 'var(--space-6)', marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)', flexWrap: 'wrap' }}>
          <div style={{
            width: '100px', height: '100px', borderRadius: '50%',
            background: 'var(--color-accent)', display: 'flex', alignItems: 'center',
            justifyContent: 'center', fontSize: '2.5rem', fontWeight: 700, color: '#fff',
            overflow: 'hidden'
          }}>
            {profile.photo ? <img src={profile.photo} alt={profile.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : profile.name[0].toUpperCase()}
          </div>
          <div style={{ flex: 1 }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
              {profile.name}
              {profile.isVerified && <span className="badge" style={{ background: 'var(--color-accent)', color: '#fff', fontSize: '0.75rem', padding: '2px 6px', borderRadius: '4px' }}>VERIFIED</span>}
            </h2>
            <p className="text-secondary" style={{ margin: '4px 0 8px 0' }}>
              📍 {profile.location || 'Location not specified'} • Joined {new Date(profile.createdAt).toLocaleDateString()}
            </p>
            {profile.bio && <p style={{ margin: 0, fontSize: '0.95rem', lineHeight: 1.5 }}>{profile.bio}</p>}
          </div>
        </div>
      </div>

      <h3 style={{ marginBottom: 'var(--space-4)' }}>Community Trust & Stats</h3>
      
      <div className="stats-row" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginBottom: 'var(--space-6)' }}>
        <div className="stat-card card">
          <div className="stat-card-label">Trust Reputation</div>
          <div className="stat-card-value" style={{ color: 'var(--color-accent)' }}>
            {profile.trustScore.score}
          </div>
          <div className="stat-card-sub text-muted">score points</div>
        </div>

        <div className="stat-card card">
          <div className="stat-card-label">Return Reliability</div>
          <div className="stat-card-value" style={{ color: 'var(--color-success)' }}>
            {profile.returnReliability !== null ? `${profile.returnReliability}%` : '—'}
          </div>
          <div className="stat-card-sub text-muted">on-time returns</div>
        </div>

        <div className="stat-card card">
          <div className="stat-card-label">Risk Assessment</div>
          <div className="stat-card-value" style={{ color: riskColor(profile.trustScore.riskLevel) }}>
            {profile.trustScore.riskLevel}
          </div>
          <div className="stat-card-sub text-muted">borrow risk tier</div>
        </div>
      </div>

      <div className="card">
        <h4 style={{ marginBottom: '16px' }}>Transaction Overview</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px' }}>
          <div style={{ borderRight: '1px solid var(--color-border)', paddingRight: '12px' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-accent)' }}>{profile.trustScore.completedRentals}</div>
            <div className="text-secondary text-sm">Rentals Completed</div>
          </div>
          <div style={{ borderRight: '1px solid var(--color-border)', paddingRight: '12px' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--color-success)' }}>{profile.trustScore.completedLending}</div>
            <div className="text-secondary text-sm">Lending Completed</div>
          </div>
          <div style={{ borderRight: '1px solid var(--color-border)', paddingRight: '12px' }}>
            <div style={{ fontSize: '1.5rem', fontWeight: 700 }}>{profile.trustScore.completedBorrows}</div>
            <div className="text-secondary text-sm">Items Borrowed</div>
          </div>
          <div>
            <div style={{ fontSize: '1.5rem', fontWeight: 700, color: profile.trustScore.lateReturns > 0 ? 'var(--color-error)' : 'var(--color-text)' }}>
              {profile.trustScore.lateReturns}
            </div>
            <div className="text-secondary text-sm">Late Returns</div>
          </div>
        </div>
      </div>
    </div>
  )
}
