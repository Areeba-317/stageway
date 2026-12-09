import { useEffect, useState } from 'react'
import { Drama } from 'lucide-react'
import Button from './Button'
import './Splash.css'

// Opening screen: red curtains part, the spotlight comes up and the StageWay logo appears.
// Shown once per browser tab (sessionStorage). Add ?intro to the URL to see it again,
// e.g. http://localhost:5173/login?intro
const SEEN_KEY = 'sw_splash_seen'
const SHOW_MS = 3200 // how long the intro plays before it fades away
const FADE_MS = 500

function shouldShow() {
  try {
    if (new URLSearchParams(window.location.search).has('intro')) return true
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false
    return sessionStorage.getItem(SEEN_KEY) !== '1'
  } catch {
    return false
  }
}

export default function Splash() {
  const [visible, setVisible] = useState(shouldShow)
  const [leaving, setLeaving] = useState(false)

  // Remember that the intro was seen, and start the fade-out when the time is up
  useEffect(() => {
    if (!visible) return
    try {
      sessionStorage.setItem(SEEN_KEY, '1')
    } catch {
      // storage blocked: the intro just plays again next time
    }
    const t = setTimeout(() => setLeaving(true), SHOW_MS)
    return () => clearTimeout(t)
  }, [visible])

  // Remove it from the page after the fade-out
  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => setVisible(false), FADE_MS)
    return () => clearTimeout(t)
  }, [leaving])

  // Stop the page scrolling behind it, and let Esc skip it
  useEffect(() => {
    if (!visible) return
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e) => {
      if (e.key === 'Escape') setLeaving(true)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = overflow
      window.removeEventListener('keydown', onKey)
    }
  }, [visible])

  if (!visible) return null

  return (
    <div className={`splash ${leaving ? 'splash-leaving' : ''}`} role="presentation">
      {/* The stage behind the curtains */}
      <div className="splash-stage">
        <div className="splash-beam" />
        <div className="splash-content">
          <Drama className="splash-mask" size={64} strokeWidth={1.25} aria-hidden="true" />
          <h1 className="splash-logo">StageWay</h1>
          <span className="splash-bulbs" aria-hidden="true" />
          <p className="splash-tagline">Cast. Connect. Create.</p>
        </div>
        <div className="splash-floor" />
      </div>

      {/* The curtains */}
      <div className="splash-curtain splash-curtain-left" aria-hidden="true" />
      <div className="splash-curtain splash-curtain-right" aria-hidden="true" />
      <div className="splash-valance" aria-hidden="true" />

      <div className="splash-skip">
        <Button variant="ghost" size="sm" onClick={() => setLeaving(true)}>
          Skip intro
        </Button>
      </div>
    </div>
  )
}