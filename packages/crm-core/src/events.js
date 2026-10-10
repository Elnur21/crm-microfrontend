// Cross-app messaging. Every micro-frontend bundles its own copy of @crm/core,
// so module-level state is NOT shared between them — window events are the
// contract that keeps them in sync inside one page.

export const DATA_CHANGED = 'crm:data-changed'
export const TOAST = 'crm:toast'

const fallbackTarget = typeof EventTarget !== 'undefined' ? new EventTarget() : null

export function eventTarget() {
  return typeof window !== 'undefined' ? window : fallbackTarget
}

export function emit(type, detail) {
  eventTarget()?.dispatchEvent(new CustomEvent(type, { detail }))
}

export function on(type, handler) {
  const target = eventTarget()
  if (!target) return () => {}
  const listener = (e) => handler(e.detail, e)
  target.addEventListener(type, listener)
  return () => target.removeEventListener(type, listener)
}

/** Show a toast. The shell renders them; standalone remotes fall back to console. */
export function notify(message, kind = 'success') {
  emit(TOAST, { message, kind, id: Math.random().toString(36).slice(2) })
  // The shell sets this flag when its <Toaster> mounts.
  if (typeof window === 'undefined' || !window.__CRM_TOASTER__) {
    console.info(`[crm] ${kind}: ${message}`)
  }
}
