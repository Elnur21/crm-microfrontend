import '@crm/core/ui.css'
import './styles.css'
import { useMemo } from 'react'
import {
  CUSTOMER_STATUSES,
  DAY_MS,
  EmptyState,
  OPEN_STAGES,
  PageHeader,
  Segmented,
  StatCard,
  averageDealSize,
  averageSalesCycle,
  badgeClass,
  closedDeals,
  dealsByStage,
  downloadFile,
  forecastByMonth,
  formatCompactCurrency,
  formatCurrency,
  formatMonth,
  formatPercent,
  isoDay,
  monthlyRevenue,
  notify,
  performanceByOwner,
  pipelineValue,
  revenueByCustomer,
  toCSV,
  useCustomers,
  useDeals,
  usePersistentState,
  weightedPipeline,
  winRate,
  wonRevenue,
  BarList,
  ColumnChart,
} from '@crm/core'

const PERIODS = [
  { value: '30d', label: '30 days', days: 30, months: 6 },
  { value: '90d', label: '90 days', days: 90, months: 6 },
  { value: '6m', label: '6 months', days: 182, months: 6 },
  { value: '12m', label: '12 months', days: 365, months: 12 },
  { value: 'all', label: 'All time', days: null, months: 12 },
]

const STAGE_COLOR = {
  Qualified: 'var(--chart-seq-1)',
  Proposal: 'var(--chart-seq-2)',
  Negotiation: 'var(--chart-seq-3)',
}

