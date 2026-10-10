export const CUSTOMER_STATUSES = ['Lead', 'Active', 'Churned']

// Win probability per stage drives the weighted forecast.
export const DEAL_STAGES = [
  { key: 'Qualified', probability: 0.2 },
  { key: 'Proposal', probability: 0.4 },
  { key: 'Negotiation', probability: 0.7 },
  { key: 'Won', probability: 1 },
  { key: 'Lost', probability: 0 },
]

export const STAGE_KEYS = DEAL_STAGES.map((s) => s.key)
export const OPEN_STAGES = ['Qualified', 'Proposal', 'Negotiation']
export const CLOSED_STAGES = ['Won', 'Lost']

export const STAGE_PROBABILITY = Object.fromEntries(DEAL_STAGES.map((s) => [s.key, s.probability]))

export const OWNERS = ['Jordan Blake', 'Sam Rivera', 'Alex Chen']

export function badgeClass(value) {
  return `badge badge-${String(value).toLowerCase()}`
}

export function isOpen(deal) {
  return OPEN_STAGES.includes(deal.stage)
}
