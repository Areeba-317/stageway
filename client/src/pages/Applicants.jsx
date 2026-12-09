import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { ArrowLeft, Film, Mail, Phone, Quote, Users } from 'lucide-react'
import AppLayout from '../components/AppLayout'
import Button from '../components/Button'
import PageHero from '../components/PageHero'
import Avatar from '../components/Avatar'
import { ApplicantsSkeleton } from '../components/Skeleton'
import { getApplicants, fileUrl } from '../services/api'
import { formatDate, formatPhone } from '../utils/format'
import './Applicants.css'
import './MyVacancies.css'

export default function Applicants() {
  const { id } = useParams()
  const { state } = useLocation()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getApplicants(id)
      .then(setItems)
      .catch((err) => setError(err.response?.data?.message || 'Could not load applicants.'))
      .finally(() => setLoading(false))
  }, [id])

  return (
    <AppLayout>
      <Button variant="secondary" size="sm" icon={ArrowLeft} to="/director">Back to my vacancies</Button>

      <div className="ap-hero">
        <PageHero tag="Callback list" title="Applicants" subtitle={state?.title || 'Casting call'}>
          {!loading && !error ? (
            <div className="ap-stats">
              <span><b>{items.length}</b> applicant{items.length === 1 ? '' : 's'}</span>
            </div>
          ) : null}
        </PageHero>
      </div>

      {loading ? <ApplicantsSkeleton count={2} /> : null}
      {error ? <p className="notice notice-error" role="alert">{error}</p> : null}

      {!loading && !error && items.length === 0 ? (
        <div className="mv-empty">
          <span className="mv-empty-icon"><Users size={34} aria-hidden="true" /></span>
          <h2>No applications yet</h2>
          <p>Good things take a few takes. Applicants will show up here as soon as they apply.</p>
        </div>
      ) : null}

      <div className="ap-list">
        {items.map((a) => {
          const p = a.portfolio
          const name = a.actor?.fullName || 'Actor'
          const videos = p?.videos || []
          return (
            <article className="apc" key={a._id}>
              <header className="apc-head">
                <Avatar className="apc-avatar" name={name} src={p?.photoUrl} />
                <div className="apc-who">
                  <h2 className="apc-name">{name}</h2>
                  <p className="apc-sub">
                    {p?.age ? `Age ${p.age}` : 'Age not given'}
                    {a.createdAt ? ` · Applied ${formatDate(a.createdAt)}` : ''}
                  </p>
                </div>
              </header>

              <div className="apc-contact">
                {a.actor?.email ? (
                  <a href={`mailto:${a.actor.email}`}><Mail size={15} aria-hidden="true" /> {a.actor.email}</a>
                ) : null}
                {a.actor?.phone ? (
                  <a href={`tel:${formatPhone(a.actor.phone).replace(/\s/g, '')}`}><Phone size={15} aria-hidden="true" /> {formatPhone(a.actor.phone)}</a>
                ) : null}
              </div>

              {p ? (
                <div className="bv-chips">
                  {(p.languages || []).map((l) => <span className="chip" key={`l-${l}`}>{l}</span>)}
                  {(p.skills || []).map((s) => <span className="chip chip-skill" key={`s-${s}`}>{s}</span>)}
                </div>
              ) : (
                <p className="apc-muted">No portfolio saved.</p>
              )}

              {p?.bio ? <p className="apc-bio">{p.bio}</p> : null}

              {a.note ? (
                <blockquote className="apc-note">
                  <Quote size={18} aria-hidden="true" />
                  <span>{a.note}</span>
                </blockquote>
              ) : null}

              <div className="apc-videos-head">
                <Film size={16} aria-hidden="true" /> {videos.length} monologue video{videos.length === 1 ? '' : 's'}
              </div>
              {videos.length ? (
                <div className="apc-videos">
                  {videos.map((v) => (
                    <div className="apc-video" key={v._id}>
                      <video src={fileUrl(v.url)} controls preload="metadata" />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="apc-muted">This actor has not uploaded a video yet.</p>
              )}
            </article>
          )
        })}
      </div>
    </AppLayout>
  )
}