export default function ReportsApp({ navigate = () => {} }) {
  const customers = useCustomers()
  const deals = useDeals()
  const [periodKey, setPeriodKey] = usePersistentState('reports.period', '90d')
  const period = PERIODS.find((p) => p.value === periodKey) ?? PERIODS[1]

  const report = useMemo(() => {
    const now = Date.now()
    const from = period.days ? now - period.days * DAY_MS : null
    const won = wonRevenue(deals, from, now)
    const byCustomer = revenueByCustomer(customers, deals, from, now)
    return {
      from,
      closedCount: closedDeals(deals, from, now).length,
      won,
      winRate: winRate(deals, from, now),
      avgDeal: averageDealSize(deals, from, now),
      cycle: averageSalesCycle(deals, from, now),
      pipeline: pipelineValue(deals),
      weighted: weightedPipeline(deals),
      monthly: monthlyRevenue(deals, period.months),
      forecast: forecastByMonth(deals, 4),
      funnel: dealsByStage(deals).filter((s) => OPEN_STAGES.includes(s.stage)),
      byCustomer: byCustomer.map((r) => ({ ...r, share: won ? r.revenue / won : 0 })),
      byOwner: performanceByOwner(deals, from, now),
      byStatus: CUSTOMER_STATUSES.map((status) => ({
        status,
        count: customers.filter((c) => c.status === status).length,
      })),
    }
  }, [customers, deals, period])

  function exportCSV() {
    const summary = toCSV(
      [
        ['Period', period.label],
        ['Won revenue', report.won],
        ['Win rate', report.winRate == null ? '' : report.winRate.toFixed(3)],
        ['Average deal size', report.avgDeal == null ? '' : Math.round(report.avgDeal)],
        ['Average sales cycle (days)', report.cycle == null ? '' : Math.round(report.cycle)],
        ['Open pipeline', report.pipeline],
        ['Weighted forecast', Math.round(report.weighted)],
      ].map(([metric, value]) => ({ metric, value })),
      [
        { key: 'metric', label: 'Metric' },
        { key: 'value', label: 'Value' },
      ],
    )
    const table = toCSV(report.byCustomer, [
      { key: 'name', label: 'Customer', value: (r) => r.customer.name },
      { key: 'status', label: 'Status', value: (r) => r.customer.status },
      { key: 'deals', label: 'Won deals' },
      { key: 'revenue', label: 'Won revenue' },
      { key: 'share', label: 'Share of revenue', value: (r) => r.share.toFixed(3) },
      { key: 'pipeline', label: 'Open pipeline' },
    ])
    downloadFile(`crm-report-${period.value}-${isoDay(0)}.csv`, `${summary}\r\n\r\n${table}`)
    notify('Report exported as CSV')
  }

  const cycleText = report.cycle == null ? '—' : `${Math.round(report.cycle)} days`

  return (
    <div className="rp-root">
      <PageHeader
        title="Reports"
        subtitle={`Sales performance · ${period.label.toLowerCase()}`}
        actions={
          <>
            <button className="btn rp-no-print" onClick={() => window.print()}>
              Print
            </button>
            <button className="btn btn-primary rp-no-print" onClick={exportCSV}>
              Export CSV
            </button>
          </>
        }
      />

      <div className="toolbar rp-no-print">
        <Segmented
          label="Report period"
          value={period.value}
          onChange={setPeriodKey}
          options={PERIODS.map((p) => ({ value: p.value, label: p.label }))}
        />
        <span className="muted small">
          {report.closedCount} deal{report.closedCount === 1 ? '' : 's'} closed in period
        </span>
      </div>

      <div className="ui-stat-grid">
        <StatCard label="Won revenue" value={formatCurrency(report.won)} hint={period.label} />
        <StatCard label="Win rate" value={formatPercent(report.winRate)} hint="Won ÷ closed deals" />
        <StatCard
          label="Avg deal size"
          value={report.avgDeal == null ? '—' : formatCurrency(report.avgDeal)}
          hint="Won deals"
        />
        <StatCard label="Avg sales cycle" value={cycleText} hint="Created → won" />
        <StatCard label="Open pipeline" value={formatCurrency(report.pipeline)} hint="Right now" />
        <StatCard label="Weighted forecast" value={formatCurrency(report.weighted)} hint="Value × stage probability" />
      </div>

      <div className="rp-grid">
        <section className="card rp-panel rp-panel-wide">
          <h3>Won vs lost value by month</h3>
          <ColumnChart
            title={`Won and lost deal value per month, last ${report.monthly.length} months`}
            data={report.monthly.map((m) => ({ label: formatMonth(m.start), values: [m.won, m.lost] }))}
            series={[
              { name: 'Won', color: 'var(--chart-series-1)' },
              { name: 'Lost', color: 'var(--chart-series-2)' },
            ]}
            format={formatCurrency}
            formatTick={formatCompactCurrency}
            height={260}
          />
        </section>

        <section className="card rp-panel">
          <h3>Pipeline funnel</h3>
          <p className="muted small rp-panel-sub">Open deals by stage</p>
          {report.funnel.every((s) => s.count === 0) ? (
            <EmptyState>No open deals.</EmptyState>
          ) : (
            <BarList
              label="Open pipeline value by stage"
              rows={report.funnel.map((s) => ({
                key: s.stage,
                label: s.stage,
                value: s.value,
                display: formatCurrency(s.value),
                detail: `${s.count} deal${s.count === 1 ? '' : 's'}`,
                color: STAGE_COLOR[s.stage],
                onClick: () => navigate(`/deals?stage=${s.stage}`),
              }))}
            />
          )}
        </section>

        <section className="card rp-panel">
          <h3>Customers by status</h3>
          <p className="muted small rp-panel-sub">{customers.length} customers in total</p>
          <BarList
            label="Customer count by status"
            rows={report.byStatus.map((s) => ({
              key: s.status,
              label: s.status,
              value: s.count,
              display: String(s.count),
              detail: customers.length ? formatPercent(s.count / customers.length) : undefined,
              color: 'var(--chart-series-1)',
              onClick: () => navigate(`/customers?status=${s.status}`),
            }))}
          />
        </section>

        <section className="card rp-panel rp-panel-wide">
          <h3>Forecast, next 4 months</h3>
          <p className="muted small rp-panel-sub">
            Open deals by expected close month. Overdue deals count toward the current month.
          </p>
          <ColumnChart
            title="Open pipeline and weighted forecast by expected close month"
            data={report.forecast.map((m) => ({ label: formatMonth(m.start), values: [m.value, m.weighted] }))}
            series={[
              { name: 'Open pipeline', color: 'var(--chart-seq-1)' },
              { name: 'Weighted forecast', color: 'var(--chart-seq-3)' },
            ]}
            format={formatCurrency}
            formatTick={formatCompactCurrency}
            height={220}
          />
        </section>

        <section className="card rp-panel rp-panel-wide rp-table-panel">
          <h3>Revenue by customer</h3>
          {report.byCustomer.length === 0 ? (
            <EmptyState>No revenue or pipeline in this period.</EmptyState>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Status</th>
                    <th className="num">Won deals</th>
                    <th className="num">Won revenue</th>
                    <th>Share</th>
                    <th className="num">Open pipeline</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byCustomer.map((r) => (
                    <tr key={r.customer.id}>
                      <td>
                        <button className="btn-link" onClick={() => navigate(`/customers?id=${r.customer.id}`)}>
                          {r.customer.name}
                        </button>
                      </td>
                      <td>
                        <span className={badgeClass(r.customer.status)}>{r.customer.status}</span>
                      </td>
                      <td className="num">{r.deals}</td>
                      <td className="num">{formatCurrency(r.revenue)}</td>
                      <td>
                        <span className="rp-share" title={formatPercent(r.share)}>
                          <span className="rp-share-fill" style={{ width: `${r.share * 100}%` }} />
                        </span>
                        <span className="small muted"> {formatPercent(r.share)}</span>
                      </td>
                      <td className="num">{formatCurrency(r.pipeline)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="card rp-panel rp-panel-wide rp-table-panel">
          <h3>Sales rep performance</h3>
          {report.byOwner.length === 0 ? (
            <EmptyState>No deals assigned to owners yet.</EmptyState>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Owner</th>
                    <th className="num">Won revenue</th>
                    <th className="num">Win rate</th>
                    <th className="num">Open deals</th>
                    <th className="num">Open pipeline</th>
                  </tr>
                </thead>
                <tbody>
                  {report.byOwner.map((o) => (
                    <tr key={o.owner}>
                      <td>{o.owner}</td>
                      <td className="num">{formatCurrency(o.won)}</td>
                      <td className="num">{formatPercent(o.winRate)}</td>
                      <td className="num">{o.openCount}</td>
                      <td className="num">{formatCurrency(o.pipeline)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
