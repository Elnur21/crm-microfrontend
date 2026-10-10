import { useCallback, useEffect, useState } from 'react'
import { COLLECTIONS, Segmented, downloadFile, exportData, getAll, notify, resetData } from '@crm/core'
import { applyTheme, getStoredTheme } from '../theme'
import { NOTIFICATION_PREFS, usePrefs } from '../prefs'
import { REMOTES } from '../remotes/registry'

function Toggle({ checked, onChange, label }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={checked} onChange={onChange} aria-label={label} />
      <span className="switch-track" />
    </label>
  )
}

/** Pings every remote's remoteEntry.js and reports status + latency. */
function SystemStatus() {
  const [status, setStatus] = useState({})

  const check = useCallback(async () => {
    setStatus(Object.fromEntries(REMOTES.map((r) => [r.name, { state: 'checking' }])))
    await Promise.all(
      REMOTES.map(async (r) => {
        if (!r.url) return
        const started = performance.now()
        let result
        try {
          const res = await fetch(r.url, { method: 'GET', cache: 'no-store' })
          result = res.ok
            ? { state: 'up', ms: Math.round(performance.now() - started) }
            : { state: 'down', detail: `HTTP ${res.status}` }
        } catch {
          result = { state: 'down', detail: 'unreachable' }
        }
        setStatus((prev) => ({ ...prev, [r.name]: result }))
      }),
    )
  }, [])

  useEffect(() => {
    check()
  }, [check])

  return (
    <div className="card settings-section">
      <div className="settings-section-head">
        <h3>System status</h3>
        <button className="btn btn-sm" onClick={check}>Re-check</button>
      </div>
      <p className="settings-row-desc">Each page is a separately deployed micro-frontend loaded at runtime.</p>
      <table className="shell-status-table">
        <thead>
          <tr>
            <th>Micro-frontend</th>
            <th>Remote entry</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {REMOTES.map((r) => {
            const s = status[r.name] ?? {}
            return (
              <tr key={r.name}>
                <td>{r.label}</td>
                <td><code className="small">{r.url ?? '—'}</code></td>
                <td>
                  <span className={`shell-status shell-status-${s.state ?? 'checking'}`}>
                    {s.state === 'up' ? `Online · ${s.ms} ms` : s.state === 'down' ? `Offline (${s.detail})` : 'Checking…'}
                  </span>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function SettingsPage() {
  const [theme, setTheme] = useState(getStoredTheme)
  const [prefs, setPrefs] = usePrefs()

  function changeTheme(next) {
    applyTheme(next)
    setTheme(next)
  }

  function exportJson() {
    downloadFile(
      `crm-export-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(exportData(), null, 2),
      'application/json',
    )
  }

  function reset() {
    if (!window.confirm('Reset all customers, deals, tasks and notes to the demo data? Your changes will be lost.')) return
    resetData()
    notify('Demo data restored')
  }

  const counts = COLLECTIONS.map((name) => `${getAll(name).length} ${name}`).join(' · ')

  return (
    <div className="settings-page">
      <h2>Settings</h2>

      <div className="card settings-section">
        <h3>Appearance</h3>
        <div className="settings-row">
          <div>
            <div className="settings-row-label">Theme</div>
            <div className="settings-row-desc">Applies across every micro-frontend.</div>
          </div>
          <Segmented
            label="Theme"
            value={theme}
            onChange={changeTheme}
            options={[
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
              { value: 'system', label: 'System' },
            ]}
          />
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
            <Toggle
              label={p.label}
              checked={prefs[p.key]}
              onChange={() => setPrefs((prev) => ({ ...prev, [p.key]: !prev[p.key] }))}
            />
          </div>
        ))}
      </div>

      <div className="card settings-section">
        <h3>Data</h3>
        <p className="settings-row-desc">
          Data is stored in this browser's localStorage and shared by all micro-frontends. Currently: {counts}.
        </p>
        <div className="settings-row">
          <div>
            <div className="settings-row-label">Export everything</div>
            <div className="settings-row-desc">Download all CRM data as JSON.</div>
          </div>
          <button className="btn" onClick={exportJson}>Export JSON</button>
        </div>
        <div className="settings-row">
          <div>
            <div className="settings-row-label">Reset demo data</div>
            <div className="settings-row-desc">Discard your changes and restore the sample dataset.</div>
          </div>
          <button className="btn btn-danger" onClick={reset}>Reset</button>
        </div>
      </div>

      <SystemStatus />
    </div>
  )
}
