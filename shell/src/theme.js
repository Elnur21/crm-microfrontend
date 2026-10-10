const KEY = 'crm_theme'
const media = typeof window !== 'undefined' ? window.matchMedia('(prefers-color-scheme: dark)') : null

/** 'light' | 'dark' | 'system' */
export function getStoredTheme() {
  try {
    return localStorage.getItem(KEY) || 'system'
  } catch {
    return 'system'
  }
}

function resolve(theme) {
  if (theme === 'system') return media?.matches ? 'dark' : 'light'
  return theme
}

// Remotes read the `data-theme` attribute on <html>, so setting it here themes
// every micro-frontend at once.
export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', resolve(theme))
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // ignore
  }
}

media?.addEventListener('change', () => {
  if (getStoredTheme() === 'system') applyTheme('system')
})
