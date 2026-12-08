import { NavLink, useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Button from './Button'
import './Navbar.css'

const links = {
  actor: [
    { to: '/actor', label: 'Browse Vacancies', end: true },
    { to: '/actor/portfolio', label: 'My Portfolio' },
  ],
  director: [
    { to: '/director', label: 'My Vacancies', end: true },
    { to: '/director/post', label: 'Post Vacancy' },
  ],
}

export default function Navbar() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    signOut()
    navigate('/login', { replace: true })
  }
const initials = (user.fullName || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  return (
    <header className="nav">
      <span className="nav-logo">StageWay</span>
      <nav className="nav-links">
        {(links[user.role] || []).map((l) => (
          <NavLink key={l.to} to={l.to} end={l.end}>
            {l.label}
          </NavLink>
        ))}
      </nav>
      <div className="nav-user">
        <span className="nav-avatar">{initials}</span>
        <span>{user.fullName}</span>
              <Button variant="ghost" size="sm" icon={LogOut} onClick={handleLogout}>Log out</Button>
      </div>
    </header>
  )
}