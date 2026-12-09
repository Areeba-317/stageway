import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Plus, Search, X } from 'lucide-react'
import './Select.css'
import './MultiSelect.css'

// A themed dropdown where you can pick SEVERAL items (e.g. languages).
// Chosen items show as chips in the box, each with an x to remove it.
// values: ['Urdu', 'Punjabi']   options: ['Urdu', 'English', ...]
// onChange gets the new list: onChange(['Urdu', 'Punjabi', 'English'])
// allowCustom: lets the actor add something that is not in the list
export default function MultiSelect({
  label,
  values = [],
  onChange,
  onBlur,
  options = [],
  placeholder = 'Choose...',
  searchPlaceholder = 'Search...',
  max = 10,
  allowCustom = false,
  error,
  helper,
}) {
  const uid = useId()
  const buttonId = `${uid}-button`
  const labelId = `${uid}-label`
  const listId = `${uid}-list`
  const messageId = `${uid}-message`

  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const searchRef = useRef(null)
  const listRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)

  const has = (item) => values.some((v) => v.toLowerCase() === item.toLowerCase())
  const full = values.length >= max

  // Options that match the search (anywhere in the name), names starting with it first
  const q = query.trim().toLowerCase()
  const all = [...options, ...values.filter((v) => !options.some((o) => o.toLowerCase() === v.toLowerCase()))]
  const shown = !q
    ? all
    : [
        ...all.filter((o) => o.toLowerCase().startsWith(q)),
        ...all.filter((o) => !o.toLowerCase().startsWith(q) && o.toLowerCase().includes(q)),
      ]
  // Offer "Add ..." only when nothing in the list starts with what was typed
  const canAddCustom = allowCustom && q && query.trim().length <= 40 && !all.some((o) => o.toLowerCase().startsWith(q))
  const rows = canAddCustom ? [...shown, { custom: query.trim() }] : shown

  const openList = () => {
    setQuery('')
    setActive(0)
    setOpen(true)
  }

  const close = (returnFocus) => {
    setOpen(false)
    setQuery('')
    onBlur?.()
    if (returnFocus) buttonRef.current?.focus()
  }

  const toggle = (item) => {
    if (has(item)) onChange(values.filter((v) => v.toLowerCase() !== item.toLowerCase()))
    else if (!full) onChange([...values, item])
  }

  const pickRow = (index) => {
    const row = rows[index]
    if (!row) return
    if (row.custom) {
      if (!full) onChange([...values, row.custom])
      setQuery('')
      setActive(0)
    } else {
      toggle(row)
    }
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) close(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  useEffect(() => {
    if (open) searchRef.current?.focus()
  }, [open])

  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const handleSearchKeys = (e) => {
    const last = rows.length - 1
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((i) => Math.min(i + 1, last)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)) }
    else if (e.key === 'Enter') { e.preventDefault(); pickRow(active) }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(true) }
    else if (e.key === 'Tab') close(false)
    else if (e.key === 'Backspace' && !query && values.length) onChange(values.slice(0, -1))
  }

  return (
    <div className="sel-field ms-field">
      {label ? (
        <label id={labelId} htmlFor={buttonId} className="field-label">
          {label}
        </label>
      ) : null}

      <div className={`sel ms ${open ? 'sel-open' : ''}`} ref={rootRef}>
        <div className={`ms-box ${error ? 'ms-box-error' : ''}`}>
          {values.map((v) => (
            <span className="ms-chip" key={v}>
              {v}
              <button type="button" className="ms-chip-x" onClick={() => toggle(v)} aria-label={`Remove ${v}`}>
                <X size={14} aria-hidden="true" />
              </button>
            </span>
          ))}
          <button
            ref={buttonRef}
            type="button"
            id={buttonId}
            className="ms-toggle"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-labelledby={label ? `${labelId} ${buttonId}` : undefined}
            aria-describedby={error || helper ? messageId : undefined}
            onClick={() => (open ? close(false) : openList())}
            onKeyDown={(e) => {
              if ((e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') && !open) {
                e.preventDefault()
                openList()
              }
            }}
          >
            <span className={values.length ? 'ms-toggle-text' : 'ms-toggle-text sel-placeholder'}>
              {values.length ? (full ? `${max} max` : 'Add more') : placeholder}
            </span>
            <ChevronDown className="sel-chevron" size={18} aria-hidden="true" />
          </button>
        </div>

        {open ? (
          <div className="sel-list">
            <div className="sel-search">
              <Search size={16} aria-hidden="true" />
              <input
                ref={searchRef}
                type="text"
                value={query}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                aria-controls={listId}
                aria-activedescendant={rows.length ? `${listId}-${active}` : undefined}
                autoComplete="off"
                onChange={(e) => {
                  setQuery(e.target.value)
                  setActive(0)
                }}
                onKeyDown={handleSearchKeys}
              />
            </div>

            <ul className="sel-options" role="listbox" aria-multiselectable="true" id={listId} ref={listRef}>
              {rows.map((row, i) => {
                if (row.custom) {
                  return (
                    <li
                      key="__custom"
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected="false"
                      aria-disabled={full}
                      className={`sel-option ms-add ${i === active ? 'sel-option-active' : ''}`}
                      onMouseEnter={() => setActive(i)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pickRow(i)}
                    >
                      <Plus size={16} aria-hidden="true" />
                      <span className="sel-option-label">Add "{row.custom}"</span>
                    </li>
                  )
                }
                const on = has(row)
                return (
                  <li
                    key={row}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={on}
                    aria-disabled={!on && full}
                    className={[
                      'sel-option',
                      i === active ? 'sel-option-active' : '',
                      on ? 'sel-option-selected' : '',
                      !on && full ? 'ms-option-off' : '',
                    ].join(' ')}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => pickRow(i)}
                  >
                    <span className={`ms-box-tick ${on ? 'ms-box-tick-on' : ''}`} aria-hidden="true">
                      {on ? <Check size={13} /> : null}
                    </span>
                    <span className="sel-option-label">{row}</span>
                  </li>
                )
              })}
            </ul>
            {rows.length === 0 ? <p className="sel-empty">No match for "{query}"</p> : null}
            <p className="ms-foot">
              {values.length} of {max} chosen
              <button type="button" className="ms-done" onClick={() => close(true)}>Done</button>
            </p>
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