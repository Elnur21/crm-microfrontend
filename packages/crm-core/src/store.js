import { DATA_CHANGED, emit, eventTarget, on } from './events.js'
import { buildSeed } from './seed.js'

const PREFIX = 'crm:v1:'
const SEEDED_KEY = `${PREFIX}seeded`
export const COLLECTIONS = ['customers', 'deals', 'tasks', 'notes', 'activities']

// Snapshot cache: arrays are replaced (never mutated) so useSyncExternalStore
// can compare by reference.
const cache = new Map()
const listeners = new Set()
// Fallback when localStorage is unavailable (private mode, tests).
const memory = new Map()

function storage() {
  try {
    const s = globalThis.localStorage
    if (!s) return null
    const probe = `${PREFIX}probe`
    s.setItem(probe, '1')
    s.removeItem(probe)
    return s
  } catch {
    return null
  }
}

function rawGet(key) {
  const s = storage()
  if (!s) return memory.has(key) ? memory.get(key) : null
  try {
    return s.getItem(key)
  } catch {
    return null
  }
}

function rawSet(key, value) {
  const s = storage()
  if (!s) {
    memory.set(key, value)
    return
  }
  try {
    s.setItem(key, value)
  } catch (err) {
    console.warn('[crm] could not persist', key, err)
    memory.set(key, value)
  }
}

function rawRemove(key) {
  memory.delete(key)
  try {
    storage()?.removeItem(key)
  } catch {
    // ignore
  }
}

function ensureSeeded() {
  if (rawGet(SEEDED_KEY)) return
  const seed = buildSeed()
  for (const name of COLLECTIONS) rawSet(PREFIX + name, JSON.stringify(seed[name] ?? []))
  rawSet(SEEDED_KEY, new Date().toISOString())
}

export function getAll(name) {
  if (cache.has(name)) return cache.get(name)
  ensureSeeded()
  let data = []
  try {
    const parsed = JSON.parse(rawGet(PREFIX + name) ?? '[]')
    if (Array.isArray(parsed)) data = parsed
  } catch {
    console.warn(`[crm] corrupted "${name}" data, starting empty`)
  }
  cache.set(name, data)
  return data
}

export function getById(name, id) {
  return getAll(name).find((item) => item.id === id) ?? null
}

export function setAll(name, items) {
  cache.set(name, items)
  rawSet(PREFIX + name, JSON.stringify(items))
  emit(DATA_CHANGED, { name, source: instanceId })
  notifyLocal(name)
}

export function insert(name, item) {
  setAll(name, [item, ...getAll(name)])
  return item
}

export function patch(name, id, changes) {
  let updated = null
  setAll(
    name,
    getAll(name).map((item) => {
      if (item.id !== id) return item
      updated = { ...item, ...changes, updatedAt: new Date().toISOString() }
      return updated
    }),
  )
  return updated
}

export function removeWhere(name, predicate) {
  const before = getAll(name)
  const after = before.filter((item) => !predicate(item))
  if (after.length !== before.length) setAll(name, after)
  return before.length - after.length
}

export function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function notifyLocal(name) {
  for (const l of listeners) l(name)
}

/** Wipe everything and re-seed the demo data. */
export function resetData() {
  rawRemove(SEEDED_KEY)
  for (const name of COLLECTIONS) cache.delete(name)
  ensureSeeded()
  for (const name of COLLECTIONS) {
    emit(DATA_CHANGED, { name, source: instanceId })
    notifyLocal(name)
  }
}

export function exportData() {
  return Object.fromEntries(COLLECTIONS.map((n) => [n, getAll(n)]))
}

// --- keep this copy in sync with writes from other micro-frontends / tabs ---

const instanceId = Math.random().toString(36).slice(2)

on(DATA_CHANGED, (detail) => {
  if (!detail || detail.source === instanceId) return
  cache.delete(detail.name)
  notifyLocal(detail.name)
})

const target = eventTarget()
if (typeof window !== 'undefined' && target === window) {
  window.addEventListener('storage', (e) => {
    if (!e.key || !e.key.startsWith(PREFIX)) return
    const name = e.key.slice(PREFIX.length)
    if (!COLLECTIONS.includes(name)) return
    cache.delete(name)
    notifyLocal(name)
  })
}
