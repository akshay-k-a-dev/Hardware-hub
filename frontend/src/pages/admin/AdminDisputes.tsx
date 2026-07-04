import { useEffect, useState } from 'react'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

interface Dispute {
  id: string
  reason: string
  description: string | null
  status: 'OPEN' | 'EVIDENCE_SUBMITTED' | 'RESOLVED'
  resolution: string | null
  createdAt: string
  openedBy: {
    name: string
  }
  transaction: {
    request: {
      listing: {
        title: string
        providerId: string
      }
      borrower: {
        name: string
      }
    }
  }
}

export default function AdminDisputesPage() {
  const { toast } = useToast()
  const [disputes, setDisputes] = useState<Dispute[]>([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('OPEN')
  const [actioningId, setActioningId] = useState<string | null>(null)

  const loadDisputes = async () => {
    setLoading(true)
    const res = await api.get<Dispute[]>(`/api/admin/disputes?status=${statusFilter}`)
    if (res.success) {
      setDisputes(res.data)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadDisputes()
  }, [statusFilter])

  const handleResolve = async (id: string, resolution: 'BORROWER_WINS' | 'PROVIDER_WINS' | 'PARTIAL_RESOLUTION' | 'MANUAL_SETTLEMENT') => {
    const notes = window.prompt(`Enter resolution notes for ${resolution.replace('_', ' ')}:`)
    if (notes === null) return
    setActioningId(id)
    const res = await api.patch<any>(`/api/admin/disputes/${id}/resolve`, { resolution, notes })
    setActioningId(null)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to resolve dispute')
    } else {
      toast('success', 'Dispute resolved successfully')
      loadDisputes()
    }
  }

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Dispute Mediation</h1>
          <p className="text-secondary">Review transaction disputes and make resolution rulings.</p>
        </div>
        <div>
          <select
            className="select"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            style={{ width: '180px' }}
          >
            <option value="OPEN">Open Disputes</option>
            <option value="EVIDENCE_SUBMITTED">Evidence Submitted</option>
            <option value="RESOLVED">Resolved Disputes</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '160px', borderRadius: '8px' }} />
      ) : disputes.length === 0 ? (
        <div className="card empty-state" style={{ textAlign: 'center' }}>
          <h4>No Disputes Found</h4>
          <p className="text-secondary">No active disputes are pending mediation.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {disputes.map(d => (
            <div key={d.id} className="card" style={{ padding: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                <div>
                  <span className="badge" style={{ background: 'rgba(245, 158, 11, 0.1)', color: 'var(--color-warning)', fontWeight: 600, fontSize: '0.75rem', padding: '4px 8px', borderRadius: '4px' }}>
                    Status: {d.status}
                  </span>
                  <h4 style={{ margin: '8px 0 4px 0' }}>Item: {d.transaction.request.listing.title}</h4>
                  <p style={{ margin: '4px 0', fontSize: '0.95rem' }}><strong>Issue:</strong> {d.reason}</p>
                  {d.description && <p style={{ margin: '0 0 12px 0', fontSize: '0.9rem', color: 'var(--color-text-secondary)' }}>{d.description}</p>}
                  
                  <div style={{ display: 'flex', gap: '24px', margin: '8px 0', fontSize: '0.85rem' }} className="text-secondary">
                    <div><strong>Opened By:</strong> {d.openedBy.name}</div>
                    <div><strong>Borrower:</strong> {d.transaction.request.borrower.name}</div>
                  </div>
                  
                  <div className="text-xs text-muted">
                    Created on {new Date(d.createdAt).toLocaleString()}
                  </div>
                </div>

                {d.status !== 'RESOLVED' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <button
                      className="btn btn-success btn-sm"
                      onClick={() => handleResolve(d.id, 'BORROWER_WINS')}
                      disabled={actioningId !== null}
                    >
                      Rule Borrower Wins
                    </button>
                    <button
                      className="btn btn-error btn-sm"
                      onClick={() => handleResolve(d.id, 'PROVIDER_WINS')}
                      disabled={actioningId !== null}
                    >
                      Rule Lender Wins
                    </button>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleResolve(d.id, 'PARTIAL_RESOLUTION')}
                      disabled={actioningId !== null}
                    >
                      Partial Resolution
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
