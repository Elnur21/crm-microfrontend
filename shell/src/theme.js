const KEY = 'crm_theme'

export function getStoredTheme() {
  return localStorage.getItem(KEY) || 'light'
}

export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme)
  localStorage.setItem(KEY, theme)
}
