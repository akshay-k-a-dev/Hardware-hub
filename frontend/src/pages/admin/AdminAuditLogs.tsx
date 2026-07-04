import { useEffect, useState } from 'react'
import api from '../../services/api'

interface AuditLog {
  id: string
  action: string
  reason: string | null
  createdAt: string
  admin: {
    name: string
    email: string
  }
  targetUser?: {
    name: string
    email: string
  } | null
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      setLoading(true)
      const res = await api.get<AuditLog[]>('/api/admin/audit-logs')
      if (res.success) {
        setLogs(res.data)
      }
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div>
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <div>
          <h1>Administrative Audit Logs</h1>
          <p className="text-secondary">Track all administrative actions, bans, promotions, and dispute resolutions.</p>
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: '200px', borderRadius: '8px' }} />
      ) : logs.length === 0 ? (
        <div className="card empty-state" style={{ textAlign: 'center' }}>
          <h4>No Audit Logs Recorded</h4>
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <div className="table-responsive">
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
                  <th style={{ padding: '12px' }}>Timestamp</th>
                  <th style={{ padding: '12px' }}>Administrator</th>
                  <th style={{ padding: '12px' }}>Action Type</th>
                  <th style={{ padding: '12px' }}>Target Account</th>
                  <th style={{ padding: '12px' }}>Details / Reason</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(l => (
                  <tr key={l.id} style={{ borderBottom: '1px solid var(--color-border)', fontSize: '0.9rem' }}>
                    <td style={{ padding: '12px', whiteSpace: 'nowrap', color: 'var(--color-text-secondary)' }}>
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td style={{ padding: '12px', fontWeight: 600 }}>{l.admin.name}</td>
                    <td style={{ padding: '12px' }}>
                      <span className="badge" style={{
                        background: 'rgba(255,255,255,0.05)',
                        color: 'var(--color-text-secondary)',
                        padding: '4px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 600
                      }}>
                        {l.action}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      {l.targetUser ? `${l.targetUser.name} (${l.targetUser.email})` : '—'}
                    </td>
                    <td style={{ padding: '12px', color: 'var(--color-text-secondary)' }}>
                      {l.reason || 'No description provided'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
