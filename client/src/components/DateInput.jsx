import { useEffect, useId, useRef, useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import Select from './Select'
import './DateInput.css'

// A themed date picker that replaces the plain browser date box.
// value and onChange use the same 'YYYY-MM-DD' text the old <input type="date"> used,
// so nothing changes for the API.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December']
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

const pad = (n) => String(n).padStart(2, '0')
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const fromKey = (s) => {
  if (!s) return null
  const [y, m, d] = s.slice(0, 10).split('-').map(Number)
  return y && m && d ? new Date(y, m - 1, d) : null
}
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)
const firstOfMonth = (d) => new Date(d.getFullYear(), d.getMonth(), 1)

export default function DateInput({
  label,
  value = '',
  onChange,
  onBlur,
  error,
  helper,
  min, // 'YYYY-MM-DD': days before this cannot be picked
  placeholder = 'Choose a date',
}) {
  const uid = useId()
  const buttonId = `${uid}-button`
  const labelId = `${uid}-label`
  const valueId = `${uid}-value`
  const messageId = `${uid}-message`

  const rootRef = useRef(null)
  const triggerRef = useRef(null)
  const gridRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState(() => firstOfMonth(fromKey(value) || new Date()))
  const [focusKey, setFocusKey] = useState('')

  const todayKey = toKey(new Date())
  const selected = fromKey(value)
  const isDisabled = (key) => Boolean(min && key < min)

  const openCalendar = () => {
    let start = selected || new Date()
    if (min && toKey(start) < min) start = fromKey(min)
    setView(firstOfMonth(start))
    setFocusKey(toKey(start))
    setOpen(true)
  }

  const close = (returnFocus = false) => {
    setOpen(false)
    onBlur?.()
    if (returnFocus) triggerRef.current?.focus()
  }

  const choose = (key) => {
    if (isDisabled(key)) return
    onChange(key)
    close(true)
  }

  // Close when clicking outside
  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false)
        onBlur?.()
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, onBlur])

  // Move keyboard focus to the highlighted day
  useEffect(() => {
    if (open && focusKey) gridRef.current?.querySelector(`[data-key="${focusKey}"]`)?.focus()
  }, [open, focusKey])

  // Build the days of the month on view
  const year = view.getFullYear()
  const month = view.getMonth()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const blanks = view.getDay()
  const days = Array.from({ length: daysInMonth }, (_, i) => toKey(new Date(year, month, i + 1)))

  // The one day that Tab lands on inside the grid
  const enabledDays = days.filter((k) => !isDisabled(k))
  const tabKey = days.includes(focusKey) && !isDisabled(focusKey) ? focusKey : enabledDays[0]

  const prevDisabled = Boolean(min && toKey(new Date(year, month, 0)) < min)
  const changeMonth = (step) => setView(new Date(year, month + step, 1))

  // Month and year dropdowns, so far-away dates are quick to reach
  const firstYear = Math.min(min ? Number(min.slice(0, 4)) : new Date().getFullYear() - 1, year)
  const yearOptions = Array.from({ length: Math.max(year, firstYear) - firstYear + 6 }, (_, i) => {
    const y = firstYear + i
    return { value: y, label: String(y) }
  })
  const monthOptions = MONTHS.map((m, i) => ({ value: i, label: m }))

  const handleDayKey = (e, key) => {
    const moves = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    if (e.key === 'Escape') {
      e.preventDefault()
      close(true)
      return
    }
    if (!(e.key in moves)) return
    e.preventDefault()
    const next = addDays(fromKey(key), moves[e.key])
    const nextKey = toKey(next)
    if (isDisabled(nextKey)) return
    if (next.getMonth() !== month || next.getFullYear() !== year) setView(firstOfMonth(next))
    setFocusKey(nextKey)
  }

  const shown = selected
    ? selected.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
    : placeholder

  return (
    <div className="field di" ref={rootRef}>
      {label ? (
        <label id={labelId} htmlFor={buttonId} className="field-label">
          {label}
        </label>
      ) : null}

      <div className="di-box">
        <button
          ref={triggerRef}
          type="button"
          id={buttonId}
          className={`di-trigger ${error ? 'di-trigger-error' : ''} ${open ? 'di-trigger-open' : ''}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error || helper ? messageId : undefined}
          onClick={() => (open ? close() : openCalendar())}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown' && !open) {
              e.preventDefault()
              openCalendar()
            }
          }}
        >
          <span id={valueId} className={selected ? 'di-value' : 'di-value di-placeholder'}>{shown}</span>
          <CalendarDays className="di-icon" size={20} aria-hidden="true" />
        </button>

        {open ? (
          <div
            className="di-pop"
            role="dialog"
            aria-label="Choose a date"
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault()
                close(true)
              }
            }}
          >
            <div className="di-head">
              <button type="button" className="di-nav" onClick={() => changeMonth(-1)} disabled={prevDisabled} aria-label="Previous month">
                <ChevronLeft size={18} aria-hidden="true" />
              </button>
              <div className="di-title">
                <Select
                  size="sm"
                  className="di-month"
                  value={month}
                  options={monthOptions}
                  onChange={(m) => setView(new Date(year, m, 1))}
                />
                <Select
                  size="sm"
                  className="di-year"
                  value={year}
                  options={yearOptions}
                  onChange={(y) => setView(new Date(y, month, 1))}
                />
              </div>
              <button type="button" className="di-nav" onClick={() => changeMonth(1)} aria-label="Next month">
                <ChevronRight size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="di-grid" ref={gridRef}>
              {WEEKDAYS.map((w) => (
                <span key={w} className="di-weekday" aria-hidden="true">{w}</span>
              ))}
              {Array.from({ length: blanks }, (_, i) => (
                <span key={`b${i}`} aria-hidden="true" />
              ))}
              {days.map((key, i) => {
                const off = isDisabled(key)
                const classes = [
                  'di-day',
                  key === value ? 'di-day-selected' : '',
                  key === todayKey ? 'di-day-today' : '',
                ].join(' ')
                return (
                  <button
                    key={key}
                    type="button"
                    data-key={key}
                    className={classes}
                    disabled={off}
                    tabIndex={key === tabKey ? 0 : -1}
                    aria-pressed={key === value}
                    aria-label={fromKey(key).toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    onClick={() => choose(key)}
                    onKeyDown={(e) => handleDayKey(e, key)}
                  >
                    {i + 1}
                  </button>
                )
              })}
            </div>

            <div className="di-foot">
              <button type="button" className="di-link" onClick={() => choose(todayKey)} disabled={isDisabled(todayKey)}>
                Today
              </button>
              <button type="button" className="di-link" onClick={() => close(true)}>
                Close
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {error || helper ? (
        <p id={messageId} className={error ? 'field-message field-error' : 'field-message'}>
          {error || helper}
        </p>
      ) : null}
    </div>
  )
}