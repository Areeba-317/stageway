import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { CircleAlert, CircleCheck, X } from 'lucide-react'
import './Toast.css'

// Small pop-up messages that fade out on their own.
// Use it in any page:
//   const toast = useToast()
//   toast.success('Portfolio saved.')
//   toast.error('Could not delete the video.')
const ToastContext = createContext(null)

const SUCCESS_MS = 3500
const ERROR_MS = 5000

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(0)

  const dismiss = useCallback((id) => {
    setToasts((list) => list.filter((t) => t.id !== id))
  }, [])

  const show = useCallback((message, type, duration) => {
    nextId.current += 1
    const id = nextId.current
    // keep at most 3 on screen
    setToasts((list) => [...list.slice(-2), { id, message, type, duration }])
    return id
  }, [])

  const api = useMemo(
    () => ({
      success: (message, duration = SUCCESS_MS) => show(message, 'success', duration),
      error: (message, duration = ERROR_MS) => show(message, 'error', duration),
      dismiss,
    }),
    [show, dismiss],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" aria-label="Notifications">
        {toasts.map((t) => (
          <ToastItem key={t.id} {...t} onDismiss={dismiss} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

function ToastItem({ id, message, type, duration, onDismiss }) {
  const [leaving, setLeaving] = useState(false)

  // Start fading out when the time is up
  useEffect(() => {
    const t = setTimeout(() => setLeaving(true), duration)
    return () => clearTimeout(t)
  }, [duration])

  // Remove it after the fade-out animation
  useEffect(() => {
    if (!leaving) return
    const t = setTimeout(() => onDismiss(id), 250)
    return () => clearTimeout(t)
  }, [leaving, id, onDismiss])

  const Icon = type === 'error' ? CircleAlert : CircleCheck

  return (
    <div
      className={`toast toast-${type} ${leaving ? 'toast-leaving' : ''}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      <Icon className="toast-icon" size={22} aria-hidden="true" />
      <p className="toast-text">{message}</p>
      <button type="button" className="toast-close" onClick={() => setLeaving(true)} aria-label="Dismiss">
        <X size={16} aria-hidden="true" />
      </button>
      <span className="toast-timer" style={{ animationDuration: `${duration}ms` }} aria-hidden="true" />
    </div>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}