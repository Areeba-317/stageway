import { Link } from 'react-router-dom'
import { Drama } from 'lucide-react'
import StageCurtains from './StageCurtains'
import Footer from './Footer'
import './Navbar.css'
import './AuthLayout.css'

function CheckIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="#CC9E4A" strokeWidth="2" />
      <path
        d="M7.5 12.5l3 3 6-6.5"
        stroke="#CC9E4A"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// A red carpet leading into the stage, with gold posts and velvet ropes on both sides
function RedCarpet() {
  const posts = [
    [62, 96], [118, 58], [282, 58], [338, 96],
  ]
  return (
    <svg className="auth-carpet" viewBox="0 0 400 150" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="carpetFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--crimson)" stopOpacity="0.55" />
          <stop offset="1" stopColor="var(--crimson)" />
        </linearGradient>
      </defs>
      <polygon points="168,0 232,0 330,150 70,150" fill="url(#carpetFill)" />
      <polyline points="168,0 70,150" fill="none" stroke="var(--gold)" strokeWidth="2" />
      <polyline points="232,0 330,150" fill="none" stroke="var(--gold)" strokeWidth="2" />
      {/* velvet ropes between the posts */}
      <path d="M62 58 Q92 104 118 94" fill="none" stroke="var(--crimson)" strokeWidth="5" strokeLinecap="round" />
      <path d="M282 94 Q308 104 338 58" fill="none" stroke="var(--crimson)" strokeWidth="5" strokeLinecap="round" />
      {posts.map(([x, h]) => (
        <g key={x} fill="var(--gold)">
          <rect x={x - 2.5} y={150 - h} width="5" height={h} rx="2" />
          <circle cx={x} cy={150 - h} r="6" />
          <ellipse cx={x} cy="148" rx="12" ry="3" />
        </g>
      ))}
    </svg>
  )
}

export default function AuthLayout({
  headingLine1,
  headingLine2,
  urdu,
  bullets = [],
  headerLink,
  children,
}) {
  return (
    <div className="auth">
      <StageCurtains contentWidth={1200} />
      {/* Same navy bar as the logged-in pages (bulbs + velvet scallops), with just the logo and one button */}
      <header className="nav auth-nav">
        <Link to="/signup" className="nav-logo auth-nav-logo">
          StageWay
        </Link>
        <div className="auth-nav-right">{headerLink}</div>
        <span className="nav-valance" aria-hidden="true" />
      </header>

      <main className="auth-main">
        <aside className="auth-panel">
          <Drama className="auth-mask" size={220} strokeWidth={1} aria-hidden="true" />
          <div>
            <h2 className="auth-panel-title">
              {headingLine1}
              <br />
              <span>{headingLine2}</span>
            </h2>
            <p className="auth-urdu" lang="ur" dir="rtl">
              {urdu}
            </p>
            <ul className="auth-bullets">
              {bullets.map((text) => (
                <li key={text}>
                  <CheckIcon />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="auth-panel-footer">Timing is everything. So is a good casting call.</p>
          <RedCarpet />
        </aside>

        <section className="auth-card">{children}</section>
      </main>

      <Footer />
    </div>
  )
}