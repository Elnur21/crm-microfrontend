const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const compactCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})

const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const month = new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit' })

export const DAY_MS = 24 * 60 * 60 * 1000

export function formatCurrency(value) {
  return currency.format(value || 0)
}

export function formatCompactCurrency(value) {
  return compactCurrency.format(value || 0)
}

export function formatPercent(ratio) {
  if (ratio == null || Number.isNaN(ratio)) return '—'
  return `${Math.round(ratio * 100)}%`
}

export function formatDate(iso) {
  if (!iso) return '—'
  return date.format(new Date(iso))
}

export function formatMonth(d) {
  return month.format(d)
}

export function relativeTime(iso, now = Date.now()) {
  if (!iso) return ''
  const diff = now - new Date(iso).getTime()
  const abs = Math.abs(diff)
  const future = diff < 0
  const units = [
    ['y', 365 * DAY_MS],
    ['mo', 30 * DAY_MS],
    ['d', DAY_MS],
    ['h', 60 * 60 * 1000],
    ['m', 60 * 1000],
  ]
  for (const [label, ms] of units) {
    if (abs >= ms) {
      const n = Math.floor(abs / ms)
      return future ? `in ${n}${label}` : `${n}${label} ago`
    }
  }
  return 'just now'
}

/** ISO date (YYYY-MM-DD) for an offset in days from today. */
export function isoDay(offsetDays = 0, from = new Date()) {
  const d = new Date(from.getTime() + offsetDays * DAY_MS)
  return d.toISOString().slice(0, 10)
}

export function isPastDay(isoDate, now = new Date()) {
  return Boolean(isoDate) && isoDate < isoDay(0, now)
}

export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
}
