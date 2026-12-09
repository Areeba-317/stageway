import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown, Search } from 'lucide-react'
import './Select.css'

// A themed dropdown that replaces the plain browser <select>.
// options: [{ value: 'male', label: 'Male', hint: 'optional small text on the right' }, ...]
// onChange gets the chosen VALUE (not an event): onChange('male')
// searchable: shows a search box inside the list that matches any part of the name
// size: 'md' (48px) or 'sm' (36px, used inside the calendar)
export default function Select({
  label,
  labelClassName = 'field-label',
  value,
  onChange,
  options = [],
  placeholder = 'Choose...',
  className = '',
  disabled = false,
  searchable = false,
  searchPlaceholder = 'Search...',
  size = 'md',
}) {
  const uid = useId()
  const buttonId = `${uid}-button`
  const labelId = `${uid}-label`
  const valueId = `${uid}-value`
  const listId = `${uid}-list`

  const rootRef = useRef(null)
  const buttonRef = useRef(null)
  const searchRef = useRef(null)
  const listRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [query, setQuery] = useState('')

  const current = options.find((o) => o.value === value) || null

  // With a search box, show only the options whose name contains the typed text.
  // Names that START with the text come first.
  const q = query.trim().toLowerCase()
  const shown = !q
    ? options
    : [
        ...options.filter((o) => String(o.label).toLowerCase().startsWith(q)),
        ...options.filter((o) => {
          const name = String(o.label).toLowerCase()
          return !name.startsWith(q) && name.includes(q)
        }),
      ]

  const openList = () => {
    if (disabled || options.length === 0) return
    const index = options.findIndex((o) => o.value === value)
    setQuery('')
    setActive(index >= 0 ? index : 0)
    setOpen(true)
  }

  const close = (returnFocus) => {
    setOpen(false)
    setQuery('')
    if (returnFocus) buttonRef.current?.focus()
  }

  const choose = (index) => {
    const option = shown[index]
    if (option) onChange(option.value)
    close(true)
  }

  // Close when clicking anywhere outside the dropdown
  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) close(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // Put the cursor in the search box when the list opens
  useEffect(() => {
    if (open && searchable) searchRef.current?.focus()
  }, [open, searchable])

  // Keep the highlighted option in view when moving with the keyboard
  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  // Keys that work both on the button and inside the search box
  const handleListKeys = (e) => {
    const last = shown.length - 1
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!open) openList()
        else setActive((i) => Math.min(i + 1, last))
        return true
      case 'ArrowUp':
        e.preventDefault()
        if (!open) openList()
        else setActive((i) => Math.max(i - 1, 0))
        return true
      case 'Enter':
        e.preventDefault()
        if (open) choose(active)
        else openList()
        return true
      case 'Escape':
        if (open) {
          e.preventDefault()
          e.stopPropagation() // don't also close a calendar this dropdown sits in
          close(true)
        }
        return true
      case 'Tab':
        close(false)
        return true
      default:
        return false
    }
  }

  const handleButtonKeys = (e) => {
    if (handleListKeys(e)) return
    if (e.key === ' ') {
      e.preventDefault()
      if (open) choose(active)
      else openList()
      return
    }
    if (open && e.key === 'Home') { e.preventDefault(); setActive(0); return }
    if (open && e.key === 'End') { e.preventDefault(); setActive(shown.length - 1); return }

    // Typing a letter on the button: open the search box with that letter,
    // or (without a search box) jump to the next option starting with it
    if (e.key.length === 1 && /\S/.test(e.key) && !e.ctrlKey && !e.metaKey) {
      if (searchable) {
        e.preventDefault()
        openList()
        setQuery(e.key)
        setActive(0)
        return
      }
      const letter = e.key.toLowerCase()
      const from = open ? active + 1 : options.findIndex((o) => o.value === value) + 1
      const order = [...options.slice(from), ...options.slice(0, from)]
      const hit = order.find((o) => String(o.label).toLowerCase().startsWith(letter))
      if (!hit) return
      if (open) setActive(options.indexOf(hit))
      else onChange(hit.value)
    }
  }

  return (
    <div className={`sel-field ${className}`}>
      {label ? (
        <label id={labelId} htmlFor={buttonId} className={labelClassName}>
          {label}
        </label>
      ) : null}

      <div className={`sel sel-${size} ${open ? 'sel-open' : ''}`} ref={rootRef}>
        <button
          ref={buttonRef}
          type="button"
          id={buttonId}
          className="sel-trigger"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
          aria-activedescendant={open && !searchable && shown.length ? `${listId}-${active}` : undefined}
          onClick={() => (open ? close(false) : openList())}
          onKeyDown={handleButtonKeys}
        >
          <span id={valueId} className={current ? 'sel-value' : 'sel-value sel-placeholder'}>
            {current ? current.label : placeholder}
          </span>
          <ChevronDown className="sel-chevron" size={size === 'sm' ? 16 : 18} aria-hidden="true" />
        </button>

        {open ? (
          <div className="sel-list">
            {searchable ? (
              <div className="sel-search">
                <Search size={16} aria-hidden="true" />
                <input
                  ref={searchRef}
                  type="text"
                  value={query}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  aria-controls={listId}
                  aria-activedescendant={shown.length ? `${listId}-${active}` : undefined}
                  autoComplete="off"
                  onChange={(e) => {
                    setQuery(e.target.value)
                    setActive(0)
                  }}
                  onKeyDown={handleListKeys}
                />
              </div>
            ) : null}

            <ul className="sel-options" role="listbox" id={listId} ref={listRef} aria-labelledby={label ? labelId : undefined}>
              {shown.map((o, i) => {
                const isSelected = o.value === value
                return (
                  <li
                    key={String(o.value)}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={isSelected}
                    className={[
                      'sel-option',
                      i === active ? 'sel-option-active' : '',
                      isSelected ? 'sel-option-selected' : '',
                    ].join(' ')}
                    onMouseEnter={() => setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(i)}
                  >
                    <span className="sel-option-label">{o.label}</span>
                    {o.hint ? <span className="sel-hint">{o.hint}</span> : null}
                    {isSelected ? <Check className="sel-check" size={16} aria-hidden="true" /> : null}
                  </li>
                )
              })}
            </ul>
            {shown.length === 0 ? <p className="sel-empty">No match for "{query}"</p> : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}