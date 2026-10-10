import { CLOSED_STAGES, STAGE_KEYS } from './constants.js'
import { getAll, getById, insert, patch, removeWhere } from './store.js'

// Domain operations. Every write goes through here so the activity log stays
// complete no matter which micro-frontend made the change.

export function uid(prefix = '') {
  const id =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  return prefix + id
}

const now = () => new Date().toISOString()

export function logActivity(type, entityId, text) {
  return insert('activities', { id: uid('a-'), type, entityId, text, createdAt: now() })
}

// --- validation ---

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateCustomer(data) {
  const errors = {}
  if (!data.name?.trim()) errors.name = 'Company name is required.'
  if (data.email && !EMAIL_RE.test(data.email.trim())) errors.email = 'Enter a valid email address.'
  const duplicate = getAll('customers').find(
    (c) => c.id !== data.id && c.name.trim().toLowerCase() === data.name?.trim().toLowerCase(),
  )
  if (duplicate) errors.name = `"${duplicate.name}" already exists.`
  return errors
}

export function validateDeal(data) {
  const errors = {}
  if (!data.title?.trim()) errors.title = 'Title is required.'
  if (!data.customerId || !getById('customers', data.customerId)) errors.customerId = 'Pick a customer.'
  const value = Number(data.value)
  if (!Number.isFinite(value) || value <= 0) errors.value = 'Value must be greater than 0.'
  if (!STAGE_KEYS.includes(data.stage)) errors.stage = 'Unknown stage.'
  return errors
}

function normalizeTags(tags) {
  const list = Array.isArray(tags) ? tags : String(tags ?? '').split(',')
  return [...new Set(list.map((t) => t.trim().toLowerCase()).filter(Boolean))]
}

// --- customers ---

export function createCustomer(data) {
  const customer = insert('customers', {
    id: uid('c-'),
    name: data.name.trim(),
    contact: data.contact?.trim() ?? '',
    email: data.email?.trim() ?? '',
    phone: data.phone?.trim() ?? '',
    status: data.status ?? 'Lead',
    owner: data.owner ?? '',
    tags: normalizeTags(data.tags),
    createdAt: now(),
  })
  logActivity('customer', customer.id, `Customer "${customer.name}" added as a ${customer.status}.`)
  return customer
}

export function updateCustomer(id, changes) {
  const before = getById('customers', id)
  if (!before) return null
  const next = { ...changes }
  if ('tags' in next) next.tags = normalizeTags(next.tags)
  for (const key of ['name', 'contact', 'email', 'phone']) {
    if (typeof next[key] === 'string') next[key] = next[key].trim()
  }
  const updated = patch('customers', id, next)
  if (changes.status && changes.status !== before.status) {
    logActivity('customer', id, `Customer "${updated.name}" marked ${changes.status}.`)
  }
  return updated
}

/** Deletes a customer and everything that belongs to them. */
export function deleteCustomer(id) {
  const customer = getById('customers', id)
  if (!customer) return
  removeWhere('deals', (d) => d.customerId === id)
  removeWhere('tasks', (t) => t.customerId === id)
  removeWhere('notes', (n) => n.customerId === id)
  removeWhere('customers', (c) => c.id === id)
  logActivity('customer', id, `Customer "${customer.name}" deleted.`)
}

export function customerDependents(id) {
  return {
    deals: getAll('deals').filter((d) => d.customerId === id).length,
    tasks: getAll('tasks').filter((t) => t.customerId === id).length,
    notes: getAll('notes').filter((n) => n.customerId === id).length,
  }
}

// --- deals ---

export function createDeal(data) {
  const customer = getById('customers', data.customerId)
  const stage = data.stage ?? 'Qualified'
  const deal = insert('deals', {
    id: uid('d-'),
    customerId: data.customerId,
    title: data.title.trim(),
    value: Number(data.value),
    stage,
    owner: data.owner || customer?.owner || '',
    expectedClose: data.expectedClose || null,
    createdAt: now(),
    closedAt: CLOSED_STAGES.includes(stage) ? now() : null,
  })
  logActivity('deal', deal.id, `Deal "${deal.title}" created.`)
  // Winning a deal makes the customer active.
  if (customer && customer.status !== 'Active' && stage === 'Won') {
    updateCustomer(customer.id, { status: 'Active' })
  }
  return deal
}

export function updateDeal(id, changes) {
  const before = getById('deals', id)
  if (!before) return null
  const next = { ...changes }
  if ('value' in next) next.value = Number(next.value)
  if ('title' in next) next.title = next.title.trim()
  if (next.stage && next.stage !== before.stage) {
    next.closedAt = CLOSED_STAGES.includes(next.stage) ? now() : null
  }
  const updated = patch('deals', id, next)
  if (next.stage && next.stage !== before.stage) {
    const verb = CLOSED_STAGES.includes(next.stage) ? `closed as ${next.stage}` : `moved to ${next.stage}`
    logActivity('deal', id, `Deal "${updated.title}" ${verb}.`)
    if (next.stage === 'Won') {
      const customer = getById('customers', updated.customerId)
      if (customer && customer.status !== 'Active') updateCustomer(customer.id, { status: 'Active' })
    }
  }
  return updated
}

export function moveDeal(id, stage) {
  return updateDeal(id, { stage })
}

export function advanceDeal(id) {
  const deal = getById('deals', id)
  if (!deal || CLOSED_STAGES.includes(deal.stage)) return deal
  const next = STAGE_KEYS[STAGE_KEYS.indexOf(deal.stage) + 1]
  return updateDeal(id, { stage: next })
}

export function deleteDeal(id) {
  const deal = getById('deals', id)
  if (!deal) return
  removeWhere('deals', (d) => d.id === id)
  logActivity('deal', id, `Deal "${deal.title}" deleted.`)
}

// --- tasks ---

export function createTask({ customerId, title, dueDate }) {
  const task = insert('tasks', {
    id: uid('t-'),
    customerId: customerId || null,
    title: title.trim(),
    dueDate: dueDate || null,
    done: false,
    createdAt: now(),
  })
  return task
}

export function toggleTask(id) {
  const task = getById('tasks', id)
  if (!task) return null
  const updated = patch('tasks', id, { done: !task.done })
  if (updated.done) logActivity('task', id, `Task "${task.title}" completed.`)
  return updated
}

export function deleteTask(id) {
  removeWhere('tasks', (t) => t.id === id)
}

// --- notes ---

export function addNote(customerId, text) {
  const note = insert('notes', { id: uid('n-'), customerId, text: text.trim(), createdAt: now() })
  const customer = getById('customers', customerId)
  logActivity('note', customerId, `Note added to "${customer?.name ?? 'customer'}".`)
  return note
}

export function deleteNote(id) {
  removeWhere('notes', (n) => n.id === id)
}
