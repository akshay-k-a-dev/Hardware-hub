import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import api from '../../services/api'

interface TransactionDetail {
  id: string
  status: 'SCHEDULED' | 'ACTIVE' | 'RETURNED' | 'COMPLETED' | 'OVERDUE' | 'DISPUTED'
  createdAt: string
  pickupDate: string | null
  returnedAt: string | null
  returnDueDate: string | null
  request: {
    quantity: number
    notes: string | null
    startDate: string | null
    endDate: string | null
    listing: {
      id: string
      title: string
      listingType: 'RENT' | 'LEND'
      rentalPrice: number | null
      deposit: number | null
      pickupLocation: string
      provider: { id: string; name: string; email: string }
    }
    borrower: { id: string; name: string; email: string }
  }
  disputes: {
    id: string
    status: string
    reason: string
    resolution: string | null
  }[]
}

export default function TransactionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { toast } = useToast()
  const [tx, setTx] = useState<TransactionDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [actioning, setActioning] = useState(false)

  // Dispute form state
  const [showDisputeForm, setShowDisputeForm] = useState(false)
  const [disputeReason, setDisputeReason] = useState('')
  const [disputeDesc, setDisputeDesc] = useState('')

  const loadData = async () => {
    setLoading(true)
    const res = await api.get<TransactionDetail>(`/api/transactions/${id}`)
    if (res.success) {
      setTx(res.data)
    }
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [id])

  if (loading) {
    return <div className="skeleton" style={{ height: '300px', margin: '40px auto', maxWidth: '800px', borderRadius: '8px' }} />
  }

  if (!tx) {
    return (
      <div className="card empty-state" style={{ textAlign: 'center', margin: '40px auto', maxWidth: '600px' }}>
        <h3>Transaction Not Found</h3>
        <p>This transaction agreement could not be located or you do not have permission to view it.</p>
        <Link to="/transactions" className="btn btn-primary">Back to Transactions</Link>
      </div>
    )
  }

  const isBorrower = tx.request.borrower.id === user?.id
  const isProvider = tx.request.listing.provider.id === user?.id

  const handleActivate = async () => {
    setActioning(true)
    const res = await api.patch<any>(`/api/transactions/${id}/activate`, {})
    setActioning(false)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to activate')
    } else {
      toast('success', 'Transaction activated. Hardware marked as picked up!')
      loadData()
    }
  }

  const handleReturnRequest = async () => {
    setActioning(true)
    const res = await api.patch<any>(`/api/transactions/${id}/return-request`, {})
    setActioning(false)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to request return')
    } else {
      toast('success', 'Return request sent. Lender has been notified to verify.')
      loadData()
    }
  }

  const handleComplete = async () => {
    setActioning(true)
    const res = await api.patch<any>(`/api/transactions/${id}/complete`, {})
    setActioning(false)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to complete transaction')
    } else {
      toast('success', 'Transaction completed. Inventory restored and trust updated!')
      loadData()
    }
  }

  const handleDisputeSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!disputeReason) return
    setActioning(true)
    const res = await api.post<any>('/api/disputes', {
      transactionId: id,
      reason: disputeReason,
      description: disputeDesc,
    })
    setActioning(false)
    if (!res.success) {
      toast('error', (res as any).error || 'Failed to open dispute')
    } else {
      toast('success', 'Dispute opened. Support administrators have been alerted.')
      setShowDisputeForm(false)
      loadData()
    }
  }

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto', padding: 'var(--space-4) 0' }}>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <Link to="/transactions" style={{ textDecoration: 'none', color: 'var(--color-accent)', fontSize: '0.9rem' }}>
            ← Back to Transactions
          </Link>
          <h1 style={{ marginTop: '8px' }}>Transaction Details</h1>
          <p className="text-secondary" style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>ID: {tx.id}</p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-6)' }}>
        {/* Main details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="card">
            <h3 style={{ marginBottom: 'var(--space-4)' }}>Status: {tx.status}</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div>
                <span className="text-muted text-sm">Item:</span>
                <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>{tx.request.listing.title}</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <span className="text-muted text-sm">Quantity:</span>
                  <div>{tx.request.quantity} unit(s)</div>
                </div>
                <div>
                  <span className="text-muted text-sm">Type:</span>
                  <div>{tx.request.listing.listingType}</div>
                </div>
              </div>
              {tx.request.notes && (
                <div>
                  <span className="text-muted text-sm">Borrower's Note:</span>
                  <p style={{ margin: 0, fontSize: '0.9rem', fontStyle: 'italic' }}>{tx.request.notes}</p>
                </div>
              )}
            </div>
          </div>

          {/* Action Card */}
          <div className="card" style={{ background: 'rgba(255,255,255,0.01)' }}>
            <h4 style={{ marginBottom: 'var(--space-3)' }}>Transaction Workflow Actions</h4>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              {/* Mark picked up: provider only, SCHEDULED state */}
              {tx.status === 'SCHEDULED' && isProvider && (
                <button className="btn btn-primary" onClick={handleActivate} disabled={actioning}>
                  Confirm Pickup / Handed Over
                </button>
              )}

              {/* Request return: borrower only, ACTIVE state */}
              {tx.status === 'ACTIVE' && isBorrower && (
                <button className="btn btn-primary" onClick={handleReturnRequest} disabled={actioning}>
                  Initiate Return
                </button>
              )}

              {/* Confirm return: provider only, RETURNED state */}
              {tx.status === 'RETURNED' && isProvider && (
                <button className="btn btn-primary" onClick={handleComplete} disabled={actioning}>
                  Confirm Return Completed
                </button>
              )}

              {/* Open dispute: active states, either party */}
              {['ACTIVE', 'OVERDUE', 'RETURNED'].includes(tx.status) && !showDisputeForm && (
                <button className="btn btn-secondary" style={{ color: 'var(--color-error)' }} onClick={() => setShowDisputeForm(true)}>
                  Open Dispute
                </button>
              )}
            </div>

            {tx.status === 'SCHEDULED' && (
              <p className="text-secondary text-sm" style={{ marginTop: '12px', marginBottom: 0 }}>
                Awaiting physical pickup of the item. Once the borrower receives it, the lender should click "Confirm Pickup".
              </p>
            )}

            {showDisputeForm && (
              <form onSubmit={handleDisputeSubmit} style={{ marginTop: '20px', borderTop: '1px solid var(--color-border)', paddingTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h5>File a Trust Dispute</h5>
                <div className="form-group">
                  <label className="form-label" htmlFor="reason">Dispute Reason *</label>
                  <input
                    id="reason"
                    type="text"
                    className="input"
                    placeholder="e.g. Item returned damaged, missing parts"
                    value={disputeReason}
                    onChange={e => setDisputeReason(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="description">Details / Evidence Description</label>
                  <textarea
                    id="description"
                    className="input"
                    rows={3}
                    placeholder="Provide details about the issue. You can upload proof or messages in the admin portal once opened."
                    value={disputeDesc}
                    onChange={e => setDisputeDesc(e.target.value)}
                  />
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button type="submit" className="btn btn-primary" style={{ background: 'var(--color-error)' }}>
                    Submit Dispute
                  </button>
                  <button type="button" className="btn btn-secondary" onClick={() => setShowDisputeForm(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Sidebar Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <div className="card">
            <h4>Timeline</h4>
            <div style={{ fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
              <div>
                <span className="text-muted block text-xs">Agreement Date:</span>
                <span>{new Date(tx.createdAt).toLocaleDateString()}</span>
              </div>
              {tx.pickupDate && (
                <div>
                  <span className="text-muted block text-xs">Picked Up:</span>
                  <span>{new Date(tx.pickupDate).toLocaleDateString()}</span>
                </div>
              )}
              {tx.returnedAt && (
                <div>
                  <span className="text-muted block text-xs">Returned:</span>
                  <span>{new Date(tx.returnedAt).toLocaleDateString()}</span>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <h4>Parties</h4>
            <div style={{ fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
              <div>
                <span className="text-muted block text-xs">Lender (Provider):</span>
                <span className="font-semibold">{tx.request.listing.provider.name}</span>
                <span className="block text-xs text-muted">{tx.request.listing.provider.email}</span>
              </div>
              <div>
                <span className="text-muted block text-xs">Borrower:</span>
                <span className="font-semibold">{tx.request.borrower.name}</span>
                <span className="block text-xs text-muted">{tx.request.borrower.email}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
