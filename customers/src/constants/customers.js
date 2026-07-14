export const STAGES = ['Lead', 'Active', 'Churned']

export const STAGE_BADGE_CLASS = {
  Lead: 'badge badge-lead',
  Active: 'badge badge-active',
  Churned: 'badge badge-churned',
}

export const CUSTOMERS = [
  { id: 1, name: 'Acme Corp', email: 'contact@acme.com', stage: 'Active' },
  { id: 2, name: 'Globex Inc', email: 'hello@globex.com', stage: 'Active' },
  { id: 3, name: 'Initech', email: 'sales@initech.com', stage: 'Lead' },
  { id: 4, name: 'Umbrella LLC', email: 'info@umbrella.com', stage: 'Churned' },
  { id: 5, name: 'Soylent Co', email: 'team@soylent.com', stage: 'Lead' },
]
