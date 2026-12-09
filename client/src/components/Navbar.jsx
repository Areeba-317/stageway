import { useEffect, useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { LogOut, Menu, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { getPortfolio } from '../services/api'
import Button from './Button'
import Avatar from './Avatar'
import './Navbar.css'

const links = {
  actor: [
    { to: '/actor', label: 'Browse Vacancies', end: true },
    { to: '/actor/applications', label: 'My Applications' },
    { to: '/actor/portfolio', label: 'My Portfolio' },
  ],
  director: [
    { to: '/director', label: 'My Vacancies', end: true },
    { to: '/director/post', label: 'Post Vacancy' },
  ],
}

export default function Navbar() {
  const { user, signOut, updateUser } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)

  // Phone menu: close it when the page changes or Esc is pressed
  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  // Actors: fetch the profile photo once after login, then it is remembered with the user
  const photoKnown = user.photoUrl !== undefined
  useEffect(() => {
    if (user.role !== 'actor' || photoKnown) return
    let cancelled = false
    getPortfolio()
      .then((p) => {
        if (!cancelled) updateUser({ photoUrl: p?.photoUrl || null })
      })
      .catch(() => {
        if (!cancelled) updateUser({ photoUrl: null })
      })
    return () => {
      cancelled = true
    }
  }, [user.role, photoKnown])

  const handleLogout = () => {
    signOut()
    navigate('/login', { replace: true })
  }

  const roleLinks = links[user.role] || []

  return (
    <header className={`nav ${menuOpen ? 'nav-menu-open' : ''}`}>
      <span className="nav-logo">StageWay</span>

      {/* Wide screens: links and user in the bar */}
      <nav className="nav-links" aria-label="Main">
        {roleLinks.map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}>
            {l.label}
          </NavLink>
        ))}
      </nav>
      <div className="nav-user">
        <Avatar className="nav-avatar" name={user.fullName} src={user.photoUrl} />
        <span className="nav-name">{user.fullName}</span>
        <Button className="nav-logout" variant="ghost" size="sm" icon={LogOut} onClick={handleLogout}>Log out</Button>
      </div>

      {/* Phones: one menu button that opens a panel */}
      <button
        type="button"
        className="nav-burger"
        aria-expanded={menuOpen}
        aria-controls="nav-mobile"
        aria-label={menuOpen ? 'Close menu' : 'Open menu'}
        onClick={() => setMenuOpen((o) => !o)}
      >
        {menuOpen ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
      </button>

      {menuOpen ? (
        <div className="nav-mobile" id="nav-mobile">
          <nav className="nav-mobile-links" aria-label="Main">
            {roleLinks.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} onClick={() => setMenuOpen(false)}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="nav-mobile-user">
            <Avatar className="nav-avatar" name={user.fullName} src={user.photoUrl} />
            <span>{user.fullName}</span>
          </div>
          <Button variant="ghost" fullWidth icon={LogOut} onClick={handleLogout}>Log out</Button>
        </div>
      ) : null}

      <span className="nav-valance" aria-hidden="true" />
    </header>
  )
}