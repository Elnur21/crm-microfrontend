// Single source of truth for the micro-frontends the shell mounts.
// Each loader must be a static import() so the federation plugin can rewrite it.
// Remote base URLs are configured in vite.config.js via VITE_REMOTE_* env vars.

/* global __REMOTES__ */
const BASE_URLS = typeof __REMOTES__ !== 'undefined' ? __REMOTES__ : {}

export const REMOTES = [
  {
    name: 'dashboard',
    label: 'Dashboard',
    path: '/dashboard',
    icon: '▦',
    loader: () => import('dashboard/DashboardApp'),
  },
  {
    name: 'customers',
    label: 'Customers',
    path: '/customers',
    icon: '☺',
    loader: () => import('customers/CustomersApp'),
  },
  {
    name: 'deals',
    label: 'Deals',
    path: '/deals',
    icon: '◈',
    loader: () => import('deals/DealsApp'),
  },
  {
    name: 'reports',
    label: 'Reports',
    path: '/reports',
    icon: '▤',
    loader: () => import('reports/ReportsApp'),
  },
].map((r) => ({ ...r, url: BASE_URLS[r.name] ? `${BASE_URLS[r.name]}/remoteEntry.js` : null }))
