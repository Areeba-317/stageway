import { useEffect, useState } from 'react'
import { initialsOf } from '../utils/format'
import { fileUrl } from '../services/api'
import './Avatar.css'

/*
  Round profile picture. Shows the photo when there is one, otherwise the person's initials.
  If the photo link is broken, it falls back to the initials too.
  The size and colours come from the className passed in (nav-avatar, pf-avatar, apc-avatar).
*/
export default function Avatar({ name, src, className = '', alt }) {
  const [broken, setBroken] = useState(false)

  // A new photo gets a fresh chance to load
  useEffect(() => {
    setBroken(false)
  }, [src])

  const showPhoto = src && !broken

  return (
    <span className={`avatar ${showPhoto ? 'avatar-has-photo' : ''} ${className}`} title={name}>
      {showPhoto ? (
        <img
          className="avatar-photo"
          src={fileUrl(src)}
          alt={alt ?? (name ? `${name}'s photo` : 'Profile photo')}
          onError={() => setBroken(true)}
        />
      ) : (
        <span>{initialsOf(name)}</span>
      )}
    </span>
  )
}