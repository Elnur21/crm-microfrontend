import { useEffect, useRef } from 'react'

// Open modals, innermost last — Escape only closes the topmost one.
const stack = []

/**
 * Accessible dialog. variant="drawer" slides in from the right.
 * Closes on Escape and backdrop click; focuses the first field on open.
 */
export default function Modal({ title, onClose, children, footer, variant = 'dialog', width }) {
  const panelRef = useRef(null)
  // Keep the latest onClose without re-running the mount effect (which would
  // steal focus on every parent render).
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const token = {}
    stack.push(token)
    function onKey(e) {
      if (e.key === 'Escape' && stack[stack.length - 1] === token) onCloseRef.current()
    }
    document.addEventListener('keydown', onKey)
    const previouslyFocused = document.activeElement
    const first = panelRef.current?.querySelector('input, select, textarea, button:not(.ui-modal-close)')
    first?.focus()
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      stack.splice(stack.indexOf(token), 1)
      document.body.style.overflow = prevOverflow
      previouslyFocused?.focus?.()
    }
  }, [])

  return (
    <div className="ui-modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={panelRef}
        className={`ui-modal ui-modal-${variant}`}
        role="dialog"
        aria-modal="true"
        aria-label={typeof title === 'string' ? title : undefined}
        style={width ? { width } : undefined}
      >
        <div className="ui-modal-header">
          <h3>{title}</h3>
          <button type="button" className="ui-modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="ui-modal-body">{children}</div>
        {footer && <div className="ui-modal-footer">{footer}</div>}
      </div>
    </div>
  )
}
