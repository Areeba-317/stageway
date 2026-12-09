import { useId } from 'react'
import { ScanFace, Smartphone, Timer } from 'lucide-react'
import './FilmingGuide.css'

/*
  Side card on the Portfolio upload area: a looping cartoon that shows how to film a monologue.
  A friend holds a phone sideways (landscape) and films the actor, who does a funny phone-call bit in the spotlight.
  The friend's phone screen shows the same actor, framed head to waist in a wide shot.
  Pure SVG and CSS, no image files. The animation stops when the user turns on "reduce motion".
*/
export default function FilmingGuide({ minSeconds = 30, maxSeconds = 60 }) {
  // Unique ids so the SVG references never clash with anything else on the page
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const actorId = `fg-actor-${uid}`
  const screenId = `fg-screen-${uid}`
  const lightId = `fg-light-${uid}`

  return (
    <aside className="fg" aria-labelledby={`fg-title-${uid}`}>
      <svg
        className="fg-scene"
        viewBox="0 0 240 250"
        role="img"
        aria-label="A friend holds a phone sideways and films an actor doing a funny phone call. The phone screen shows the actor in landscape, from head to waist."
      >
        <defs>
          <linearGradient id={lightId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="fg-light-top" />
            <stop offset="1" className="fg-light-bottom" />
          </linearGradient>
          <clipPath id={screenId}>
            <rect x="76" y="116" width="68" height="40" rx="3" />
          </clipPath>
        </defs>

        {/* Stage */}
        <rect className="fg-stage" width="240" height="250" />
        <polygon className="fg-spot" points="160,0 186,0 232,222 118,222" fill={`url(#${lightId})`} />
        <rect className="fg-floor" y="222" width="240" height="28" />
        <ellipse className="fg-spot-pool" cx="172" cy="224" rx="52" ry="7" />

        {/* Curtains */}
        <path className="fg-drape" d="M0 0h26c-2 40 -10 80 -6 120c2 30 8 60 4 102H0z" />
        <path className="fg-drape" d="M240 0h-26c2 40 10 80 6 120c-2 30 -8 60 -4 102H240z" />
        <g className="fg-valance">
          <rect width="240" height="8" />
          {Array.from({ length: 13 }, (_, i) => (
            <circle key={i} cx={i * 20} cy="8" r="10" />
          ))}
        </g>

        {/* The actor, in the spotlight */}
        <g id={actorId}>
          <g className="fg-actor">
            {/* legs and shoes */}
            <rect className="fg-pants" x="158" y="178" width="11" height="44" rx="4" />
            <rect className="fg-pants" x="173" y="178" width="11" height="44" rx="4" />
            <ellipse className="fg-shoe" cx="162" cy="222" rx="9" ry="4" />
            <ellipse className="fg-shoe" cx="181" cy="222" rx="9" ry="4" />

            {/* hoodie */}
            <path className="fg-hoodie" d="M147 126c4 -8 14 -12 24 -12s20 4 24 12l4 56h-56z" />
            <path className="fg-hood" d="M157 118c4 6 10 9 14 9s10 -3 14 -9" />

            {/* waving hand: the funny gesture */}
            <g className="fg-wave">
              <path className="fg-sleeve" d="M193 128l14 22l4 -44" />
              <circle className="fg-skin" cx="211" cy="104" r="6" />
            </g>

            {/* head */}
            <g className="fg-head">
              <rect className="fg-skin" x="166" y="106" width="10" height="10" />
              <circle className="fg-skin" cx="171" cy="92" r="17" />
              <path className="fg-hair" d="M154 90c-2 -14 8 -24 18 -24c11 0 20 8 17 22c-3 -6 -8 -9 -14 -9c-7 0 -14 2 -21 11z" />
              <path className="fg-beard" d="M156 96c2 9 8 13 15 13s13 -4 15 -13c-3 4 -8 6 -15 6s-12 -2 -15 -6z" />
              <g className="fg-brows">
                <path className="fg-line" d="M161 85l6 -2" />
                <path className="fg-line" d="M175 83l6 2" />
              </g>
              <circle className="fg-eye" cx="164" cy="90" r="1.8" />
              <circle className="fg-eye" cx="178" cy="90" r="1.8" />
              <ellipse className="fg-mouth" cx="171" cy="101" rx="4" ry="2.6" />
            </g>

            {/* phone-call arm, phone at the ear */}
            <path className="fg-sleeve" d="M150 128l-10 22l14 -50" />
            <circle className="fg-skin" cx="154" cy="98" r="5.5" />
            <rect className="fg-call-phone" x="151" y="86" width="5" height="12" rx="1.5" />
          </g>
        </g>

        {/* The friend filming, seen from behind */}
        <g className="fg-filmer">
          <path className="fg-shirt" d="M18 250c2 -30 18 -46 46 -46s44 16 46 46z" />
          <path className="fg-shirt-sleeve" d="M28 222c4 -24 18 -56 40 -80" />
          <path className="fg-shirt-sleeve" d="M100 222c10 -18 34 -50 50 -80" />
          <circle className="fg-skin" cx="64" cy="186" r="9" />
          <circle className="fg-hair" cx="64" cy="174" r="24" />

          {/* the phone, held sideways (landscape) */}
          <rect className="fg-phone" x="70" y="110" width="80" height="52" rx="8" />
          <rect className="fg-screen" x="76" y="116" width="68" height="40" rx="3" />
          <g clipPath={`url(#${screenId})`}>
            {/* soft spotlight behind the actor on the screen */}
            <ellipse className="fg-screen-light" cx="112" cy="140" rx="22" ry="26" />
            {/* live view of the actor, head to waist */}
            <use href={`#${actorId}`} transform="translate(36.5 86.6) scale(0.42)" />
            {/* frame corners */}
            <path className="fg-corner" d="M80 123v-4h5M140 123v-4h-5M80 147v4h5M140 147v4h-5" />
            <circle className="fg-rec" cx="85" cy="124" r="2.2" />
            <rect className="fg-bar-track" x="80" y="153" width="60" height="1.6" rx="0.8" />
            <rect className="fg-bar" x="80" y="153" width="60" height="1.6" rx="0.8" />
          </g>
          <circle className="fg-skin" cx="70" cy="140" r="6.5" />
          <circle className="fg-skin" cx="150" cy="140" r="6.5" />
        </g>
      </svg>

      <div className="fg-body">
        <span className="fg-tag">How to film it</span>
        <h3 className="fg-title" id={`fg-title-${uid}`}>Film it in landscape</h3>
        <ul className="fg-tips">
          <li>
            <Smartphone size={18} className="fg-icon-sideways" aria-hidden="true" />
            Ask a friend to hold the phone sideways
          </li>
          <li>
            <ScanFace size={18} aria-hidden="true" />
            Keep your head to waist in the frame
          </li>
          <li>
            <Timer size={18} aria-hidden="true" />
            {minSeconds} to {maxSeconds} seconds of your best bit
          </li>
        </ul>
      </div>
    </aside>
  )
}