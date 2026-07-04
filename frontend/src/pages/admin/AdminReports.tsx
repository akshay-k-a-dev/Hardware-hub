import { useEffect, useState } from 'react'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

interface Report {
  id: string
  targetType: 'LISTING' | 'PROVIDER' | 'BORROWER'
  targetId: string
  reason: string
  description: string | null
  status: 'PENDING' | 'DISMISSED' | 'ACTION_TAKEN'
  createdAt: string
  reporter: {
    name: string
    email: string
  }
}

export default function AdminReportsPage() {
  const { toast } = useToast()
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('PENDING')
  const [actioningId, setActioningId] = useState<string | null>(null)

  const loadReports = async () => {
    setLoading(true)
    const res = await api.get<Report[]>(`/api/admin/reports?status=${statusFilter}`)
    if (res.success) {
      setReports(res.data)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadReports()
  }, [statusFilter])

  const handleResolve = async (id: string, action: 'DISMISSED' | 'ACTION_TAKEN') => {
    setActioningId(id)
    const res = await api.patch<any>(`/api/admin/reports/${id}/resolve`, { status: action })
    setActioningId(null)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to resolve report')
    } else {
      toast('success', `Report resolved: ${action.toLowerCase().replace('_', ' ')}`)
      loadReports()
    }
  }

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Report Moderation Queue</h1>
          <p className="text-secondary">Review complaints and reports filed by the community.</p>
        </div>
        <div>
          <select
            className="select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{ width: '180px' }}
          >
            <option value="PENDING">Pending Review</option>
            <option value="DISMISSED">Dismissed</option>
            <option value="ACTION_TAKEN">Action Taken</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '160px', borderRadius: '8px' }} />
      ) : reports.length === 0 ? (
        <div className="card empty-state" style={{ textAlign: 'center' }}>
          <h4>No Reports Found</h4>
          <p className="text-secondary">Everything is clean!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {reports.map(r => (
            <div key={r.id} className="card" style={{ padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--color-error)', fontWeight: 600, fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px' }}>
                    Reported {r.targetType}
                  </span>
                  <h4 style={{ margin: '8px 0 4px 0' }}>{r.reason}</h4>
                  {r.description && <p style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: 'var(--color-text)' }}>{r.description}</p>}
                  <div className="text-xs text-muted">
                    Filed by {r.reporter.name} ({r.reporter.email}) on {new Date(r.createdAt).toLocaleString()}
                  </div>
                  <div className="text-xs text-muted" style={{ marginTop: '4px', fontFamily: 'monospace' }}>
                    Target ID: {r.targetId}
                  </div>
                </div>

                {r.status === 'PENDING' && (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn btn-success btn-sm"
                      onClick={() => handleResolve(r.id, 'ACTION_TAKEN')}
                      disabled={actioningId !== null}
                    >
                      Resolve (Action Taken)
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleResolve(r.id, 'DISMISSED')}
                      disabled={actioningId !== null}
                    >
                      Dismiss
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
