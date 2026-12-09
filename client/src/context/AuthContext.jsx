import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { setSessionExpiredHandler } from '../services/api'

const AuthContext = createContext(null)

// Remembered for one browser tab only, so the Login page can explain what happened
const ENDED_KEY = 'sw_session_ended'
const RETURN_KEY = 'sw_return_to'

// Reads the expiry time written inside the token (Rafay: 7 days). null if it can't be read.
function tokenExpiry(token) {
  try {
    const part = token.split('.')[1]
    if (!part) return null
    const { exp } = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/')))
    return typeof exp === 'number' ? exp * 1000 : null
  } catch {
    return null
  }
}

function clearLogin() {
  localStorage.removeItem('sw_token')
  localStorage.removeItem('sw_user')
}

// The session ran out: remember the page they were on and that they should see a message
function rememberSessionEnd() {
  const here = window.location.pathname + window.location.search
  sessionStorage.setItem(ENDED_KEY, '1')
  if (here.startsWith('/actor') || here.startsWith('/director')) sessionStorage.setItem(RETURN_KEY, here)
  clearLogin()
}

function readUser() {
  try {
    const user = JSON.parse(localStorage.getItem('sw_user'))
    const token = localStorage.getItem('sw_token')
    const exp = token ? tokenExpiry(token) : null
    // Opened the app after the token expired: log out straight away instead of letting pages fail
    if (user && exp && exp <= Date.now()) {
      rememberSessionEnd()
      return null
    }
    return user
  } catch {
    return null
  }
}

// Login page: true once if the last session ran out (then forgotten)
export function takeSessionEnded() {
  const ended = sessionStorage.getItem(ENDED_KEY) === '1'
  sessionStorage.removeItem(ENDED_KEY)
  return ended
}

// Login page: the page to go back to after logging in again (then forgotten)
export function takeReturnPath() {
  const path = sessionStorage.getItem(RETURN_KEY)
  sessionStorage.removeItem(RETURN_KEY)
  return path
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser)

  const signIn = (token, userData) => {
    localStorage.setItem('sw_token', token)
    localStorage.setItem('sw_user', JSON.stringify(userData))
    setUser(userData)
  }

  // Add or change a few details of the logged-in user (for example their photo) and remember them
  const updateUser = (changes) => {
    setUser((current) => {
      if (!current) return current
      const next = { ...current, ...changes }
      localStorage.setItem('sw_user', JSON.stringify(next))
      return next
    })
  }

  // Logging out on purpose: no message, no page to return to
  const signOut = () => {
    clearLogin()
    sessionStorage.removeItem(RETURN_KEY)
    setUser(null)
  }

  // The server said the token is no longer valid (401). Several requests can fail together,
  // so only the first one does anything. ProtectedRoute then sends the user to Login.
  const expireSession = useCallback(() => {
    if (!localStorage.getItem('sw_token')) return
    rememberSessionEnd()
    setUser(null)
  }, [])

  useEffect(() => {
    setSessionExpiredHandler(expireSession)
    return () => setSessionExpiredHandler(null)
  }, [expireSession])

  // Tab left open: log out at the exact moment the token expires
  useEffect(() => {
    if (!user) return
    const exp = tokenExpiry(localStorage.getItem('sw_token') || '')
    if (!exp) return
    const wait = exp - Date.now()
    if (wait <= 0) {
      expireSession()
      return
    }
    if (wait > 2147483647) return // longer than a browser timer can wait (about 24 days)
    const timer = setTimeout(expireSession, wait)
    return () => clearTimeout(timer)
  }, [user, expireSession])

  return (
    <AuthContext.Provider value={{ user, signIn, signOut, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)