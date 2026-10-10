import { useEffect, useState } from 'react'
import { TOAST, on } from '@crm/core'

const TIMEOUT_MS = 3500

/** Renders toasts sent by any micro-frontend via notify() from @crm/core. */
export default function Toaster() {
  const [toasts, setToasts] = useState([])

  useEffect(() => {
    window.__CRM_TOASTER__ = true
    const off = on(TOAST, (toast) => {
      setToasts((prev) => [...prev.slice(-3), toast])
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== toast.id)), TIMEOUT_MS)
    })
    return () => {
      window.__CRM_TOASTER__ = false
      off()
    }
  }, [])

  return (
    <div className="shell-toasts" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`shell-toast shell-toast-${t.kind}`}>
          <span>{t.kind === 'error' ? '⚠' : '✓'}</span>
          <span>{t.message}</span>
          <button
            className="shell-toast-close"
            aria-label="Dismiss"
            onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
          >
            ×
          </button>
        </div>
      ))}
    </div>
  )
}
