import '@crm/core/ui.css'
import './styles.css'
import { useEffect, useMemo, useState } from 'react'
import {
  CUSTOMER_STATUSES,
  EmptyState,
  OWNERS,
  PageHeader,
  badgeClass,
  customerDependents,
  customerStats,
  deleteCustomer,
  downloadCSV,
  formatDate,
  formatCurrency,
  notify,
  relativeTime,
  updateCustomer,
  useCustomers,
  useDeals,
  useDebounced,
  usePersistentState,
} from '@crm/core'
import CustomerForm from './components/CustomerForm'
import CustomerDrawer from './components/CustomerDrawer'

const PAGE_SIZE = 10
const DEFAULT_FILTERS = { search: '', status: 'All', owner: 'All', tag: 'All' }
const DEFAULT_SORT = { key: 'created', dir: 'desc' }

const SORTERS = {
  name: (a, b) => a.name.localeCompare(b.name),
  status: (a, b) => CUSTOMER_STATUSES.indexOf(a.status) - CUSTOMER_STATUSES.indexOf(b.status),
  pipeline: (a, b) => a.stats.pipeline - b.stats.pipeline,
  lifetime: (a, b) => a.stats.lifetimeValue - b.stats.lifetimeValue,
  created: (a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? ''),
}

const CSV_COLUMNS = [
  { key: 'name', label: 'Company' },
  { key: 'contact', label: 'Contact' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'status', label: 'Status' },
  { key: 'owner', label: 'Owner' },
  { key: 'tags', label: 'Tags', value: (r) => (r.tags ?? []).join('; ') },
  { key: 'openDeals', label: 'Open deals', value: (r) => r.stats.openDeals },
  { key: 'pipeline', label: 'Pipeline', value: (r) => r.stats.pipeline },
  { key: 'lifetime', label: 'Lifetime value', value: (r) => r.stats.lifetimeValue },
  { key: 'createdAt', label: 'Created', value: (r) => formatDate(r.createdAt) },
]

const noop = () => {}

function SortHeader({ k, sort, onSort, children, className = '' }) {
  const active = sort.key === k
  return (
    <th
      className={`sortable ${className}`}
      onClick={() => onSort(k)}
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      {children}
      <span className="cu-sort">{active ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}</span>
    </th>
  )
}

