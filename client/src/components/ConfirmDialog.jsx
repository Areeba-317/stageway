import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { CircleHelp, TriangleAlert } from 'lucide-react'
import Button from './Button'
import './ConfirmDialog.css'

// A themed "Are you sure?" popup that replaces the browser's window.confirm().
// Use it in any page:
//   const confirm = useConfirm()
//   const ok = await confirm({ title: 'Delete this video?', message: '...', confirmLabel: 'Delete', tone: 'danger' })
//   if (!ok) return
const ConfirmContext = createContext(null)

const DEFAULTS = {
  title: 'Are you sure?',
  message: '',
  confirmLabel: 'Yes, continue',
  cancelLabel: 'Cancel',
  tone: 'default', // 'default' or 'danger'
}

export function ConfirmProvider({ children }) {
  const [request, setRequest] = useState(null)

  const confirm = useCallback(
    (options) => new Promise((resolve) => setRequest({ ...DEFAULTS, ...options, resolve })),
    [],
  )

  const answer = (value) => {
    request?.resolve(value)
    setRequest(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {request ? <ConfirmDialog {...request} onAnswer={answer} /> : null}
    </ConfirmContext.Provider>
  )
}

function ConfirmDialog({ title, message, confirmLabel, cancelLabel, tone, onAnswer }) {
  const ref = useRef(null)
  const uid = useId()

  // Open as a modal (keeps keyboard focus inside), stop the page scrolling behind it,
  // and give focus back to the button that opened it when it closes.
  useEffect(() => {
    const dialog = ref.current
    const previous = document.activeElement
    const overflow = document.body.style.overflow
    if (dialog && !dialog.open) dialog.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      if (dialog?.open) dialog.close()
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [])

  const Icon = tone === 'danger' ? TriangleAlert : CircleHelp

  return (
    <dialog
      ref={ref}
      className={`cd cd-${tone}`}
      aria-labelledby={`${uid}-title`}
      aria-describedby={message ? `${uid}-message` : undefined}
      onCancel={(e) => {
        // Esc key
        e.preventDefault()
        onAnswer(false)
      }}
      onClick={(e) => {
        // click on the dark backdrop
        if (e.target === ref.current) onAnswer(false)
      }}
    >
      <div className="cd-card">
        <span className="cd-icon">
          <Icon size={28} aria-hidden="true" />
        </span>
        <h2 id={`${uid}-title`} className="cd-title">{title}</h2>
        {message ? <p id={`${uid}-message`} className="cd-message">{message}</p> : null}
        <div className="cd-actions">
          <Button variant="secondary" onClick={() => onAnswer(false)} autoFocus>
            {cancelLabel}
          </Button>
          <Button className={tone === 'danger' ? 'cd-confirm-danger' : ''} onClick={() => onAnswer(true)}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  )
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext)
  if (!ctx) throw new Error('useConfirm must be used inside <ConfirmProvider>')
  return ctx
}