import { useEffect, useRef, useState } from 'react'
import { NOTIFICATIONS } from '../constants/notifications'

export default function NotificationsBell() {
  const [notifications, setNotifications] = useState(NOTIFICATIONS)
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  const unreadCount = notifications.filter((n) => !n.read).length

  useEffect(() => {
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
  }

  function markRead(id) {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
  }

  return (
    <div className="notif" ref={ref}>
      <button className="notif-bell" onClick={() => setOpen((v) => !v)} aria-label="Notifications">
        🔔
        {unreadCount > 0 && <span className="notif-dot">{unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-panel">
          <div className="notif-panel-header">
            <strong>Notifications</strong>
            <button className="btn-link" onClick={markAllRead}>Mark all read</button>
          </div>
          <div className="notif-list">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`notif-item${n.read ? '' : ' unread'}`}
                onClick={() => markRead(n.id)}
              >
                <div className="notif-item-title">{n.title}</div>
                <div className="notif-item-detail">{n.detail}</div>
                <div className="notif-item-time">{n.time}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
