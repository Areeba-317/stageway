import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Banknote, CircleCheck, Clock, MapPin, Search, X } from 'lucide-react'
import AppLayout from '../components/AppLayout'
import PageHero from '../components/PageHero'
import { TicketsSkeleton } from '../components/Skeleton'
import Button from '../components/Button'
import Select from '../components/Select'
import { PK_CITIES } from '../data/cities'
import { cityName, formatPay, genderLabel, sameCity } from '../utils/format'
import { getVacancies } from '../services/api'
import './BrowseVacancies.css'

const PAGE_SIZE = 6
const PILLS = [['any', 'Anyone'], ['male', 'Male roles'], ['female', 'Female roles']]

const daysLeft = (d) => (d ? Math.ceil((new Date(d) - new Date()) / 86400000) : 99)

function closesIn(deadline) {
  if (!deadline) return 'Open deadline'
  const days = daysLeft(deadline)
  if (days <= 0) return 'Closes today'
  return days === 1 ? 'Closes tomorrow' : `Closes in ${days} days`
}

function ageText(v) {
  if (v.ageMin == null && v.ageMax == null) return null
  return `Age ${v.ageMin ?? '?'}–${v.ageMax ?? '?'}`
}

export default function BrowseVacancies() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [gender, setGender] = useState('any')
  const [age, setAge] = useState('')
  const [location, setLocation] = useState('')
  const [page, setPage] = useState(1)

  useEffect(() => {
    getVacancies()
      .then((r) => setItems(r.items))
      .catch((err) => setError(err.response?.data?.message || 'Could not load casting calls.'))
      .finally(() => setLoading(false))
  }, [])

  // City dropdown: every city in the list, plus any other city a director typed.
  // Cities that have open roles come first, with a count.
  const cityOptions = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const open = items.filter((v) => v.status !== 'closed' && !(v.deadline && new Date(v.deadline) < today))
    const extra = open.map((v) => (v.location || '').trim()).filter((l) => l && !PK_CITIES.some((c) => sameCity(c, l)))
    const names = [...new Set([...PK_CITIES, ...extra])].sort((a, b) => a.localeCompare(b))
    const count = (city) => open.filter((v) => sameCity(v.location, city)).length
    const withRoles = names.filter((c) => count(c) > 0)
    const without = names.filter((c) => count(c) === 0)
    return [
      { value: '', label: 'All cities' },
      ...withRoles.map((c) => ({ value: c, label: c, hint: `${count(c)} role${count(c) === 1 ? '' : 's'}` })),
      ...without.map((c) => ({ value: c, label: c })),
    ]
  }, [items])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return items.filter((v) => {
      if (v.status === 'closed') return false
      if (v.deadline && new Date(v.deadline) < today) return false
      if (q && !`${v.title} ${v.description} ${v.roleType || ''}`.toLowerCase().includes(q)) return false
      if (gender !== 'any' && v.gender !== 'any' && v.gender !== gender) return false
      if (age !== '') {
        const n = Number(age)
        if (v.ageMin != null && n < v.ageMin) return false
        if (v.ageMax != null && n > v.ageMax) return false
      }
      if (location && !sameCity(v.location, location)) return false
      return true
    })
  }, [items, search, gender, age, location])

  const soon = filtered.filter((v) => daysLeft(v.deadline) <= 7).length
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const change = (setter) => (e) => { setter(e.target.value); setPage(1) }
  const pick = (g) => { setGender(g); setPage(1) }
  const clear = () => { setSearch(''); setGender('any'); setAge(''); setLocation(''); setPage(1) }

  return (
    <AppLayout>
      <PageHero tag="Break a leg!" title="Casting calls" subtitle="Find the role that was written for your timing.">
        {!loading ? (
          <div className="bv-stats">
            <span><b>{filtered.length}</b> open roles</span>
            <span><b>{soon}</b> closing this week</span>
          </div>
        ) : null}
      </PageHero>

      <div className="bv-toolbar">
  <div className="bv-searchbox">
    <Search size={20} />
    <input placeholder="Search by role or keyword" value={search} onChange={change(setSearch)} aria-label="Search" />
  </div>

  <div className="bv-filters">
          <div className="bv-group">
            <span className="bv-label">Roles for</span>
            <div className="bv-pills" role="group" aria-label="Gender">
              {PILLS.map(([val, label]) => (
                <button key={val} type="button" className={`bv-pill ${gender === val ? 'bv-pill-on' : ''}`} onClick={() => pick(val)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <label className="bv-group">
            <span className="bv-label">Your age</span>
            <input className="bv-input" type="number" min="0" placeholder="e.g. 28" value={age} onChange={change(setAge)} />
          </label>

          <Select
            className="bv-group bv-select"
            label="City"
            labelClassName="bv-label"
            value={location}
            searchable
            searchPlaceholder={`Search ${cityOptions.length - 1} cities`}
            options={cityOptions}
            onChange={(city) => { setLocation(city); setPage(1) }}
          />

          <button type="button" className="bv-clear" onClick={clear}><X size={14} /> Clear filters</button>
        </div>
      </div>

      {error ? <p className="notice notice-error" role="alert">{error}</p> : null}
      {loading ? <TicketsSkeleton count={4} /> : null}

      {!loading && !error && filtered.length === 0 ? (
        <div className="bv-empty">
          <p>Nothing on stage for that search. Try fewer filters.</p>
          <Button variant="secondary" onClick={clear}>Clear filters</Button>
        </div>
      ) : null}

      <div className="bv-grid">
        {visible.map((v, i) => (
          <article
            className={`ticket tone-${i % 3} ${v.applied ? 'ticket-is-applied' : ''}`}
            style={{ animationDelay: `${i * 70}ms` }}
            key={v._id || v.id}
          >
            <div className="ticket-main">
              <div className="ticket-top">
                {v.applied ? (
                  // Rafay's list marks the roles this actor already applied to
                  <span className="ticket-badge ticket-applied">
                    <CircleCheck size={14} aria-hidden="true" /> Applied
                  </span>
                ) : (
                  <span className={`ticket-badge ${daysLeft(v.deadline) <= 3 ? 'urgent' : ''}`}>
                    <Clock size={14} /> {closesIn(v.deadline)}
                  </span>
                )}
                {v.roleType ? <span className="ticket-role">{v.roleType}</span> : null}
              </div>
              <h2 className="bv-title">{v.title}</h2>
              <p className="bv-meta">
                {v.director?.fullName ? `${v.director.fullName}  ` : ''}
                {v.location ? <span className="bv-loc"><MapPin size={13} /> {cityName(v.location)}</span> : null}
              </p>
              <p className="bv-desc">{v.description}</p>
              <div className="bv-chips">
                <span className="chip">{genderLabel(v.gender)}</span>
                {ageText(v) ? <span className="chip">{ageText(v)}</span> : null}
              </div>
            </div>
            <div className="ticket-stub">
              <span className="ticket-pay"><Banknote size={16} /> {formatPay(v.compensation) || 'Pay not stated'}</span>
              <Button
                variant={v.applied ? 'secondary' : 'primary'}
                onClick={() => navigate(`/actor/vacancy/${v._id || v.id}`, { state: { vacancy: v } })}
              >
                {v.applied ? 'View details' : 'View and apply'}
              </Button>
            </div>
          </article>
        ))}
      </div>

      {pages > 1 ? (
        <nav className="bv-pages" aria-label="Pagination">
          <button className="pg" disabled={current === 1} onClick={() => setPage(current - 1)}>Previous</button>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button key={n} className={`pg ${n === current ? 'pg-on' : ''}`} onClick={() => setPage(n)} aria-current={n === current ? 'page' : undefined}>{n}</button>
          ))}
          <button className="pg" disabled={current === pages} onClick={() => setPage(current + 1)}>Next</button>
        </nav>
      ) : null}
    </AppLayout>
  )
}