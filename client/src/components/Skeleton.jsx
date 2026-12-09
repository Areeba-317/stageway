import './Skeleton.css'

/*
  Loading placeholders: soft shimmering shapes in the layout of the real content,
  shown instead of the old "Raising the curtain..." text while a page loads.
  They reuse each page's real card classes, so the shapes match what comes next.
  Screen readers hear "Raising the curtain..." once. The shimmer stops for "reduce motion".
*/

// One grey block. w and h take any CSS size: 120, '60%', '2.5em'
export function Sk({ w = '100%', h = 14, r, className = '' }) {
  return <span className={`sk ${className}`} style={{ width: w, height: h, borderRadius: r }} aria-hidden="true" />
}

function Loading({ children, className = '' }) {
  return (
    <div className={className} role="status" aria-live="polite">
      {children}
      <span className="sk-sr">Raising the curtain...</span>
    </div>
  )
}

/* Ticket cards: Browse (actor) and My Vacancies (director) */
export function TicketsSkeleton({ count = 4, director = false }) {
  const grid = director ? 'mv-grid' : 'bv-grid'
  const card = director ? 'mvc' : 'ticket'
  const main = director ? 'mvc-main' : 'ticket-main'
  const stub = director ? 'mvc-stub' : 'ticket-stub'
  return (
    <Loading className={grid}>
      {Array.from({ length: count }, (_, i) => (
        <div className={`${card} tone-${i % 3} sk-card`} key={i} aria-hidden="true">
          <div className={main}>
            <div className="sk-row sk-between">
              <Sk w={110} h={26} r={999} />
              <Sk w={70} h={20} />
            </div>
            <Sk w="70%" h={28} r={8} />
            <Sk w="45%" />
            <Sk w="100%" />
            <Sk w="80%" />
            <div className="sk-row">
              <Sk w={64} h={26} r={999} />
              <Sk w={84} h={26} r={999} />
            </div>
          </div>
          <div className={stub}>
            <Sk w={130} h={18} />
            <Sk w={director ? 150 : 140} h={director ? 40 : 48} r={12} className="sk-btn" />
          </div>
        </div>
      ))}
    </Loading>
  )
}

/* My Portfolio: side card and the form */
export function PortfolioSkeleton() {
  return (
    <Loading className="pf-layout">
      <div className="pf-side sk-card" aria-hidden="true">
        <Sk w={96} h={96} r="50%" />
        <Sk w={130} h={40} r={12} />
        <Sk w="70%" h={30} r={8} />
        <Sk w="35%" />
        <div className="sk-row sk-center">
          <Sk w={56} h={26} r={999} />
          <Sk w={70} h={26} r={999} />
          <Sk w={64} h={26} r={999} />
        </div>
        <Sk w="85%" />
        <Sk w="100%" h={8} r={999} />
        <Sk w="45%" h={12} />
      </div>
      <div className="pf-main" aria-hidden="true">
        <div className="pf-card">
          <SkField h={110} />
          <SkField w="50%" />
          <SkField />
          <SkField />
          <Sk w={170} h={48} r={12} />
        </div>
        <div className="pf-card">
          <Sk w={230} h={28} r={8} />
          <Sk w="100%" h={170} r={20} />
        </div>
      </div>
    </Loading>
  )
}

function SkField({ w = '100%', h = 48 }) {
  return (
    <div className="sk-field">
      <Sk w={110} h={15} />
      <Sk w={w} h={h} r={12} />
    </div>
  )
}

/* Vacancy details (actor), only shown when the page is opened from a link */
export function DetailsSkeleton() {
  return (
    <Loading>
      <Sk w={210} h={40} r={12} />
      <div className="sk-hero" aria-hidden="true">
        <Sk w={120} h={22} className="sk-on-dark" />
        <Sk w="55%" h={40} r={10} className="sk-on-dark" />
        <Sk w="30%" h={16} className="sk-on-dark" />
        <div className="sk-row">
          <Sk w={130} h={30} r={999} className="sk-on-dark" />
          <Sk w={100} h={30} r={999} className="sk-on-dark" />
        </div>
      </div>
      <div className="vd" aria-hidden="true">
        <div className="vd-main sk-stack">
          <Sk w={200} h={28} r={8} />
          <Sk />
          <Sk />
          <Sk w="70%" />
          <Sk w={160} h={28} r={8} className="sk-gap" />
          <div className="vd-facts">
            {Array.from({ length: 6 }, (_, i) => (
              <div className="vd-fact" key={i}>
                <Sk w={38} h={38} r="50%" />
                <div className="sk-stack sk-tight">
                  <Sk w={60} h={12} />
                  <Sk w={90} h={16} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="vd-apply">
          <Sk w="70%" h={26} r={8} />
          <Sk w="100%" h={110} r={14} />
          <Sk w="100%" h={100} r={12} />
          <Sk w="100%" h={48} r={12} />
          <Sk w="100%" h={48} r={12} />
        </div>
      </div>
    </Loading>
  )
}

/* Applicants (director): comp cards */
export function ApplicantsSkeleton({ count = 2 }) {
  return (
    <Loading className="ap-list">
      {Array.from({ length: count }, (_, i) => (
        <div className="apc sk-card" key={i} aria-hidden="true">
          <div className="apc-head">
            <Sk w={64} h={64} r="50%" />
            <div className="sk-stack sk-grow">
              <Sk w="60%" h={26} r={8} />
              <Sk w="40%" />
            </div>
          </div>
          <div className="sk-row">
            <Sk w={130} h={34} r={999} />
            <Sk w={150} h={34} r={999} />
          </div>
          <div className="sk-row">
            <Sk w={60} h={26} r={999} />
            <Sk w={74} h={26} r={999} />
            <Sk w={66} h={26} r={999} />
          </div>
          <Sk w="90%" />
          <Sk w={170} h={18} className="sk-gap" />
          <Sk w="100%" h={150} r={12} />
        </div>
      ))}
    </Loading>
  )
}