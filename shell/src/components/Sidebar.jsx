import { NavLink } from 'react-router-dom'
import { isPastDay, openDeals, useDeals, useTasks } from '@crm/core'
import { NAV_ITEMS } from '../constants/nav'

export default function Sidebar({ open, onNavigate }) {
  const deals = useDeals()
  const tasks = useTasks()
  const counts = {
    deals: openDeals(deals).length,
    dashboard: tasks.filter((t) => !t.done && isPastDay(t.dueDate)).length || null,
  }

  return (
    <aside className={`sidebar${open ? ' open' : ''}`}>
      <div className="sidebar-brand">
        <span className="sidebar-logo">◆</span> CRM
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.key}
            to={item.path}
            onClick={onNavigate}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span className="sidebar-label">{item.label}</span>
            {counts[item.key] ? (
              <span
                className={`sidebar-count${item.key === 'dashboard' ? ' alert' : ''}`}
                title={item.key === 'dashboard' ? 'Overdue tasks' : 'Open deals'}
              >
                {counts[item.key]}
              </span>
            ) : null}
          </NavLink>
        ))}
      </nav>
      <div className="sidebar-footer small">Micro-frontend demo · mock data</div>
    </aside>
  )
}
