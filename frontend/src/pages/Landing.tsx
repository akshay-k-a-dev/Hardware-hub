import { Link } from 'react-router-dom'
import './Landing.css'

const CATEGORIES = [
  { icon: '🔬', name: 'Microcontrollers', desc: 'Arduino, ESP32, STM32' },
  { icon: '💻', name: 'Single Board Computers', desc: 'Raspberry Pi, Orange Pi' },
  { icon: '📡', name: 'Sensors', desc: 'Temperature, Motion, RFID' },
  { icon: '📶', name: 'Communication Modules', desc: 'GSM, Bluetooth, LoRa' },
  { icon: '⚙️', name: 'Motors & Actuators', desc: 'Servo, Stepper, DC Motors' },
  { icon: '🔧', name: 'Development Tools', desc: 'Oscilloscopes, Multimeters' },
  { icon: '🤖', name: 'Robotics', desc: 'Chassis, Kits, Wheels' },
  { icon: '📺', name: 'Displays', desc: 'LCD, OLED, TFT' },
]

const HOW_IT_WORKS = [
  { step: '01', title: 'Find Hardware', desc: 'Browse listings by category, filter by availability, price, and trust score.' },
  { step: '02', title: 'Submit Request', desc: 'Send a rental or borrow request. Providers review and approve.' },
  { step: '03', title: 'Pick Up & Use', desc: 'Coordinate pickup with the provider and use the equipment.' },
  { step: '04', title: 'Return & Build Trust', desc: 'Return on time to earn trust points and build your reputation.' },
]

const TRUST_POINTS = [
  { icon: '✅', title: 'Objective Metrics', desc: 'Trust scores built on real behavior — returns, disputes, and transaction history.' },
  { icon: '🛡', title: 'Dispute Resolution', desc: 'Evidence-based admin resolution protects both providers and borrowers.' },
  { icon: '📊', title: 'Borrow Risk Model', desc: 'Providers see risk levels before approving, keeping the platform safe.' },
]

const FAQS = [
  { q: 'How is Hardware Hub different from buying?', a: 'Why buy for one project? Borrow or rent what you need for a fraction of the cost, return it when done.' },
  { q: 'Can I list my hardware and earn from it?', a: 'Yes! Create a listing, set your rental price or lend for free, and manage requests from your dashboard.' },
  { q: 'What happens if hardware is damaged?', a: 'Open a dispute, submit evidence, and our admin team will review and resolve it fairly. Trust scores are updated accordingly.' },
  { q: 'How does the waiting list work?', a: 'If a listing is out of stock, join the queue. When stock returns, you\'ll be notified in FIFO order.' },
  { q: 'Is payment handled on the platform?', a: 'Currently, payment is coordinated offline between users. Online payments are planned for a future release.' },
]

export default function LandingPage() {
  return (
    <div className="landing">
      {/* Hero */}
      <section className="hero">
        <div className="hero-bg" />
        <div className="container hero-content">
          <div className="hero-badge">🚀 Peer-to-Peer Hardware Sharing</div>
          <h1 className="hero-title">
            Borrow. Rent. Build.<br />
            <span className="gradient-text">Trust First.</span>
          </h1>
          <p className="hero-subtitle">
            Hardware Hub connects makers, students, and engineers — enabling them to share
            electronics and embedded hardware through a trust-driven marketplace.
          </p>
          <div className="hero-actions">
            <Link to="/register" className="btn btn-primary btn-lg">
              Start for Free →
            </Link>
            <Link to="/browse" className="btn btn-secondary btn-lg">
              Browse Hardware
            </Link>
          </div>
          <div className="hero-stats">
            <div className="stat">
              <span className="stat-num">9+</span>
              <span className="stat-label">Categories</span>
            </div>
            <div className="stat-divider" />
            <div className="stat">
              <span className="stat-num">Trust</span>
              <span className="stat-label">Score System</span>
            </div>
            <div className="stat-divider" />
            <div className="stat">
              <span className="stat-num">Free</span>
              <span className="stat-label">to Get Started</span>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div className="section-label">Simple Process</div>
            <h2>How Hardware Hub Works</h2>
            <p>From browsing to borrowing in four straightforward steps.</p>
          </div>
          <div className="steps-grid">
            {HOW_IT_WORKS.map(item => (
              <div key={item.step} className="step-card card">
                <div className="step-number">{item.step}</div>
                <h4>{item.title}</h4>
                <p>{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="section section-dark">
        <div className="container">
          <div className="section-header">
            <div className="section-label">Hardware Categories</div>
            <h2>Find What You Need</h2>
            <p>From microcontrollers to oscilloscopes — everything a maker or engineer needs.</p>
          </div>
          <div className="categories-grid">
            {CATEGORIES.map(cat => (
              <Link to="/browse" key={cat.name} className="cat-card card card-hover">
                <span className="cat-icon">{cat.icon}</span>
                <h5>{cat.name}</h5>
                <p className="text-sm text-muted">{cat.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trust */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div className="section-label">Why Trust Matters</div>
            <h2>Built on Accountability</h2>
            <p>Every interaction shapes your reputation. Our trust engine measures what actually matters.</p>
          </div>
          <div className="trust-grid grid-3">
            {TRUST_POINTS.map(pt => (
              <div key={pt.title} className="trust-card card glow-border">
                <div className="trust-icon">{pt.icon}</div>
                <h4>{pt.title}</h4>
                <p>{pt.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="section cta-section">
        <div className="container">
          <div className="cta-card">
            <div className="cta-glow" />
            <h2>Ready to Get Started?</h2>
            <p>Join the community of makers who share instead of hoard.</p>
            <div className="hero-actions">
              <Link to="/register" className="btn btn-primary btn-lg">Create Free Account</Link>
              <Link to="/login" className="btn btn-secondary btn-lg">Sign In</Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="section">
        <div className="container" style={{ maxWidth: 760 }}>
          <div className="section-header">
            <div className="section-label">FAQ</div>
            <h2>Frequently Asked Questions</h2>
          </div>
          <div className="faq-list">
            {FAQS.map(faq => (
              <div key={faq.q} className="faq-item card">
                <h5>{faq.q}</h5>
                <p>{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
