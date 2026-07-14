import { NavLink } from 'react-router-dom'
import { NAV_ITEMS } from '../constants/nav'

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">CRM</div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.key}
            to={item.path}
            className={({ isActive }) => `sidebar-link${isActive ? ' active' : ''}`}
          >
            <span className="sidebar-icon">{item.icon}</span>
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
