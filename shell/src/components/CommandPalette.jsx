import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { badgeClass, formatCurrency, useCustomerMap, useCustomers, useDeals } from '@crm/core'
import { NAV_ITEMS } from '../constants/nav'

const ACTIONS = [
  { id: 'new-customer', label: 'Create customer', hint: 'Action', href: '/customers?new=1' },
  { id: 'new-deal', label: 'Create deal', hint: 'Action', href: '/deals?new=1' },
  { id: 'profile', label: 'Edit profile', hint: 'Action', href: '/profile' },
]

const MAX_PER_GROUP = 6

/**
 * Global search (Ctrl/⌘+K). Searches customers and deals across
 * micro-frontends using the shared @crm/core data layer.
 */
export default function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)
  const navigate = useNavigate()
  const customers = useCustomers()
  const deals = useDeals()
  const customerMap = useCustomerMap()

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
      setTimeout(() => inputRef.current?.focus(), 0)
    }
  }, [open])

  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    const match = (...fields) => !q || fields.some((f) => f && String(f).toLowerCase().includes(q))

    const pages = NAV_ITEMS.filter((n) => match(n.label)).map((n) => ({
      id: `page-${n.key}`,
      group: 'Pages',
      label: n.label,
      icon: n.icon,
      href: n.path,
    }))
    const actions = ACTIONS.filter((a) => match(a.label)).map((a) => ({ ...a, group: 'Actions', icon: '+' }))
    const customerResults = q
      ? customers
          .filter((c) => match(c.name, c.contact, c.email, ...(c.tags ?? [])))
          .slice(0, MAX_PER_GROUP)
          .map((c) => ({
            id: `customer-${c.id}`,
            group: 'Customers',
            label: c.name,
            sub: c.contact || c.email,
            badge: c.status,
            icon: '☺',
            href: `/customers?id=${c.id}`,
          }))
      : []
    const dealResults = q
      ? deals
          .filter((d) => match(d.title, customerMap[d.customerId]?.name))
          .slice(0, MAX_PER_GROUP)
          .map((d) => ({
            id: `deal-${d.id}`,
            group: 'Deals',
            label: d.title,
            sub: `${customerMap[d.customerId]?.name ?? '—'} · ${formatCurrency(d.value)}`,
            badge: d.stage,
            icon: '◈',
            href: `/deals?id=${d.id}`,
          }))
      : []
    return [...customerResults, ...dealResults, ...pages, ...actions]
  }, [query, customers, deals, customerMap])

  useEffect(() => setActive(0), [query])

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  if (!open) return null

  function choose(item) {
    onClose()
    navigate(item.href)
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault()
      choose(results[active])
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  let lastGroup = null

  return (
    <div className="ui-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="shell-palette" role="dialog" aria-modal="true" aria-label="Search">
        <input
          ref={inputRef}
          className="shell-palette-input"
          placeholder="Search customers, deals, pages…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded="true"
          aria-controls="shell-palette-list"
          aria-activedescendant={results[active] ? `palette-${results[active].id}` : undefined}
        />
        <div className="shell-palette-list" id="shell-palette-list" role="listbox" ref={listRef}>
          {results.length === 0 && <div className="empty-state">No results for “{query}”.</div>}
          {results.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null
            lastGroup = item.group
            return (
              <div key={item.id}>
                {header && <div className="shell-palette-group">{header}</div>}
                <div
                  id={`palette-${item.id}`}
                  role="option"
                  aria-selected={i === active}
                  data-active={i === active}
                  className={`shell-palette-item${i === active ? ' active' : ''}`}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => choose(item)}
                >
                  <span className="shell-palette-icon">{item.icon}</span>
                  <span className="shell-palette-text">
                    <span>{item.label}</span>
                    {item.sub && <span className="small muted">{item.sub}</span>}
                  </span>
                  {item.badge && <span className={badgeClass(item.badge)}>{item.badge}</span>}
                </div>
              </div>
            )
          })}
        </div>
        <div className="shell-palette-footer small muted">
          <span><kbd>↑</kbd> <kbd>↓</kbd> navigate</span>
          <span><kbd>Enter</kbd> open</span>
          <span><kbd>Esc</kbd> close</span>
        </div>
      </div>
    </div>
  )
}
