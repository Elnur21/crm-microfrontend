export const STAGES = ['Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']

export const STAGE_BADGE_CLASS = {
  Qualified: 'badge badge-qualified',
  Proposal: 'badge badge-proposal',
  Negotiation: 'badge badge-negotiation',
  Won: 'badge badge-won',
  Lost: 'badge badge-lost',
}

export const DEALS = [
  { id: 1, title: 'Acme Corp - Renewal', value: 12000, stage: 'Negotiation' },
  { id: 2, title: 'Globex Inc - New Contract', value: 8500, stage: 'Proposal' },
  { id: 3, title: 'Initech - Pilot', value: 3000, stage: 'Qualified' },
  { id: 4, title: 'Umbrella LLC - Support Plan', value: 4200, stage: 'Won' },
  { id: 5, title: 'Soylent Co - Trial', value: 1500, stage: 'Lost' },
]
