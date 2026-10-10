import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { isPastDay, isoDay, relativeTime, useActivities, useCustomerMap, useTasks } from '@crm/core'
import { usePrefs } from '../prefs'
import useClickOutside from '../hooks/useClickOutside'

const SEEN_KEY = 'crm_notifications_seen_at'
const PREF_FOR_TYPE = { deal: 'stageChanges', customer: 'stageChanges' }

function readSeenAt() {
  try {
    return localStorage.getItem(SEEN_KEY) || ''
  } catch {
    return ''
  }
}

/**
 * Notifications are derived from real data: recent activity from every
 * micro-frontend plus tasks that are due or overdue.
 */
export default function NotificationsBell() {
  const activities = useActivities()
  const tasks = useTasks()
  const customers = useCustomerMap()
  const [prefs] = usePrefs()
  const [open, setOpen] = useState(false)
  const [seenAt, setSeenAt] = useState(readSeenAt)
  const ref = useRef(null)
  const navigate = useNavigate()
  useClickOutside(ref, () => setOpen(false))

  const items = useMemo(() => {
    const today = isoDay(0)
    const due = (prefs.dueTasks ? tasks : [])
      .filter((t) => !t.done && t.dueDate && t.dueDate <= today)
      .map((t) => ({
        id: `task-${t.id}`,
        title: isPastDay(t.dueDate) ? 'Overdue task' : 'Task due today',
        detail: `${t.title}${customers[t.customerId] ? ` · ${customers[t.customerId].name}` : ''}`,
        time: t.dueDate,
        timeLabel: isPastDay(t.dueDate) ? `due ${relativeTime(t.dueDate)}` : 'today',
        // Due-task reminders resurface once per day until the task is done.
        unread: seenAt.slice(0, 10) < today,
        href: t.customerId ? `/customers?id=${t.customerId}` : '/dashboard',
      }))
    const recent = activities
      .filter((a) => prefs[PREF_FOR_TYPE[a.type]] !== false)
      .slice(0, 15)
      .map((a) => ({
        id: a.id,
        title: a.type === 'deal' ? 'Deal update' : a.type === 'customer' ? 'Customer update' : 'Activity',
        detail: a.text,
        time: a.createdAt,
        timeLabel: relativeTime(a.createdAt),
        unread: a.createdAt > seenAt,
        href:
          a.type === 'deal' ? `/deals?id=${a.entityId}` : a.type === 'customer' || a.type === 'note' ? `/customers?id=${a.entityId}` : null,
      }))
    return [...due, ...recent]
  }, [activities, tasks, customers, prefs, seenAt])

  const unreadCount = items.filter((n) => n.unread).length

  function markAllRead() {
    const now = new Date().toISOString()
    setSeenAt(now)
    try {
      localStorage.setItem(SEEN_KEY, now)
    } catch {
      // ignore
    }
  }

  function openItem(item) {
    setOpen(false)
    if (item.href) navigate(item.href)
  }

  return (
    <div className="notif" ref={ref}>
      <button
        className="notif-bell"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
      >
        🔔
        {unreadCount > 0 && <span className="notif-dot">{unreadCount > 9 ? '9+' : unreadCount}</span>}
      </button>

      {open && (
        <div className="notif-panel">
          <div className="notif-panel-header">
            <strong>Notifications</strong>
            <button className="btn-link" onClick={markAllRead} disabled={!unreadCount}>
              Mark all read
            </button>
          </div>
          <div className="notif-list">
            {items.length === 0 && <div className="empty-state">You're all caught up.</div>}
            {items.map((n) => (
              <button
                key={n.id}
                className={`notif-item${n.unread ? ' unread' : ''}`}
                onClick={() => openItem(n)}
              >
                <div className="notif-item-title">{n.title}</div>
                <div className="notif-item-detail">{n.detail}</div>
                <div className="notif-item-time">{n.timeLabel}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
