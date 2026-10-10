import { useMemo, useState } from 'react'
import {
  CLOSED_STAGES,
  EmptyState,
  OPEN_STAGES,
  STAGE_KEYS,
  STAGE_PROBABILITY,
  badgeClass,
  deleteDeal,
  formatCurrency,
  formatDate,
  formatPercent,
  isPastDay,
  notify,
} from '@crm/core'
import { moveWithToast } from './DealBoard'

const SORTERS = {
  title: (a, b) => a.title.localeCompare(b.title),
  value: (a, b) => a.value - b.value,
  stage: (a, b) => STAGE_KEYS.indexOf(a.stage) - STAGE_KEYS.indexOf(b.stage),
  // Deals without a close date sort last.
  expectedClose: (a, b) => (a.expectedClose ?? '9999').localeCompare(b.expectedClose ?? '9999'),
}

export default function DealTable({ deals, customerMap, onOpen, navigate, onCreate }) {
  const [sort, setSort] = useState({ key: 'value', dir: 'desc' })

  const sorted = useMemo(() => {
    const list = [...deals].sort(SORTERS[sort.key])
    return sort.dir === 'desc' ? list.reverse() : list
  }, [deals, sort])

  function toggleSort(key) {
    setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'value' ? 'desc' : 'asc' }))
  }

  function SortHeader({ k, children, className = '' }) {
    const active = sort.key === k
    return (
      <th
        className={`sortable ${className}`}
        onClick={() => toggleSort(k)}
        aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      >
        {children}
        {active ? (sort.dir === 'asc' ? ' ↑' : ' ↓') : ''}
      </th>
    )
  }

  function handleDelete(deal) {
    if (!window.confirm(`Delete deal "${deal.title}"? This cannot be undone.`)) return
    deleteDeal(deal.id)
    notify(`Deleted "${deal.title}"`, 'info')
  }

  if (deals.length === 0) {
    return (
      <div className="card">
        <EmptyState
          title="No deals match your filters"
          action={<button className="btn btn-primary" onClick={onCreate}>New deal</button>}
        >
          Try clearing filters or create a new deal.
        </EmptyState>
      </div>
    )
  }

  return (
    <div className="card table-wrap">
      <table>
        <thead>
          <tr>
            <SortHeader k="title">Deal</SortHeader>
            <th>Customer</th>
            <SortHeader k="value" className="num">Value</SortHeader>
            <SortHeader k="stage">Stage</SortHeader>
            <th className="num">Prob.</th>
            <SortHeader k="expectedClose">Expected close</SortHeader>
            <th>Owner</th>
            <th>Progress</th>
            <th aria-label="Actions" />
          </tr>
        </thead>
        <tbody>
          {sorted.map((d) => {
            const customer = customerMap[d.customerId]
            const open = OPEN_STAGES.includes(d.stage)
            const overdue = open && isPastDay(d.expectedClose)
            const progress = d.stage === 'Lost' ? 100 : ((STAGE_KEYS.indexOf(d.stage) + 1) / (STAGE_KEYS.length - 1)) * 100
            return (
              <tr key={d.id} className="clickable" onClick={() => onOpen(d.id)}>
                <td>
                  <strong>{d.title}</strong>
                </td>
                <td>
                  {customer ? (
                    <button
                      className="btn-link"
                      onClick={(e) => {
                        e.stopPropagation()
                        navigate(`/customers?id=${customer.id}`)
                      }}
                    >
                      {customer.name}
                    </button>
                  ) : (
                    <span className="muted">—</span>
                  )}
                </td>
                <td className="num">{formatCurrency(d.value)}</td>
                <td>
                  <span className={badgeClass(d.stage)}>{d.stage}</span>
                </td>
                <td className="num">{formatPercent(STAGE_PROBABILITY[d.stage])}</td>
                <td className={overdue ? 'text-danger' : ''}>
                  {formatDate(d.expectedClose)}
                  {overdue && <span className="small"> · overdue</span>}
                </td>
                <td>{d.owner || <span className="muted">—</span>}</td>
                <td>
                  <div className="progress-track">
                    <div
                      className={`progress-fill${d.stage === 'Lost' ? ' dl-progress-lost' : ''}${d.stage === 'Won' ? ' dl-progress-won' : ''}`}
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                </td>
                <td className="dl-row-actions" onClick={(e) => e.stopPropagation()}>
                  {!CLOSED_STAGES.includes(d.stage) && (
                    <button
                      className="btn btn-sm"
                      onClick={() => moveWithToast(d, STAGE_KEYS[STAGE_KEYS.indexOf(d.stage) + 1])}
                    >
                      Advance
                    </button>
                  )}
                  <button className="btn btn-sm btn-danger" onClick={() => handleDelete(d)}>
                    Delete
                  </button>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
