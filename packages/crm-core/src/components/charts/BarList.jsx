/**
 * Horizontal bar list (one bar per row, shared baseline on the left).
 * rows: [{ key, label, value, display, detail?, color?, onClick? }]
 */
export default function BarList({ rows, label }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="ui-barlist" aria-label={label}>
      {rows.map((r) => {
        const content = (
          <>
            <span className="ui-barlist-label">{r.label}</span>
            <span className="ui-barlist-track">
              <span
                className="ui-barlist-fill"
                style={{ width: `${(r.value / max) * 100}%`, background: r.color }}
              />
            </span>
            <span className="ui-barlist-value">
              {r.display}
              {r.detail && <span className="muted small"> · {r.detail}</span>}
            </span>
          </>
        )
        return (
          <li key={r.key} title={`${r.label}: ${r.display}${r.detail ? ` (${r.detail})` : ''}`}>
            {r.onClick ? (
              <button type="button" className="ui-barlist-row" onClick={r.onClick}>
                {content}
              </button>
            ) : (
              <div className="ui-barlist-row">{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
