import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CalendarDays, CircleX, Clapperboard, Clock, MapPin, Pencil, Plus, UserRound, Users } from 'lucide-react'
import AppLayout from '../components/AppLayout'
import Button from '../components/Button'
import PageHero from '../components/PageHero'
import { TicketsSkeleton } from '../components/Skeleton'
import { useToast } from '../components/Toast'
import { useConfirm } from '../components/ConfirmDialog'
import { getMyVacancies, closeVacancy } from '../services/api'
import { ageRange, cityName, closesIn, daysLeft, formatDate, genderLabel } from '../utils/format'
import './MyVacancies.css'

const TABS = [
  ['open', 'Open'],
  ['closed', 'Closed'],
  ['all', 'All'],
]

export default function MyVacancies() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('open')
  const toast = useToast()
  const confirm = useConfirm()
  const savedShown = useRef(false)

  const load = async () => {
    setError('')
    try {
      setItems(await getMyVacancies())
    } catch (err) {
      setError(err.response?.data?.message || 'Could not load your vacancies.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  // "Vacancy posted." / "Vacancy updated." from the Post Vacancy page: show it once as a toast,
  // then clear it so it doesn't come back on refresh
  useEffect(() => {
    if (!state?.saved || savedShown.current) return
    savedShown.current = true
    toast.success(state.saved)
    navigate('/director', { replace: true })
  }, [])

  const handleClose = async (v) => {
    const ok = await confirm({
      title: 'Close this casting call?',
      message: `"${v.title}" will come off the stage. Actors will no longer see it or apply.`,
      confirmLabel: 'Yes, close it',
      cancelLabel: 'Keep it open',
      tone: 'danger',
    })
    if (!ok) return
    try {
      await closeVacancy(v._id || v.id)
      toast.success("Casting call closed. That's a wrap!")
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not close the vacancy.')
    }
  }

  const isClosed = (v) => v.status === 'closed'
  const openCount = items.filter((v) => !isClosed(v)).length
  const closedCount = items.length - openCount
  const counts = { open: openCount, closed: closedCount, all: items.length }
  const shown = items.filter((v) => (tab === 'all' ? true : tab === 'open' ? !isClosed(v) : isClosed(v)))

  return (
    <AppLayout>
      <PageHero tag="Welcome to your stage" title="My vacancies" subtitle="Post casting calls, review applicants, and find your next star.">
        <div className="mv-hero-row">
          <Button icon={Plus} onClick={() => navigate('/director/post')}>Post a vacancy</Button>
          {items.length ? (
            <div className="mv-stats">
              <span><b>{openCount}</b> open</span>
              <span><b>{closedCount}</b> closed</span>
            </div>
          ) : null}
        </div>
      </PageHero>

      {error ? <p className="notice notice-error" role="alert">{error}</p> : null}
      {loading ? <TicketsSkeleton count={4} director /> : null}

      {!loading && !error && items.length === 0 ? (
        <div className="mv-empty">
          <span className="mv-empty-icon"><Clapperboard size={34} aria-hidden="true" /></span>
          <h2>The stage is empty</h2>
          <p>Post your first casting call and actors across Pakistan can start applying.</p>
          <Button icon={Plus} onClick={() => navigate('/director/post')}>Post your first casting call</Button>
        </div>
      ) : null}

      {items.length ? (
        <div className="mv-tabs" role="group" aria-label="Show vacancies">
          {TABS.map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`mv-tab ${tab === key ? 'mv-tab-on' : ''}`}
              aria-pressed={tab === key}
              onClick={() => setTab(key)}
            >
              {label} <span className="mv-tab-count">{counts[key]}</span>
            </button>
          ))}
        </div>
      ) : null}

      {items.length && shown.length === 0 ? (
        <p className="mv-none">{tab === 'open' ? 'No open casting calls right now.' : 'No closed casting calls yet.'}</p>
      ) : null}

      <div className="mv-grid">
        {shown.map((v, i) => {
          const closed = isClosed(v)
          const id = v._id || v.id
          const urgent = !closed && v.deadline && daysLeft(v.deadline) <= 3
          const age = ageRange(v.ageMin, v.ageMax)
          return (
            <article className={`mvc tone-${i % 3} ${closed ? 'mvc-closed' : ''}`} key={id}>
              <div className="mvc-main">
                <div className="mvc-top">
                  <span className={`mvc-status ${closed ? 'is-closed' : urgent ? 'is-urgent' : ''}`}>
                    <Clock size={14} aria-hidden="true" /> {closed ? 'Closed' : closesIn(v.deadline)}
                  </span>
                  {v.roleType ? <span className="mvc-role">{v.roleType}</span> : null}
                </div>
                <h2 className="mvc-title">{v.title}</h2>
                <p className="mvc-desc">{v.description}</p>
                <ul className="mvc-meta">
                  <li><CalendarDays size={15} aria-hidden="true" /> {v.deadline ? formatDate(v.deadline) : 'No deadline'}</li>
                  {v.location ? <li><MapPin size={15} aria-hidden="true" /> {cityName(v.location)}</li> : null}
                  <li><UserRound size={15} aria-hidden="true" /> {genderLabel(v.gender)}{age ? ` · ${age}` : ''}</li>
                </ul>
              </div>
              <div className="mvc-stub">
                <Button
                  size="sm"
                  icon={Users}
                  onClick={() => navigate(`/director/vacancy/${id}/applicants`, { state: { title: v.title } })}
                >
                  View applicants
                </Button>
                {!closed ? (
                  <div className="mvc-actions">
                    <Button variant="secondary" size="sm" icon={Pencil} onClick={() => navigate('/director/post', { state: { vacancy: v } })}>
                      Edit
                    </Button>
                    <Button variant="secondary" size="sm" icon={CircleX} onClick={() => handleClose(v)}>
                      Close
                    </Button>
                  </div>
                ) : null}
              </div>
            </article>
          )
        })}
      </div>
    </AppLayout>
  )
}