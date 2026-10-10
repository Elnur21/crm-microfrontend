import { Suspense, lazy, useCallback, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import RemoteBoundary from './RemoteBoundary'

function RemoteSkeleton() {
  return (
    <div className="shell-skeleton" aria-busy="true" aria-label="Loading">
      <div className="shell-skeleton-line w40" />
      <div className="shell-skeleton-grid">
        <div className="shell-skeleton-block" />
        <div className="shell-skeleton-block" />
        <div className="shell-skeleton-block" />
      </div>
      <div className="shell-skeleton-block tall" />
    </div>
  )
}

// One lazy component per remote (and per retry), kept across navigations so
// revisiting a page does not flash the loading skeleton again.
const lazyCache = new Map()
function getLazy(name, loader, attempt) {
  const key = `${name}#${attempt}`
  if (!lazyCache.has(key)) lazyCache.set(key, lazy(loader))
  return lazyCache.get(key)
}

/**
 * Renders a federated remote with the shell↔remote props contract:
 *   navigate(path)     – navigate anywhere in the shell
 *   query              – current URL search params as a plain object
 *   setQuery(object)   – replace the search params (deep-linkable UI state)
 */
export default function RemoteRoute({ name, label, loader }) {
  // Bumping `attempt` creates a fresh lazy() so Retry re-fetches the remote.
  const [attempt, setAttempt] = useState(0)
  const Remote = getLazy(name, loader, attempt)
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const query = useMemo(() => Object.fromEntries(params), [params])

  const setQuery = useCallback(
    (next) => {
      const clean = Object.fromEntries(
        Object.entries(next).filter(([, v]) => v != null && v !== ''),
      )
      setParams(clean, { replace: true })
    },
    [setParams],
  )

  return (
    <RemoteBoundary
      name={name}
      label={label}
      resetKey={location.pathname}
      onRetry={() => setAttempt((n) => n + 1)}
    >
      <Suspense fallback={<RemoteSkeleton />}>
        <Remote navigate={navigate} query={query} setQuery={setQuery} />
      </Suspense>
    </RemoteBoundary>
  )
}
