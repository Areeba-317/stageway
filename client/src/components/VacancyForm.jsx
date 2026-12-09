import { useState } from 'react'
import { Banknote, Clock, Eye, MapPin } from 'lucide-react'
import Input from './Input'
import Button from './Button'
import Select from './Select'
import DateInput from './DateInput'
import { PK_CITIES } from '../data/cities'
import { ageRange, cityName, closesIn, formatPay, genderLabel } from '../utils/format'
import '../pages/BrowseVacancies.css'
import './VacancyForm.css'

const GENDER_OPTIONS = [
  { value: 'any', label: 'Any' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
]

const pad = (n) => String(n).padStart(2, '0')
const todayKey = () => {
  const d = new Date()
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// Numbered heading for each part of the form
function Step({ n, title, hint }) {
  return (
    <div className="vf-step">
      <span className="vf-num">{n}</span>
      <div>
        <h2 className="vf-step-title">{title}</h2>
        <p className="vf-step-hint">{hint}</p>
      </div>
    </div>
  )
}

const blank = {
  title: '', description: '', roleType: '', gender: 'any',
  ageMin: '', ageMax: '', location: '', compensation: '', deadline: '',
}

function fromVacancy(v) {
  if (!v) return blank
  return {
    title: v.title || '',
    description: v.description || '',
    roleType: v.roleType || '',
    gender: v.gender || 'any',
    ageMin: v.ageMin ?? '',
    ageMax: v.ageMax ?? '',
    // old vacancies may have the city typed differently ("lahore "): match it to the list
    location: cityName(v.location),
    compensation: v.compensation || '',
    deadline: v.deadline ? v.deadline.slice(0, 10) : '',
  }
}

function validate(f) {
  const e = {}
  if (!f.title.trim()) e.title = 'Enter a title for the role'
  if (f.description.trim().length < 20) e.description = 'Describe the role in at least 20 characters'

  const min = f.ageMin === '' ? null : Number(f.ageMin)
  const max = f.ageMax === '' ? null : Number(f.ageMax)
  if (min !== null && (Number.isNaN(min) || min < 0 || min > 120)) e.ageMin = 'Enter an age from 0 to 120'
  if (max !== null && (Number.isNaN(max) || max < 0 || max > 120)) e.ageMax = 'Enter an age from 0 to 120'
  if (min !== null && max !== null && !e.ageMin && !e.ageMax && min > max)
    e.ageMax = 'Max age must be at least the min age'

  if (!f.deadline) e.deadline = 'Choose an application deadline'
  else {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    if (new Date(f.deadline) < today) e.deadline = 'The deadline cannot be in the past'
  }
  return e
}

export default function VacancyForm({ initial, submitLabel, onSubmit }) {
  const [form, setForm] = useState(() => fromVacancy(initial))
  const [touched, setTouched] = useState({})
  const [loading, setLoading] = useState(false)
  const [serverError, setServerError] = useState('')

  const errors = validate(form)
  const show = (f) => (touched[f] ? errors[f] : '')
  const blur = (f) => () => setTouched((t) => ({ ...t, [f]: true }))
  const update = (f) => (e) => setForm((p) => ({ ...p, [f]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setServerError('')
    setTouched(Object.fromEntries(Object.keys(blank).map((k) => [k, true])))
    if (Object.keys(errors).length) return

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      gender: form.gender,
      deadline: form.deadline,
    }
    if (form.roleType.trim()) payload.roleType = form.roleType.trim()
    if (form.location.trim()) payload.location = form.location.trim()
    if (form.compensation.trim()) payload.compensation = form.compensation.trim()
    if (form.ageMin !== '') payload.ageMin = Number(form.ageMin)
    if (form.ageMax !== '') payload.ageMax = Number(form.ageMax)

    setLoading(true)
    try {
      await onSubmit(payload)
    } catch (err) {
      setServerError(err.response?.data?.message || 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  const age = ageRange(form.ageMin === '' ? null : form.ageMin, form.ageMax === '' ? null : form.ageMax)

  return (
    <div className="vf-layout">
      <form className="vform" onSubmit={handleSubmit} noValidate>
        <section className="vf-section">
          <Step n="1" title="The role" hint="What actors read first." />
          <Input
            label="Role title"
            placeholder="e.g. Lead comic role in a family sitcom"
            value={form.title}
            onChange={update('title')}
            onBlur={blur('title')}
            error={show('title')}
          />

          <div className="field">
            <label className="field-label" htmlFor="vf-desc">Description</label>
            <textarea
              id="vf-desc"
              className={`textarea ${show('description') ? 'textarea-error' : ''}`}
              rows={6}
              placeholder="Describe the role, the project, and what you are looking for"
              value={form.description}
              onChange={update('description')}
              onBlur={blur('description')}
            />
            {show('description') ? (
              <p className="field-message field-error">{show('description')}</p>
            ) : (
              <p className="field-message">{form.description.trim().length} characters (at least 20)</p>
            )}
          </div>

          <div className="vform-row">
            <Input
              label="Role type (optional)"
              placeholder="e.g. Lead, Supporting"
              value={form.roleType}
              onChange={update('roleType')}
            />
            <Select
              label="Gender"
              value={form.gender}
              options={GENDER_OPTIONS}
              onChange={(gender) => setForm((p) => ({ ...p, gender }))}
            />
          </div>
        </section>

        <section className="vf-section">
          <Step n="2" title="Who you are looking for" hint="Leave these empty if anyone can apply." />
          <div className="vform-row">
            <Input
              label="Minimum age (optional)"
              type="number"
              value={form.ageMin}
              onChange={update('ageMin')}
              onBlur={blur('ageMin')}
              error={show('ageMin')}
            />
            <Input
              label="Maximum age (optional)"
              type="number"
              value={form.ageMax}
              onChange={update('ageMax')}
              onBlur={blur('ageMax')}
              error={show('ageMax')}
            />
          </div>
          <Select
            label="Location (optional)"
            value={form.location}
            placeholder="Choose a city"
            searchable
            searchPlaceholder={`Search ${PK_CITIES.length} cities`}
            options={[
              { value: '', label: 'Not specified' },
              ...(form.location && !PK_CITIES.includes(form.location) ? [{ value: form.location, label: form.location }] : []),
              ...PK_CITIES.map((c) => ({ value: c, label: c })),
            ]}
            onChange={(location) => setForm((p) => ({ ...p, location }))}
          />
        </section>

        <section className="vf-section">
          <Step n="3" title="Pay and deadline" hint="When applications close." />
          <div className="vform-row">
            <Input
              label="Compensation (optional)"
              placeholder="e.g. PKR 20,000 per day"
              value={form.compensation}
              onChange={update('compensation')}
            />
            <DateInput
              label="Application deadline"
              value={form.deadline}
              min={todayKey()}
              onChange={(deadline) => setForm((p) => ({ ...p, deadline }))}
              onBlur={blur('deadline')}
              error={show('deadline')}
            />
          </div>
        </section>

        {serverError ? <p className="notice notice-error" role="alert">{serverError}</p> : null}

        <div className="vf-submit">
          <Button type="submit" loading={loading}>{submitLabel}</Button>
          <Button variant="secondary" to="/director">Cancel</Button>
        </div>
      </form>

      {/* Live preview: the same ticket card actors see on Browse */}
      <aside className="vf-preview" aria-label="Preview of how actors will see this casting call">
        <p className="vf-preview-label"><Eye size={16} aria-hidden="true" /> How actors will see it</p>
        <div className="ticket vf-ticket">
          <div className="ticket-main">
            <div className="ticket-top">
              <span className="ticket-badge"><Clock size={14} aria-hidden="true" /> {form.deadline ? closesIn(form.deadline) : 'Pick a deadline'}</span>
              {form.roleType.trim() ? <span className="ticket-role">{form.roleType.trim()}</span> : null}
            </div>
            <h3 className="bv-title">{form.title.trim() || 'Your role title'}</h3>
            {form.location ? (
              <p className="bv-meta"><span className="bv-loc"><MapPin size={13} aria-hidden="true" /> {cityName(form.location)}</span></p>
            ) : null}
            <p className="bv-desc vf-preview-desc">{form.description.trim() || 'Your description will appear here.'}</p>
            <div className="bv-chips">
              <span className="chip">{genderLabel(form.gender)}</span>
              {age ? <span className="chip">{age}</span> : null}
            </div>
          </div>
          <div className="ticket-stub">
            <span className="ticket-pay"><Banknote size={16} aria-hidden="true" /> {formatPay(form.compensation) || 'Pay not stated'}</span>
            <span className="btn btn-primary btn-sm vf-fake-btn" aria-hidden="true">View and apply</span>
          </div>
        </div>
      </aside>
    </div>
  )
}