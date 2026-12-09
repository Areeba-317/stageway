import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import {
  ArrowLeft, Banknote, CalendarDays, CircleCheck, Clock, Film, Languages, MapPin, Pencil, Send,
  Star, Ticket, TriangleAlert, UserRound, Users,
} from 'lucide-react'
import AppLayout from '../components/AppLayout'
import Button from '../components/Button'
import PageHero from '../components/PageHero'
import { DetailsSkeleton } from '../components/Skeleton'
import { useAuth } from '../context/AuthContext'
import { getVacancies, applyToVacancy, getPortfolio } from '../services/api'
import { ageRange, cityName, closesIn, daysLeft, formatDate, formatPay, genderLabel } from '../utils/format'
import './Portfolio.css'
import './BrowseVacancies.css'
import './VacancyDetails.css'

export default function VacancyDetails() {
  const { id } = useParams()
  const { state } = useLocation()
  const { user } = useAuth()
  const [v, setV] = useState(state?.vacancy || null)
  const [loading, setLoading] = useState(!state?.vacancy)
  const [note, setNote] = useState('')
  const [applying, setApplying] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')
  const [portfolio, setPortfolio] = useState(null)

  useEffect(() => {
    if (v) return
    getVacancies()
      .then((r) => setV(r.items.find((x) => (x._id || x.id) === id) || null))
      .catch(() => setError('Could not load this casting call.'))
      .finally(() => setLoading(false))
  }, [])

  // Show the actor what the director will receive (only a summary, nothing is changed)
  useEffect(() => {
    getPortfolio().then(setPortfolio).catch(() => setPortfolio(null))
  }, [])

  const apply = async () => {
    setError('')
    setApplying(true)
    try {
      await applyToVacancy({ vacancyId: id, note: note.trim() })
      setDone(true)
    } catch (err) {
      if (err.response?.status === 409) {
        setDone(true)
        return
      }
      setError(err.response?.data?.message || 'Something went wrong. Please try again.')
    } finally {
      setApplying(false)
    }
  }

  if (loading) return <AppLayout><DetailsSkeleton /></AppLayout>
  if (!v) return <AppLayout><p>{error || 'This casting call was not found.'}</p></AppLayout>

  const expired = v.status === 'closed' || (v.deadline && new Date(v.deadline) < new Date())
  const applied = done || v.applied === true
  const urgent = !expired && v.deadline && daysLeft(v.deadline) <= 3
  const age = ageRange(v.ageMin, v.ageMax)
  const videoCount = portfolio?.videos?.length || 0

  const facts = [
    { icon: UserRound, label: 'Gender', value: genderLabel(v.gender) },
    { icon: Users, label: 'Age', value: age ? age.replace('Age ', '') : 'Any age' },
    { icon: MapPin, label: 'Location', value: v.location ? cityName(v.location) : 'Not specified' },
    { icon: Banknote, label: 'Pay', value: formatPay(v.compensation) || 'Not stated' },
    { icon: CalendarDays, label: 'Deadline', value: v.deadline ? formatDate(v.deadline) : 'No deadline' },
    { icon: Star, label: 'Role type', value: v.roleType || 'Not stated' },
  ]

  return (
    <AppLayout>
      <Button variant="secondary" size="sm" icon={ArrowLeft} to="/actor">Back to casting calls</Button>

      <div className="vd-hero">
        <PageHero
          tag={v.roleType || 'Casting call'}
          title={v.title}
          subtitle={v.director?.fullName ? `Posted by ${v.director.fullName}` : 'Open casting call'}
        >
          <div className="vd-hero-chips">
            <span className={`vd-countdown ${urgent ? 'is-urgent' : ''} ${expired ? 'is-closed' : ''}`}>
              <Clock size={14} aria-hidden="true" /> {v.status === 'closed' ? 'Closed' : closesIn(v.deadline)}
            </span>
            {v.location ? <span className="vd-hero-chip"><MapPin size={14} aria-hidden="true" /> {cityName(v.location)}</span> : null}
          </div>
        </PageHero>
      </div>

      <div className="vd">
        <article className="vd-main">
          <h2 className="vd-heading">About the role</h2>
          <p className="vd-desc">{v.description}</p>

          <h2 className="vd-heading">The details</h2>
          <dl className="vd-facts">
            {facts.map(({ icon: Icon, label, value }) => (
              <div className="vd-fact" key={label}>
                <span className="vd-fact-icon"><Icon size={18} aria-hidden="true" /></span>
                <div>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              </div>
            ))}
          </dl>
        </article>

        <aside className="vd-apply">
          <div className="vd-apply-head">
            <Ticket size={22} aria-hidden="true" />
            <h2>Your audition ticket</h2>
          </div>

          {applied ? (
            <div className="vd-done">
              <CircleCheck size={40} aria-hidden="true" />
              <p className="vd-done-title">{done ? 'Application sent. Break a leg!' : "You've already applied for this role."}</p>
              <p className="vd-meta">The director will see your portfolio and monologue videos.</p>
              <Button variant="secondary" fullWidth to="/actor">Find more roles</Button>
            </div>
          ) : expired ? (
            <p className="notice">This casting call is closed.</p>
          ) : (
            <>
              <div className="vd-sending">
                <p className="vd-sending-title">The director will receive</p>
                <ul>
                  <li><UserRound size={16} aria-hidden="true" /> {user?.fullName}{portfolio?.age ? `, age ${portfolio.age}` : ''}</li>
                  <li>
                    <Languages size={16} aria-hidden="true" />
                    {portfolio?.languages?.length ? portfolio.languages.join(', ') : 'No languages added yet'}
                  </li>
                  <li className={videoCount ? '' : 'vd-warn'}>
                    {videoCount ? <Film size={16} aria-hidden="true" /> : <TriangleAlert size={16} aria-hidden="true" />}
                    {videoCount ? `${videoCount} monologue video${videoCount === 1 ? '' : 's'}` : 'No monologue video yet'}
                  </li>
                </ul>
                {portfolio && !videoCount ? (
                  <p className="vd-tip">Directors love to see you perform. Add a 30 to 60 second video to stand out.</p>
                ) : null}
              </div>

              <div className="field">
                <label className="field-label" htmlFor="vd-note">Note to the director (optional)</label>
                <textarea
                  id="vd-note"
                  className="pf-textarea"
                  rows={4}
                  placeholder="Why are you right for this role?"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
              </div>
              {error ? <p className="notice notice-error" role="alert">{error}</p> : null}
              <Button fullWidth icon={Send} loading={applying} onClick={apply}>Submit application</Button>
              <Button variant="secondary" fullWidth icon={Pencil} to="/actor/portfolio">Edit my portfolio</Button>
            </>
          )}
        </aside>
      </div>
    </AppLayout>
  )
}