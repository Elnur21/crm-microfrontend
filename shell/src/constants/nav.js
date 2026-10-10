import { REMOTES } from '../remotes/registry'

export const NAV_ITEMS = [
  ...REMOTES.map(({ name, label, path, icon }) => ({ key: name, label, path, icon })),
  { key: 'settings', label: 'Settings', path: '/settings', icon: '⚙' },
]
