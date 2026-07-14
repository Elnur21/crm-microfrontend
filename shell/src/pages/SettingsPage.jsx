import { useState } from 'react'
import { applyTheme, getStoredTheme } from '../theme'

const NOTIFICATION_PREFS = [
  { key: 'newDeals', label: 'New deals', desc: 'Notify me when a deal is created.', defaultOn: true },
  { key: 'stageChanges', label: 'Stage changes', desc: 'Notify me when a deal or customer changes stage.', defaultOn: true },
  { key: 'weeklySummary', label: 'Weekly summary', desc: 'Send a weekly pipeline summary.', defaultOn: false },
]

function Toggle({ checked, onChange }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="switch-track" />
    </label>
  )
}

export default function SettingsPage() {
  const [isDark, setIsDark] = useState(getStoredTheme() === 'dark')
  const [prefs, setPrefs] = useState(() =>
    Object.fromEntries(NOTIFICATION_PREFS.map((p) => [p.key, p.defaultOn])),
  )

  function toggleTheme() {
    const next = isDark ? 'light' : 'dark'
    applyTheme(next)
    setIsDark(!isDark)
  }

  function togglePref(key) {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div>
      <h2>Settings</h2>

      <div className="card settings-section">
        <h3>Appearance</h3>
        <div className="settings-row">
          <div>
            <div className="settings-row-label">Dark mode</div>
            <div className="settings-row-desc">Applies across the whole app, including Customers and Deals.</div>
          </div>
          <Toggle checked={isDark} onChange={toggleTheme} />
        </div>
      </div>

      <div className="card settings-section">
        <h3>Notifications</h3>
        {NOTIFICATION_PREFS.map((p) => (
          <div className="settings-row" key={p.key}>
            <div>
              <div className="settings-row-label">{p.label}</div>
              <div className="settings-row-desc">{p.desc}</div>
            </div>
            <Toggle checked={prefs[p.key]} onChange={() => togglePref(p.key)} />
          </div>
        ))}
      </div>
    </div>
  )
}