export default function CustomersApp({ navigate = noop, query = {}, setQuery = noop }) {
  const customers = useCustomers()
  const deals = useDeals()

  const [filters, setFilters] = usePersistentState('customers:filters', DEFAULT_FILTERS)
  const [sort, setSort] = usePersistentState('customers:sort', DEFAULT_SORT)
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState(() => new Set())
  const [editing, setEditing] = useState(null) // customer being edited, or 'new'
  const [bulkStatus, setBulkStatus] = useState('')

  const search = useDebounced(filters.search, 200)

  const creating = editing === 'new' || query.new === '1'
  const drawerCustomer = query.id ? customers.find((c) => c.id === query.id) : null

  const allTags = useMemo(
    () => [...new Set(customers.flatMap((c) => c.tags ?? []))].sort(),
    [customers],
  )

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = customers
      .filter((c) => {
        if (filters.status !== 'All' && c.status !== filters.status) return false
        if (filters.owner !== 'All' && c.owner !== filters.owner) return false
        if (filters.tag !== 'All' && !(c.tags ?? []).includes(filters.tag)) return false
        if (!q) return true
        return [c.name, c.contact, c.email, ...(c.tags ?? [])].some((v) => v?.toLowerCase().includes(q))
      })
      .map((c) => ({ ...c, stats: customerStats(c.id, deals) }))
    const sorter = SORTERS[sort.key] ?? SORTERS.created
    list.sort((a, b) => (sort.dir === 'asc' ? sorter(a, b) : sorter(b, a)))
    return list
  }, [customers, deals, search, filters.status, filters.owner, filters.tag, sort])

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, pageCount - 1)
  const pageRows = rows.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE)

  // Deep links like /customers?status=Churned (from Reports) apply a fresh filter.
  useEffect(() => {
    if (!CUSTOMER_STATUSES.includes(query.status)) return
    setFilters({ ...DEFAULT_FILTERS, status: query.status })
    setQuery({ ...query, status: undefined })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.status])

  // Reset to the first page when the result set changes shape.
  useEffect(() => setPage(0), [search, filters.status, filters.owner, filters.tag])

  // Drop selections for customers that no longer exist.
  useEffect(() => {
    setSelected((prev) => {
      const ids = new Set(customers.map((c) => c.id))
      const next = new Set([...prev].filter((id) => ids.has(id)))
      return next.size === prev.size ? prev : next
    })
  }, [customers])

  const hasFilters =
    filters.search || filters.status !== 'All' || filters.owner !== 'All' || filters.tag !== 'All'

  function setFilter(key) {
    return (e) => setFilters((prev) => ({ ...prev, [key]: e.target.value }))
  }

  function toggleSort(key) {
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'name' ? 'asc' : 'desc' }))
  }

  function openCustomer(id) {
    setQuery({ id })
  }

  function closeDrawer() {
    setQuery({})
  }

  function closeForm() {
    setEditing(null)
    if (query.new) setQuery({ ...query, new: undefined })
  }

  function toggleSelected(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const pageIds = pageRows.map((r) => r.id)
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id))

  function toggleSelectPage() {
    setSelected((prev) => {
      const next = new Set(prev)
      for (const id of pageIds) {
        if (allOnPageSelected) next.delete(id)
        else next.add(id)
      }
      return next
    })
  }

  function applyBulkStatus(status) {
    if (!status) return
    for (const id of selected) updateCustomer(id, { status })
    notify(`Marked ${selected.size} customer(s) as ${status}.`)
    setBulkStatus('')
    setSelected(new Set())
  }

  function bulkDelete() {
    const totals = [...selected].reduce(
      (acc, id) => {
        const d = customerDependents(id)
        return { deals: acc.deals + d.deals, tasks: acc.tasks + d.tasks, notes: acc.notes + d.notes }
      },
      { deals: 0, tasks: 0, notes: 0 },
    )
    const msg =
      `Delete ${selected.size} customer(s)?\n\nThis also removes ${totals.deals} deal(s), ` +
      `${totals.tasks} task(s) and ${totals.notes} note(s). This cannot be undone.`
    if (!window.confirm(msg)) return
    const count = selected.size
    for (const id of selected) deleteCustomer(id)
    setSelected(new Set())
    notify(`Deleted ${count} customer(s).`)
  }

  function exportCSV() {
    downloadCSV(`customers-${new Date().toISOString().slice(0, 10)}.csv`, rows, CSV_COLUMNS)
    notify(`Exported ${rows.length} customer(s).`)
  }

  return (
    <div className="cu-app">
      <PageHeader
        title="Customers"
        subtitle={
          rows.length === customers.length
            ? `${customers.length} customers`
            : `${rows.length} of ${customers.length} customers`
        }
        actions={
          <>
            <button type="button" className="btn" onClick={exportCSV} disabled={rows.length === 0}>
              Export CSV
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>
              New customer
            </button>
          </>
        }
      />

      <div className="toolbar">
        <input
          type="search"
          className="cu-search"
          value={filters.search}
          onChange={setFilter('search')}
          placeholder="Search name, contact, email, tag…"
          aria-label="Search customers"
        />
        <select value={filters.status} onChange={setFilter('status')} aria-label="Filter by status">
          <option value="All">All statuses</option>
          {CUSTOMER_STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={filters.owner} onChange={setFilter('owner')} aria-label="Filter by owner">
          <option value="All">All owners</option>
          {OWNERS.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <select value={filters.tag} onChange={setFilter('tag')} aria-label="Filter by tag">
          <option value="All">All tags</option>
          {allTags.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        {hasFilters && (
          <button type="button" className="btn-link" onClick={() => setFilters(DEFAULT_FILTERS)}>
            Clear filters
          </button>
        )}
      </div>

      {selected.size > 0 && (
        <div className="cu-bulkbar card" role="region" aria-label="Bulk actions">
          <strong>{selected.size} selected</strong>
          <select
            value={bulkStatus}
            onChange={(e) => applyBulkStatus(e.target.value)}
            aria-label="Change status of selected customers"
          >
            <option value="">Change status…</option>
            {CUSTOMER_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button type="button" className="btn btn-danger btn-sm" onClick={bulkDelete}>Delete selected</button>
          <span className="toolbar-spacer" />
          <button type="button" className="btn-link" onClick={() => setSelected(new Set())}>Clear selection</button>
        </div>
      )}

      <div className="card">
        {customers.length === 0 ? (
          <EmptyState
            title="No customers yet"
            action={<button type="button" className="btn btn-primary" onClick={() => setEditing('new')}>Add your first customer</button>}
          />
        ) : rows.length === 0 ? (
          <EmptyState
            title="No customers match your filters"
            action={<button type="button" className="btn" onClick={() => setFilters(DEFAULT_FILTERS)}>Clear filters</button>}
          />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th className="cu-check">
                      <input
                        type="checkbox"
                        checked={allOnPageSelected}
                        onChange={toggleSelectPage}
                        aria-label="Select all on this page"
                      />
                    </th>
                    <SortHeader sort={sort} onSort={toggleSort} k="name">Company</SortHeader>
                    <th>Email</th>
                    <SortHeader sort={sort} onSort={toggleSort} k="status">Status</SortHeader>
                    <th>Owner</th>
                    <th>Tags</th>
                    <th className="num">Open deals</th>
                    <SortHeader sort={sort} onSort={toggleSort} k="pipeline" className="num">Pipeline</SortHeader>
                    <SortHeader sort={sort} onSort={toggleSort} k="lifetime" className="num">Lifetime value</SortHeader>
                    <SortHeader sort={sort} onSort={toggleSort} k="created">Created</SortHeader>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((c) => (
                    <tr
                      key={c.id}
                      className={`clickable${selected.has(c.id) ? ' cu-selected' : ''}`}
                      tabIndex={0}
                      onClick={() => openCustomer(c.id)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && e.target === e.currentTarget) openCustomer(c.id)
                      }}
                    >
                      <td className="cu-check" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selected.has(c.id)}
                          onChange={() => toggleSelected(c.id)}
                          aria-label={`Select ${c.name}`}
                        />
                      </td>
                      <td>
                        <div className="cu-name">{c.name}</div>
                        {c.contact && <div className="muted small">{c.contact}</div>}
                      </td>
                      <td>{c.email || '—'}</td>
                      <td onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
                        <select
                          value={c.status}
                          onChange={(e) => {
                            updateCustomer(c.id, { status: e.target.value })
                            notify(`"${c.name}" marked ${e.target.value}.`)
                          }}
                          className={badgeClass(c.status)}
                          aria-label={`Status of ${c.name}`}
                        >
                          {CUSTOMER_STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td>{c.owner || '—'}</td>
                      <td>
                        {c.tags?.length ? c.tags.map((t) => <span key={t} className="tag">{t}</span>) : <span className="muted">—</span>}
                      </td>
                      <td className="num">{c.stats.openDeals}</td>
                      <td className="num">{formatCurrency(c.stats.pipeline)}</td>
                      <td className="num">{formatCurrency(c.stats.lifetimeValue)}</td>
                      <td className="muted" title={formatDate(c.createdAt)}>{relativeTime(c.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <span>
                {currentPage * PAGE_SIZE + 1}–{Math.min((currentPage + 1) * PAGE_SIZE, rows.length)} of {rows.length}
              </span>
              <div className="pagination-buttons">
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={currentPage === 0}
                  onClick={() => setPage(currentPage - 1)}
                >
                  Previous
                </button>
                <span className="cu-page">Page {currentPage + 1} / {pageCount}</span>
                <button
                  type="button"
                  className="btn btn-sm"
                  disabled={currentPage >= pageCount - 1}
                  onClick={() => setPage(currentPage + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {drawerCustomer && !editing && !creating && (
        <CustomerDrawer
          key={drawerCustomer.id}
          customer={drawerCustomer}
          navigate={navigate}
          onClose={closeDrawer}
          onEdit={() => setEditing(drawerCustomer)}
        />
      )}

      {(creating || (editing && editing !== 'new')) && (
        <CustomerForm
          customer={editing && editing !== 'new' ? editing : null}
          onClose={closeForm}
          onSaved={(saved) => {
            const wasCreate = !editing || editing === 'new'
            setEditing(null)
            // After creating, open the new customer; after editing, keep the current view.
            setQuery(wasCreate ? { id: saved.id } : query)
          }}
        />
      )}
    </div>
  )
}
