import { Drama } from 'lucide-react'
import './PageHero.css'

export default function PageHero({ tag, title, subtitle, children }) {
  return (
    <section className="hero">
      {/* Little stage: velvet top border and a curtain tied back on each side */}
      <span className="hero-valance" aria-hidden="true" />
      <span className="hero-drape hero-drape-left" aria-hidden="true" />
      <span className="hero-drape hero-drape-right" aria-hidden="true" />

      <div className="hero-text">
        {tag ? <span className="hero-tag">{tag}</span> : null}
        <h1>{title}</h1>
        <p>{subtitle}</p>
        {children}
      </div>
      <Drama className="hero-mask" size={140} strokeWidth={1.25} aria-hidden="true" />
    </section>
  )
}