import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import useClickOutside from '../hooks/useClickOutside'
import NotificationsBell from './NotificationsBell'

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

export default function Topbar({ onOpenSearch, onToggleSidebar }) {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const navigate = useNavigate()
  useClickOutside(ref, () => setOpen(false))

  function go(path) {
    setOpen(false)
    navigate(path)
  }

  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="shell-menu-btn" onClick={onToggleSidebar} aria-label="Toggle navigation">
          ☰
        </button>
        <button className="shell-search-trigger" onClick={onOpenSearch}>
          <span>🔍</span>
          <span className="shell-search-placeholder">Search customers, deals…</span>
          <kbd>{isMac ? '⌘' : 'Ctrl'} K</kbd>
        </button>
      </div>
      <div className="topbar-actions">
        <NotificationsBell />
        <div className="profile-menu" ref={ref}>
          <button className="profile-trigger" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
            <span className="avatar">{user?.initials}</span>
            <span className="profile-name">{user?.name}</span>
          </button>
          {open && (
            <div className="profile-panel">
              <div className="profile-panel-head">
                <strong>{user?.name}</strong>
                <span className="small muted">{user?.email}</span>
              </div>
              <button className="profile-panel-item" onClick={() => go('/profile')}>
                Profile
              </button>
              <button className="profile-panel-item" onClick={() => go('/settings')}>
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
