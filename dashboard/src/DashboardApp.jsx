import '@crm/core/ui.css'
import './styles.css'
import { useMemo } from 'react'
import {
  DAY_MS,
  EmptyState,
  OPEN_STAGES,
  PageHeader,
  StatCard,
  dealsByStage,
  formatCompactCurrency,
  formatCurrency,
  formatDate,
  formatMonth,
  formatPercent,
  isPastDay,
  isoDay,
  monthlyRevenue,
  openDeals,
  pipelineValue,
  relativeTime,
  toggleTask,
  useActivities,
  useCustomerMap,
  useCustomers,
  useDeals,
  useTasks,
  weightedPipeline,
  winRate,
  wonRevenue,
  BarList,
  ColumnChart,
} from '@crm/core'

const ACTIVITY_ICON = { deal: '◈', customer: '☺', note: '✎', task: '✓' }

const STAGE_COLOR = {
  Qualified: 'var(--chart-seq-1)',
  Proposal: 'var(--chart-seq-2)',
  Negotiation: 'var(--chart-seq-3)',
}

function greeting(date) {
  const h = date.getHours()
  if (h < 12) return 'Good morning'
  if (h < 18) return 'Good afternoon'
  return 'Good evening'
}

function changeHint(current, previous) {
  if (!previous) return { hint: current ? 'vs $0 in previous 30 days' : 'No wins in last 60 days' }
  const delta = (current - previous) / previous
  const sign = delta >= 0 ? '+' : ''
  return {
    hint: `${sign}${Math.round(delta * 100)}% vs previous 30 days`,
    tone: delta >= 0 ? 'good' : 'bad',
  }
}

