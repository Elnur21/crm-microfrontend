import { useEffect, useRef } from 'react'

export default function useClickOutside(ref, onOutside) {
  const handler = useRef(onOutside)
  handler.current = onOutside

  useEffect(() => {
    function onDown(e) {
      if (ref.current && !ref.current.contains(e.target)) handler.current()
    }
    function onKey(e) {
      if (e.key === 'Escape') handler.current()
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [ref])
}
