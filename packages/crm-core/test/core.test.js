import { beforeEach, describe, expect, it } from 'vitest'
import {
  advanceDeal,
  createCustomer,
  createDeal,
  deleteCustomer,
  forecastByMonth,
  getAll,
  getById,
  monthlyRevenue,
  moveDeal,
  pipelineValue,
  resetData,
  toCSV,
  validateCustomer,
  validateDeal,
  weightedPipeline,
  winRate,
} from '../src/index.js'

beforeEach(() => resetData())

describe('store + api', () => {
  it('seeds demo data on first read', () => {
    expect(getAll('customers').length).toBeGreaterThan(5)
    expect(getAll('deals').length).toBeGreaterThan(10)
  })

  it('creates a customer and logs activity', () => {
    const c = createCustomer({ name: '  New Co ', email: 'a@b.co', tags: 'SMB, smb, vip' })
    expect(c.name).toBe('New Co')
    expect(c.tags).toEqual(['smb', 'vip'])
    expect(getAll('activities')[0].text).toContain('New Co')
  })

  it('validates customers (required, email, duplicates)', () => {
    expect(validateCustomer({ name: '' }).name).toBeTruthy()
    expect(validateCustomer({ name: 'X', email: 'nope' }).email).toBeTruthy()
    expect(validateCustomer({ name: 'acme corp' }).name).toMatch(/already exists/)
    expect(validateCustomer({ id: 'c1', name: 'Acme Corp' })).toEqual({})
  })

  it('validates deals', () => {
    const errors = validateDeal({ title: '', customerId: 'missing', value: 0, stage: 'Nope' })
    expect(Object.keys(errors).sort()).toEqual(['customerId', 'stage', 'title', 'value'])
  })

  it('sets closedAt when a deal closes and clears it when reopened', () => {
    const d = createDeal({ customerId: 'c3', title: 'Test', value: 1000 })
    expect(d.closedAt).toBeNull()
    moveDeal(d.id, 'Won')
    expect(getById('deals', d.id).closedAt).toBeTruthy()
    expect(getById('customers', 'c3').status).toBe('Active')
    moveDeal(d.id, 'Proposal')
    expect(getById('deals', d.id).closedAt).toBeNull()
  })

  it('advances through stages but never past a closed stage', () => {
    const d = createDeal({ customerId: 'c3', title: 'Adv', value: 10, stage: 'Negotiation' })
    expect(advanceDeal(d.id).stage).toBe('Won')
    expect(advanceDeal(d.id).stage).toBe('Won')
  })

  it('cascades customer deletion to deals, tasks and notes', () => {
    deleteCustomer('c1')
    expect(getById('customers', 'c1')).toBeNull()
    expect(getAll('deals').some((d) => d.customerId === 'c1')).toBe(false)
    expect(getAll('tasks').some((t) => t.customerId === 'c1')).toBe(false)
    expect(getAll('notes').some((n) => n.customerId === 'c1')).toBe(false)
  })
})

describe('selectors', () => {
  const deals = [
    { id: 1, value: 100, stage: 'Qualified' },
    { id: 2, value: 200, stage: 'Negotiation' },
    { id: 3, value: 300, stage: 'Won', closedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
    { id: 4, value: 400, stage: 'Lost', closedAt: new Date().toISOString() },
  ]

  it('computes pipeline and weighted forecast from open deals only', () => {
    expect(pipelineValue(deals)).toBe(300)
    expect(weightedPipeline(deals)).toBeCloseTo(100 * 0.2 + 200 * 0.7)
  })

  it('computes win rate over closed deals', () => {
    expect(winRate(deals)).toBe(0.5)
    expect(winRate([])).toBeNull()
  })

  it('buckets revenue by month', () => {
    const months = monthlyRevenue(deals, 3)
    expect(months).toHaveLength(3)
    expect(months.at(-1).won).toBe(300)
    expect(months.at(-1).lost).toBe(400)
  })

  it('puts overdue open deals in the current forecast month', () => {
    const f = forecastByMonth([{ value: 50, stage: 'Proposal', expectedClose: '2000-01-01' }], 2)
    expect(f[0].value).toBe(50)
    expect(f[0].weighted).toBeCloseTo(20)
  })
})

describe('csv', () => {
  it('escapes commas, quotes and newlines', () => {
    const csv = toCSV([{ a: 'x,y', b: 'say "hi"' }], [
      { key: 'a', label: 'A' },
      { key: 'b', label: 'B' },
    ])
    expect(csv).toBe('A,B\r\n"x,y","say ""hi"""')
  })
})
