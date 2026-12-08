import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import './Select.css'

// A themed dropdown that replaces the plain browser <select>.
// options: [{ value: 'male', label: 'Male' }, ...]
// onChange gets the chosen VALUE (not an event): onChange('male')
export default function Select({
  label,
  labelClassName = 'field-label',
  value,
  onChange,
  options = [],
  placeholder = 'Choose...',
  className = '',
  disabled = false,
}) {
  const uid = useId()
  const buttonId = `${uid}-button`
  const labelId = `${uid}-label`
  const valueId = `${uid}-value`
  const listId = `${uid}-list`

  const rootRef = useRef(null)
  const listRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)

  const selectedIndex = options.findIndex((o) => o.value === value)
  const current = selectedIndex >= 0 ? options[selectedIndex] : null

  const openList = () => {
    if (disabled || options.length === 0) return
    setActive(selectedIndex >= 0 ? selectedIndex : 0)
    setOpen(true)
  }

  const choose = (index) => {
    const option = options[index]
    if (option) onChange(option.value)
    setOpen(false)
  }

  // Close when clicking anywhere outside the dropdown
  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  // Keep the highlighted option in view when moving with the keyboard
  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const handleKeyDown = (e) => {
    const last = options.length - 1
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        if (!open) openList()
        else setActive((i) => Math.min(i + 1, last))
        break
      case 'ArrowUp':
        e.preventDefault()
        if (!open) openList()
        else setActive((i) => Math.max(i - 1, 0))
        break
      case 'Home':
        if (open) { e.preventDefault(); setActive(0) }
        break
      case 'End':
        if (open) { e.preventDefault(); setActive(last) }
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        if (open) choose(active)
        else openList()
        break
      case 'Escape':
        if (open) { e.preventDefault(); setOpen(false) }
        break
      case 'Tab':
        setOpen(false)
        break
      default:
        // Typing a letter jumps to the first option that starts with it
        if (e.key.length === 1 && /\S/.test(e.key)) {
          const letter = e.key.toLowerCase()
          const start = open ? active + 1 : selectedIndex + 1
          const order = [...options.slice(start), ...options.slice(0, start)]
          const hit = order.find((o) => String(o.label).toLowerCase().startsWith(letter))
          if (!hit) return
          const index = options.indexOf(hit)
          if (open) setActive(index)
          else onChange(hit.value)
        }
    }
  }

  return (
    <div className={`sel-field ${className}`}>
      {label ? (
        <label id={labelId} htmlFor={buttonId} className={labelClassName}>
          {label}
        </label>
      ) : null}

      <div className={`sel ${open ? 'sel-open' : ''}`} ref={rootRef}>
        <button
          type="button"
          id={buttonId}
          className="sel-trigger"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-labelledby={label ? `${labelId} ${valueId}` : undefined}
          aria-activedescendant={open ? `${listId}-${active}` : undefined}
          onClick={() => (open ? setOpen(false) : openList())}
          onKeyDown={handleKeyDown}
        >
          <span id={valueId} className={current ? 'sel-value' : 'sel-value sel-placeholder'}>
            {current ? current.label : placeholder}
          </span>
          <ChevronDown className="sel-chevron" size={18} aria-hidden="true" />
        </button>

        {open ? (
          <ul className="sel-list" role="listbox" id={listId} ref={listRef} aria-labelledby={label ? labelId : undefined}>
            {options.map((o, i) => {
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
                  <span>{o.label}</span>
                  {isSelected ? <Check size={16} aria-hidden="true" /> : null}
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    </div>
  )
}