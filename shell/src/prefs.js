import { useSyncExternalStore } from 'react'

export const NOTIFICATION_PREFS = [
  { key: 'stageChanges', label: 'Deal & customer updates', desc: 'Show stage and status changes in the notifications feed.', defaultOn: true },
  { key: 'dueTasks', label: 'Due tasks', desc: 'Show tasks that are due today or overdue.', defaultOn: true },
  { key: 'weeklySummary', label: 'Weekly summary', desc: 'Email a weekly pipeline summary (mock).', defaultOn: false },
]

const KEY = 'crm:ui:notification-prefs'
const DEFAULTS = Object.fromEntries(NOTIFICATION_PREFS.map((p) => [p.key, p.defaultOn]))
const listeners = new Set()

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }
  } catch {
    return { ...DEFAULTS }
  }
}

let current = load()

function setPrefs(update) {
  current = typeof update === 'function' ? update(current) : update
  try {
    localStorage.setItem(KEY, JSON.stringify(current))
  } catch {
    // ignore
  }
  listeners.forEach((l) => l())
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Shared across the shell (Settings page and notifications bell stay in sync). */
export function usePrefs() {
  const prefs = useSyncExternalStore(subscribe, () => current)
  return [prefs, setPrefs]
}
