import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { NAV_ITEMS } from '../constants/nav'
import CommandPalette from './CommandPalette'
import Sidebar from './Sidebar'
import Toaster from './Toaster'
import Topbar from './Topbar'

export default function AppLayout() {
  const [searchOpen, setSearchOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const location = useLocation()

  // Ctrl/⌘+K opens global search from anywhere, including inside remotes.
  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setSearchOpen((v) => !v)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const page = NAV_ITEMS.find((n) => location.pathname.startsWith(n.path))
    const name = page?.label ?? (location.pathname === '/profile' ? 'Profile' : null)
    document.title = name ? `${name} · CRM` : 'CRM'
  }, [location.pathname])

  return (
    <div className="app-shell">
      <a href="#main" className="skip-link">Skip to content</a>
      <Sidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} />
      {sidebarOpen && <div className="sidebar-scrim" onClick={() => setSidebarOpen(false)} />}
      <div className="app-body">
        <Topbar onOpenSearch={() => setSearchOpen(true)} onToggleSidebar={() => setSidebarOpen((v) => !v)} />
        <main className="app-content" id="main">
          <Outlet />
        </main>
      </div>
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      <Toaster />
    </div>
  )
}
