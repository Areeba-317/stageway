import { useEffect, useState } from 'react'
import { CalendarDays, Clock, MapPin, Quote, Search, Send, Ticket } from 'lucide-react'
import AppLayout from '../components/AppLayout'
import Button from '../components/Button'
import PageHero from '../components/PageHero'
import { TicketsSkeleton } from '../components/Skeleton'
import { getMyApplications } from '../services/api'
import { cityName, closesIn, daysLeft, formatDate } from '../utils/format'
import './MyVacancies.css'
import './MyApplications.css'

/*
  Actor: every casting call they applied to (Rafay: GET /api/applications/mine, newest first).
  Each application comes with its vacancy (title, status, deadline, location),
  or vacancy = null if the director removed it.
*/
function stateOf(v) {
  if (!v) return { key: 'removed', label: 'No longer listed' }
  if (v.status === 'closed') return { key: 'closed', label: 'Casting closed' }
  if (v.deadline && new Date(v.deadline) < new Date()) return { key: 'closed', label: 'Deadline passed' }
  return { key: 'open', label: closesIn(v.deadline), urgent: v.deadline && daysLeft(v.deadline) <= 3 }
}

export default function MyApplications() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getMyApplications()
      .then(setItems)
      .catch((err) => setError(err.response?.data?.message || 'Could not load your applications.'))
      .finally(() => setLoading(false))
  }, [])

  const openCount = items.filter((a) => stateOf(a.vacancy).key === 'open').length

  return (
    <AppLayout>
      <PageHero tag="Your auditions" title="My applications" subtitle="Every casting call you have sent your portfolio to.">
        {!loading && !error && items.length ? (
          <div className="mv-stats ma-stats">
            <span><b>{items.length}</b> sent</span>
            <span><b>{openCount}</b> still open</span>
          </div>
        ) : null}
      </PageHero>

      {error ? <p className="notice notice-error" role="alert">{error}</p> : null}
      {loading ? <TicketsSkeleton count={2} director /> : null}

      {!loading && !error && items.length === 0 ? (
        <div className="mv-empty">
          <span className="mv-empty-icon"><Ticket size={34} aria-hidden="true" /></span>
          <h2>No applications yet</h2>
          <p>Find a role that fits your timing and send your first audition.</p>
          <Button icon={Search} to="/actor">Browse casting calls</Button>
        </div>
      ) : null}

      <div className="mv-grid">
        {items.map((a, i) => {
          const v = a.vacancy
          const s = stateOf(v)
          const id = v?._id || v?.id
          return (
            <article className={`mvc tone-${i % 3} ${s.key !== 'open' ? 'mvc-closed' : ''}`} key={a._id}>
              <div className="mvc-main">
                <div className="mvc-top">
                  <span className={`mvc-status ${s.key !== 'open' ? 'is-closed' : s.urgent ? 'is-urgent' : ''}`}>
                    <Clock size={14} aria-hidden="true" /> {s.label}
                  </span>
                  <span className="ma-sent">
                    <Send size={14} aria-hidden="true" /> Sent
                  </span>
                </div>
                <h2 className="mvc-title">{v?.title || 'Casting call removed'}</h2>
                <ul className="mvc-meta">
                  <li><CalendarDays size={15} aria-hidden="true" /> Applied {formatDate(a.createdAt)}</li>
                  {v?.location ? <li><MapPin size={15} aria-hidden="true" /> {cityName(v.location)}</li> : null}
                  {v?.deadline ? <li><Clock size={15} aria-hidden="true" /> Deadline {formatDate(v.deadline)}</li> : null}
                </ul>
                {a.note ? (
                  <blockquote className="ma-note">
                    <Quote size={16} aria-hidden="true" />
                    <span>
                      <span className="ma-note-label">Your note</span>
                      {a.note}
                    </span>
                  </blockquote>
                ) : null}
              </div>
              <div className="mvc-stub">
                {s.key === 'open' ? (
                  <Button size="sm" variant="secondary" icon={Ticket} to={`/actor/vacancy/${id}`}>
                    View casting call
                  </Button>
                ) : (
                  <p className="ma-stub-text">
                    {s.key === 'removed'
                      ? 'The director removed this casting call.'
                      : 'Casting has closed. The director still has your portfolio.'}
                  </p>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </AppLayout>
  )
}