import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import NotificationsBell from './NotificationsBell'

export default function Topbar() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="topbar">
      <div />
      <div className="topbar-actions">
        <NotificationsBell />
        <div className="profile-menu" ref={ref}>
          <button className="profile-trigger" onClick={() => setOpen((v) => !v)}>
            <span className="avatar">{user?.initials}</span>
            <span>{user?.name}</span>
          </button>
          {open && (
            <div className="profile-panel">
              <button className="profile-panel-item" onClick={() => { setOpen(false); navigate('/profile') }}>
                Profile
              </button>
              <button className="profile-panel-item" onClick={() => { setOpen(false); navigate('/settings') }}>
                Settings
              </button>
              <button className="profile-panel-item danger" onClick={handleLogout}>
                Log out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
