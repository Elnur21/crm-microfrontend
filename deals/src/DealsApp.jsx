import '@crm/core/ui.css'
import './styles.css'
import { useMemo, useState } from 'react'
import {
  DAY_MS,
  OPEN_STAGES,
  OWNERS,
  PageHeader,
  Segmented,
  StatCard,
  STAGE_KEYS,
  STAGE_PROBABILITY,
  downloadCSV,
  formatCurrency,
  formatPercent,
  isoDay,
  pipelineValue,
  useCustomerMap,
  useCustomers,
  useDeals,
  useDebounced,
  usePersistentState,
  weightedPipeline,
  winRate,
  wonRevenue,
} from '@crm/core'
import DealBoard from './components/DealBoard'
import DealTable from './components/DealTable'
import DealModal from './components/DealModal'

const noop = () => {}

export default function DealsApp({ navigate = noop, query = {}, setQuery = noop }) {
  const deals = useDeals()
  const customers = useCustomers()
  const customerMap = useCustomerMap()

  const [view, setView] = usePersistentState('deals:view', 'board')
  const [hideClosed, setHideClosed] = usePersistentState('deals:hideClosed', false)
  const [search, setSearch] = useState('')
  const [customerFilter, setCustomerFilter] = useState('')
  const [ownerFilter, setOwnerFilter] = useState('')
  const debouncedSearch = useDebounced(search)
  // Stage filter lives in the URL so other apps can deep-link (e.g. /deals?stage=Won).
  const stageFilter = STAGE_KEYS.includes(query.stage) ? query.stage : ""
  const keepQuery = stageFilter ? { stage: stageFilter } : {}
  const setStageFilter = (stage) => setQuery({ ...query, stage })

  const sortedCustomers = useMemo(
    () => [...customers].sort((a, b) => a.name.localeCompare(b.name)),
    [customers],
  )

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase()
    return deals.filter((d) => {
      if (stageFilter && d.stage !== stageFilter) return false
      if (hideClosed && !stageFilter && !OPEN_STAGES.includes(d.stage)) return false
      if (customerFilter && d.customerId !== customerFilter) return false
      if (ownerFilter && d.owner !== ownerFilter) return false
      if (q) {
        const customerName = customerMap[d.customerId]?.name ?? ''
        if (!d.title.toLowerCase().includes(q) && !customerName.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [deals, stageFilter, hideClosed, customerFilter, ownerFilter, debouncedSearch, customerMap])

  const kpis = useMemo(() => {
    const now = new Date()
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime()
    return {
      pipeline: pipelineValue(deals),
      weighted: weightedPipeline(deals),
      wonMonth: wonRevenue(deals, monthStart),
      winRate90: winRate(deals, Date.now() - 90 * DAY_MS),
    }
  }, [deals])

  const owners = useMemo(
    () => [...new Set([...OWNERS, ...deals.map((d) => d.owner).filter(Boolean)])],
    [deals],
  )

  const editing = query.id ? deals.find((d) => d.id === query.id) : null
  const creating = query.new === '1'
  const closeModal = () => setQuery(keepQuery)

  function exportCSV() {
    downloadCSV(`deals-${isoDay()}.csv`, filtered, [
      { key: 'title', label: 'Deal' },
      { key: 'customer', label: 'Customer', value: (d) => customerMap[d.customerId]?.name ?? '' },
      { key: 'value', label: 'Value' },
      { key: 'stage', label: 'Stage' },
      { key: 'probability', label: 'Probability', value: (d) => STAGE_PROBABILITY[d.stage] },
      { key: 'expectedClose', label: 'Expected close' },
      { key: 'owner', label: 'Owner' },
      { key: 'createdAt', label: 'Created' },
      { key: 'closedAt', label: 'Closed' },
    ])
  }

  const filtersActive = search || stageFilter || customerFilter || ownerFilter || hideClosed

  return (
    <div className="dl-root">
      <PageHeader
        title="Deals"
        subtitle={`${filtered.length} of ${deals.length} deals`}
        actions={
          <>
            <Segmented
              label="View"
              value={view}
              onChange={setView}
              options={[
                { value: 'board', label: 'Board' },
                { value: 'table', label: 'Table' },
              ]}
            />
            <button className="btn" onClick={exportCSV} disabled={filtered.length === 0}>
              Export CSV
            </button>
            <button className="btn btn-primary" onClick={() => setQuery({ ...keepQuery, new: '1' })}>
              New deal
            </button>
          </>
        }
      />

      <div className="ui-stat-grid">
        <StatCard label="Open pipeline" value={formatCurrency(kpis.pipeline)} hint="Qualified → Negotiation" />
        <StatCard label="Weighted forecast" value={formatCurrency(kpis.weighted)} hint="Value × stage probability" />
        <StatCard label="Won this month" value={formatCurrency(kpis.wonMonth)} tone="good" hint="Closed-won since the 1st" />
        <StatCard label="Win rate (90d)" value={formatPercent(kpis.winRate90)} hint="Won ÷ closed, last 90 days" />
      </div>

      <div className="toolbar">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search deals or customers…"
          aria-label="Search deals"
        />
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} aria-label="Filter by stage">
          <option value="">All stages</option>
          {STAGE_KEYS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select value={customerFilter} onChange={(e) => setCustomerFilter(e.target.value)} aria-label="Filter by customer">
          <option value="">All customers</option>
          {sortedCustomers.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select value={ownerFilter} onChange={(e) => setOwnerFilter(e.target.value)} aria-label="Filter by owner">
          <option value="">All owners</option>
          {owners.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <label className="dl-checkbox">
          <input type="checkbox" checked={hideClosed} onChange={(e) => setHideClosed(e.target.checked)} />
          Hide closed
        </label>
        {filtersActive && (
          <button
            className="btn-link"
            onClick={() => {
              setSearch('')
              setQuery({})
              setCustomerFilter('')
              setOwnerFilter('')
              setHideClosed(false)
            }}
          >
            Clear filters
          </button>
        )}
      </div>

      {view === 'board' ? (
        <DealBoard
          deals={filtered}
          customerMap={customerMap}
          hideClosed={hideClosed && !stageFilter}
          onOpen={(id) => setQuery({ ...keepQuery, id })}
        />
      ) : (
        <DealTable
          deals={filtered}
          customerMap={customerMap}
          onOpen={(id) => setQuery({ ...keepQuery, id })}
          navigate={navigate}
          onCreate={() => setQuery({ ...keepQuery, new: '1' })}
        />
      )}

      {(creating || editing) && (
        <DealModal
          key={editing?.id ?? 'new'}
          deal={editing}
          defaultCustomerId={query.customerId}
          customers={sortedCustomers}
          owners={owners}
          navigate={navigate}
          onClose={closeModal}
        />
      )}
    </div>
  )
}
