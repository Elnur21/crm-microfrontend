import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { getAll, subscribe } from './store.js'

/** Live view of a collection; re-renders when any micro-frontend writes to it. */
export function useCollection(name) {
  const sub = useCallback(
    (onChange) =>
      subscribe((changed) => {
        if (changed === name) onChange()
      }),
    [name],
  )
  return useSyncExternalStore(sub, () => getAll(name))
}

export const useCustomers = () => useCollection('customers')
export const useDeals = () => useCollection('deals')
export const useTasks = () => useCollection('tasks')
export const useNotes = () => useCollection('notes')
export const useActivities = () => useCollection('activities')

export function useCustomerMap() {
  const customers = useCustomers()
  return useMemo(() => Object.fromEntries(customers.map((c) => [c.id, c])), [customers])
}

/** useState that survives reloads (per-viewer UI prefs such as view mode or filters). */
export function usePersistentState(key, initial) {
  const storageKey = `crm:ui:${key}`
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(storageKey)
      if (raw == null) return initial
      const stored = JSON.parse(raw)
      // Merge plain objects so keys added to `initial` later still get defaults.
      const isPlain = (v) => v && typeof v === 'object' && !Array.isArray(v)
      return isPlain(initial) && isPlain(stored) ? { ...initial, ...stored } : stored
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(value))
    } catch {
      // storage unavailable — keep in memory only
    }
  }, [storageKey, value])
  return [value, setValue]
}

export function useDebounced(value, delay = 200) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

/**
 * Routing props for running a remote on its own (outside the shell).
 * Inside the shell, the same { navigate, query, setQuery } props are provided
 * by react-router — see shell/src/components/RemoteRoute.jsx.
 */
const readQuery = () => Object.fromEntries(new URLSearchParams(window.location.search))

export function useStandaloneRouting() {
  const [query, setQueryState] = useState(readQuery)

  useEffect(() => {
    const onPop = () => setQueryState(readQuery())
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  const setQuery = useCallback((next) => {
    const params = new URLSearchParams()
    for (const [k, v] of Object.entries(next)) if (v != null && v !== '') params.set(k, v)
    const qs = params.toString()
    window.history.replaceState(null, '', `${window.location.pathname}${qs ? `?${qs}` : ''}`)
    setQueryState(Object.fromEntries(params))
  }, [])

  const navigate = useCallback((path) => {
    console.info(`[standalone] navigate("${path}") — handled by the shell when embedded`)
  }, [])

  return { navigate, query, setQuery }
}