export default function DashboardApp({ navigate = () => {} }) {
  const customers = useCustomers()
  const deals = useDeals()
  const tasks = useTasks()
  const activities = useActivities()
  const customerMap = useCustomerMap()

  const today = new Date()
  const now = today.getTime()

  const kpis = useMemo(() => {
    const d30 = now - 30 * DAY_MS
    const d60 = now - 60 * DAY_MS
    const newCustomers = customers.filter((c) => new Date(c.createdAt).getTime() >= d30).length
    const open = openDeals(deals)
    const soon = open.filter((d) => d.expectedClose && d.expectedClose <= isoDay(14)).length
    const won30 = wonRevenue(deals, d30, now)
    const wonPrev = wonRevenue(deals, d60, d30)
    const rate = winRate(deals, now - 90 * DAY_MS, now)
    const closed90 = deals.filter(
      (d) => d.closedAt && new Date(d.closedAt).getTime() >= now - 90 * DAY_MS,
    ).length
    return { newCustomers, open, soon, won30, wonPrev, rate, closed90 }
  }, [customers, deals, now])

  const stageRows = dealsByStage(deals)
    .filter((s) => OPEN_STAGES.includes(s.stage))
    .map((s) => ({
      key: s.stage,
      label: s.stage,
      value: s.value,
      display: formatCurrency(s.value),
      detail: `${s.count} deal${s.count === 1 ? '' : 's'}`,
      color: STAGE_COLOR[s.stage],
      onClick: () => navigate(`/deals?stage=${s.stage}`),
    }))

  const openTasks = tasks
    .filter((t) => !t.done)
    .sort((a, b) => (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999'))
    .slice(0, 6)

  const closingSoon = openDeals(deals)
    .filter((d) => d.expectedClose && d.expectedClose <= isoDay(14))
    .sort((a, b) => a.expectedClose.localeCompare(b.expectedClose))
    .slice(0, 6)

  const revenue = monthlyRevenue(deals, 6, today).map((m) => ({
    label: formatMonth(m.start),
    values: [m.won],
  }))

  const won = changeHint(kpis.won30, kpis.wonPrev)

  return (
    <div className="db-root">
      <PageHeader
        title={greeting(today)}
        subtitle={today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        actions={
          <>
            <button className="btn" onClick={() => navigate('/customers?new=1')}>
              + New customer
            </button>
            <button className="btn btn-primary" onClick={() => navigate('/deals?new=1')}>
              + New deal
            </button>
          </>
        }
      />

      <div className="ui-stat-grid">
        <StatCard
          label="Customers"
          value={customers.length}
          hint={`+${kpis.newCustomers} new in last 30 days`}
          tone={kpis.newCustomers > 0 ? 'good' : undefined}
        />
        <StatCard label="Open deals" value={kpis.open.length} hint={`${kpis.soon} closing within 14 days`} />
        <StatCard
          label="Pipeline value"
          value={formatCurrency(pipelineValue(deals))}
          hint={`Weighted ${formatCurrency(weightedPipeline(deals))}`}
        />
        <StatCard label="Won last 30 days" value={formatCurrency(kpis.won30)} hint={won.hint} tone={won.tone} />
        <StatCard
          label="Win rate (90 days)"
          value={formatPercent(kpis.rate)}
          hint={`${kpis.closed90} deal${kpis.closed90 === 1 ? '' : 's'} closed`}
        />
      </div>

      <div className="db-grid">
        <section className="card db-panel">
          <div className="db-panel-header">
            <h3>Open pipeline by stage</h3>
            <button className="btn-link" onClick={() => navigate('/deals')}>
              View deals →
            </button>
          </div>
          {stageRows.every((r) => r.value === 0) ? (
            <EmptyState title="No open deals">Create a deal to start building your pipeline.</EmptyState>
          ) : (
            <BarList rows={stageRows} label="Open pipeline value by stage" />
          )}
        </section>

        <section className="card db-panel">
          <div className="db-panel-header">
            <h3>Won revenue, last 6 months</h3>
            <button className="btn-link" onClick={() => navigate('/reports')}>
              Open reports →
            </button>
          </div>
          <ColumnChart
            title="Won revenue per month, last 6 months"
            data={revenue}
            series={[{ name: 'Won revenue', color: 'var(--chart-series-1)' }]}
            format={formatCurrency}
            formatTick={formatCompactCurrency}
            height={200}
          />
        </section>

        <section className="card db-panel">
          <div className="db-panel-header">
            <h3>My tasks</h3>
            <span className="muted small">{tasks.filter((t) => !t.done).length} open</span>
          </div>
          {openTasks.length === 0 ? (
            <EmptyState title="All caught up">No open tasks. Add follow-ups from a customer’s page.</EmptyState>
          ) : (
            <ul className="db-list">
              {openTasks.map((t) => {
                const overdue = isPastDay(t.dueDate)
                const customer = customerMap[t.customerId]
                return (
                  <li key={t.id} className="db-task">
                    <input
                      type="checkbox"
                      checked={t.done}
                      onChange={() => toggleTask(t.id)}
                      aria-label={`Mark "${t.title}" done`}
                    />
                    <div className="db-task-body">
                      <div>{t.title}</div>
                      <div className="small muted">
                        {customer && (
                          <>
                            <button className="btn-link small" onClick={() => navigate(`/customers?id=${customer.id}`)}>
                              {customer.name}
                            </button>
                            {' · '}
                          </>
                        )}
                        <span className={overdue ? 'text-danger' : ''}>
                          {t.dueDate
                            ? `${overdue ? 'Overdue · ' : t.dueDate === isoDay(0) ? 'Today · ' : 'Due '}${formatDate(t.dueDate)}`
                            : 'No due date'}
                        </span>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="card db-panel">
          <div className="db-panel-header">
            <h3>Closing soon</h3>
            <span className="muted small">Next 14 days &amp; overdue</span>
          </div>
          {closingSoon.length === 0 ? (
            <EmptyState title="Nothing closing soon">No open deals expected to close in the next two weeks.</EmptyState>
          ) : (
            <ul className="db-list">
              {closingSoon.map((d) => {
                const overdue = isPastDay(d.expectedClose)
                return (
                  <li key={d.id}>
                    <button className="db-deal" onClick={() => navigate(`/deals?id=${d.id}`)}>
                      <span className="db-deal-main">
                        <span className="db-deal-title">{d.title}</span>
                        <span className="small muted">
                          {customerMap[d.customerId]?.name ?? 'Unknown customer'} · {d.stage}
                        </span>
                      </span>
                      <span className="db-deal-side">
                        <strong className="num">{formatCurrency(d.value)}</strong>
                        <span className={`small ${overdue ? 'text-danger' : 'muted'}`}>
                          {overdue ? 'Overdue ' : ''}
                          {formatDate(d.expectedClose)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="card db-panel db-panel-wide">
          <div className="db-panel-header">
            <h3>Recent activity</h3>
          </div>
          {activities.length === 0 ? (
            <EmptyState>No activity yet.</EmptyState>
          ) : (
            <ul className="db-list db-activity">
              {activities.slice(0, 8).map((a) => (
                <li key={a.id}>
                  <span className={`db-activity-icon db-activity-${a.type}`} aria-hidden="true">
                    {ACTIVITY_ICON[a.type] ?? '•'}
                  </span>
                  <span className="db-activity-text">{a.text}</span>
                  <time className="small muted" dateTime={a.createdAt} title={new Date(a.createdAt).toLocaleString()}>
                    {relativeTime(a.createdAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}
