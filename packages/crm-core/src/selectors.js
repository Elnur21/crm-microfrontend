import { OPEN_STAGES, STAGE_KEYS, STAGE_PROBABILITY } from './constants.js'
import { DAY_MS } from './format.js'

// Pure functions over plain arrays — shared by Dashboard and Reports so the
// numbers always agree.

export const sum = (list, fn) => list.reduce((acc, x) => acc + fn(x), 0)

export function openDeals(deals) {
  return deals.filter((d) => OPEN_STAGES.includes(d.stage))
}

export function pipelineValue(deals) {
  return sum(openDeals(deals), (d) => d.value)
}

export function weightedPipeline(deals) {
  return sum(openDeals(deals), (d) => d.value * (STAGE_PROBABILITY[d.stage] ?? 0))
}

export function inRange(iso, from, to = Date.now()) {
  if (!iso) return false
  const t = new Date(iso).getTime()
  return (from == null || t >= from) && t <= to
}

/** Deals closed (won or lost) within [from, to]. */
export function closedDeals(deals, from, to) {
  return deals.filter((d) => (d.stage === 'Won' || d.stage === 'Lost') && inRange(d.closedAt, from, to))
}

export function winRate(deals, from, to) {
  const closed = closedDeals(deals, from, to)
  if (closed.length === 0) return null
  return closed.filter((d) => d.stage === 'Won').length / closed.length
}

export function wonRevenue(deals, from, to) {
  return sum(
    closedDeals(deals, from, to).filter((d) => d.stage === 'Won'),
    (d) => d.value,
  )
}

export function averageDealSize(deals, from, to) {
  const won = closedDeals(deals, from, to).filter((d) => d.stage === 'Won')
  return won.length ? sum(won, (d) => d.value) / won.length : null
}

/** Average days from creation to close for won deals. */
export function averageSalesCycle(deals, from, to) {
  const won = closedDeals(deals, from, to).filter((d) => d.stage === 'Won')
  if (!won.length) return null
  return sum(won, (d) => (new Date(d.closedAt) - new Date(d.createdAt)) / DAY_MS) / won.length
}

export function dealsByStage(deals) {
  return STAGE_KEYS.map((stage) => {
    const list = deals.filter((d) => d.stage === stage)
    return { stage, count: list.length, value: sum(list, (d) => d.value) }
  })
}

/** Month buckets [{ start: Date, key: 'YYYY-MM' }] ending with the current month. */
export function lastMonths(count, now = new Date()) {
  const months = []
  for (let i = count - 1; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push({ start, key: monthKey(start) })
  }
  return months
}

export function monthKey(d) {
  const date = new Date(d)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

/** Won revenue and lost value per month for the last `count` months. */
export function monthlyRevenue(deals, count = 6, now = new Date()) {
  const months = lastMonths(count, now).map((m) => ({ ...m, won: 0, lost: 0, wonCount: 0 }))
  const byKey = Object.fromEntries(months.map((m) => [m.key, m]))
  for (const d of deals) {
    if (!d.closedAt) continue
    const bucket = byKey[monthKey(d.closedAt)]
    if (!bucket) continue
    if (d.stage === 'Won') {
      bucket.won += d.value
      bucket.wonCount += 1
    } else if (d.stage === 'Lost') {
      bucket.lost += d.value
    }
  }
  return months
}

/** Open pipeline grouped by expected-close month, raw and weighted. */
export function forecastByMonth(deals, count = 4, now = new Date()) {
  const months = []
  for (let i = 0; i < count; i++) {
    const start = new Date(now.getFullYear(), now.getMonth() + i, 1)
    months.push({ start, key: monthKey(start), value: 0, weighted: 0 })
  }
  const byKey = Object.fromEntries(months.map((m) => [m.key, m]))
  const currentKey = months[0].key
  for (const d of openDeals(deals)) {
    // Overdue deals still count toward this month's forecast.
    let key = d.expectedClose ? d.expectedClose.slice(0, 7) : currentKey
    if (key < currentKey) key = currentKey
    const bucket = byKey[key]
    if (!bucket) continue
    bucket.value += d.value
    bucket.weighted += d.value * (STAGE_PROBABILITY[d.stage] ?? 0)
  }
  return months
}

export function revenueByCustomer(customers, deals, from, to) {
  const won = closedDeals(deals, from, to).filter((d) => d.stage === 'Won')
  return customers
    .map((c) => {
      const mine = won.filter((d) => d.customerId === c.id)
      return {
        customer: c,
        revenue: sum(mine, (d) => d.value),
        deals: mine.length,
        pipeline: pipelineValue(deals.filter((d) => d.customerId === c.id)),
      }
    })
    .filter((r) => r.revenue > 0 || r.pipeline > 0)
    .sort((a, b) => b.revenue - a.revenue || b.pipeline - a.pipeline)
}

export function performanceByOwner(deals, from, to) {
  const owners = [...new Set(deals.map((d) => d.owner).filter(Boolean))]
  return owners
    .map((owner) => {
      const mine = deals.filter((d) => d.owner === owner)
      return {
        owner,
        won: wonRevenue(mine, from, to),
        winRate: winRate(mine, from, to),
        pipeline: pipelineValue(mine),
        openCount: openDeals(mine).length,
      }
    })
    .sort((a, b) => b.won - a.won)
}

export function customerStats(customerId, deals) {
  const mine = deals.filter((d) => d.customerId === customerId)
  return {
    openDeals: openDeals(mine).length,
    pipeline: pipelineValue(mine),
    lifetimeValue: sum(
      mine.filter((d) => d.stage === 'Won'),
      (d) => d.value,
    ),
  }
}
