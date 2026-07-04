export default function Footer() {
  return (
    <footer style={{
      borderTop: '1px solid var(--color-border)',
      padding: 'var(--space-10) 0',
      marginTop: 'auto',
    }}>
      <div className="container" style={{ textAlign: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
          <span style={{ fontSize: '1.2rem', color: 'var(--color-cta)' }}>⬡</span>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.1rem' }}>
            Hardware<span style={{ color: 'var(--color-cta)' }}>Hub</span>
          </span>
        </div>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.875rem' }}>
          Trust-first peer-to-peer hardware sharing for makers, students, and engineers.
        </p>
        <p style={{ color: 'var(--color-text-muted)', fontSize: '0.8rem', marginTop: 'var(--space-4)' }}>
          © {new Date().getFullYear()} HardwareHub. All rights reserved.
        </p>
      </div>
    </footer>
  )
}
