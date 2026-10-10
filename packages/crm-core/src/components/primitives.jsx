export function Field({ label, error, children, hint }) {
  return (
    <label className={`ui-field${error ? ' has-error' : ''}`}>
      <span className="ui-field-label">{label}</span>
      {children}
      {error ? <span className="ui-field-error">{error}</span> : hint && <span className="ui-field-hint">{hint}</span>}
    </label>
  )
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty-state">
      {title && <div className="empty-state-title">{title}</div>}
      {children && <div>{children}</div>}
      {action && <div style={{ marginTop: 12 }}>{action}</div>}
    </div>
  )
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="ui-page-header">
      <div>
        <h2>{title}</h2>
        {subtitle && <p className="ui-page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="ui-page-actions">{actions}</div>}
    </div>
  )
}

export function StatCard({ label, value, hint, tone }) {
  return (
    <div className="card ui-stat">
      <div className="ui-stat-label">{label}</div>
      <div className="ui-stat-value">{value}</div>
      {hint && <div className={`ui-stat-hint${tone ? ` tone-${tone}` : ''}`}>{hint}</div>}
    </div>
  )
}

export function Segmented({ value, onChange, options, label }) {
  return (
    <div className="ui-segmented" role="group" aria-label={label}>
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: o } : o
        return (
          <button
            key={opt.value}
            type="button"
            className={value === opt.value ? 'active' : ''}
            aria-pressed={value === opt.value}
            onClick={() => onChange(opt.value)}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

export function Avatar({ name, size }) {
  const text = (name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
  return <span className={`ui-avatar${size === 'lg' ? ' ui-avatar-lg' : ''}`}>{text}</span>
}
