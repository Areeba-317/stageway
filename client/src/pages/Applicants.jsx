import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import { getApplicants } from '../services/api'
import './Applicants.css'
import './MyVacancies.css'
import { ArrowLeft } from 'lucide-react'
import Button from '../components/Button'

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
      <h1 style={{ fontSize: 36, marginTop: 20 }}>Applicants</h1>
      <p className="page-sub">{state?.title || 'Casting call'}</p>

      {loading ? <p>Raising the curtain...</p> : null}
      {error ? <p className="notice notice-error" role="alert">{error}</p> : null}
      {!loading && !error && items.length === 0 ? (
        <div className="mv-empty"><p>No applications yet. Good things take a few takes.</p></div>
      ) : null}

      <div className="ap-list">
        {items.map((a) => {
          const p = a.portfolio
          return (
            <article className="ap-card" key={a._id}>
              <h2 style={{ fontSize: 26 }}>{a.actor?.fullName}</h2>
              <p className="ap-meta">
                {a.actor?.email}{a.actor?.phone ? ` • ${a.actor.phone}` : ''}
                {p?.age ? ` • Age ${p.age}` : ''}
              </p>
              {p ? (
                <div className="bv-chips">
                  {(p.languages || []).map((l) => <span className="chip" key={l}>{l}</span>)}
                  {(p.skills || []).map((s) => <span className="chip" key={s}>{s}</span>)}
                </div>
              ) : <p className="ap-meta">No portfolio saved.</p>}
              {p?.bio ? <p style={{ margin: 0 }}>{p.bio}</p> : null}
              {a.note ? <p className="ap-note">Note: {a.note}</p> : null}
              <div className="ap-videos">
                {(p?.videos || []).map((v) => (
                  <video key={v._id} src={v.url} controls preload="metadata" />
                ))}
              </div>
            </article>
          )
        })}
      </div>
    </AppLayout>
  )
}