import { useLayoutEffect, useRef, useState } from 'react'

const DEFAULT_WIDTH = 600

// Draw at the container's real pixel width so text never scales with the chart.
function useWidth() {
  const ref = useRef(null)
  const [width, setWidth] = useState(DEFAULT_WIDTH)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const update = () => el.clientWidth && setWidth(el.clientWidth)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width]
}
const PAD = { top: 16, right: 8, bottom: 28, left: 52 }

function niceMax(value) {
  if (value <= 0) return 1
  const exp = 10 ** Math.floor(Math.log10(value))
  const step = [1, 2, 2.5, 5, 10].find((s) => s * exp * 4 >= value) * exp
  return step * 4
}

// Column with a 4px rounded data-end, square at the baseline.
function columnPath(x, y, w, h, r = 4) {
  if (h <= 0) return ''
  const rr = Math.min(r, w / 2, h)
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`
}

/**
 * Grouped column chart in inline SVG.
 * data: [{ label, values: number[] }], series: [{ name, color }] (color = CSS var).
 */
export default function ColumnChart({
  data,
  series,
  format = String,
  formatTick = format,
  height = 240,
  title,
  showAxis = true,
  showTable = true,
}) {
  const [hover, setHover] = useState(null)
  const [plotRef, W] = useWidth()
  const pad = showAxis ? PAD : { top: 8, right: 4, bottom: 18, left: 4 }
  const innerW = W - pad.left - pad.right
  const innerH = height - pad.top - pad.bottom
  const max = niceMax(Math.max(0, ...data.flatMap((d) => d.values)))
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max)
  const band = innerW / Math.max(1, data.length)
  const gap = 2
  const colW = Math.min(36, (band * 0.7 - gap * (series.length - 1)) / series.length)
  const groupW = colW * series.length + gap * (series.length - 1)
  const y = (v) => pad.top + innerH - (v / max) * innerH

  return (
    <figure className="ui-chart">
      <div className="ui-chart-plot" ref={plotRef}>
        <svg viewBox={`0 0 ${W} ${height}`} width={W} height={height} role="img" aria-label={title}>
          {title && <title>{title}</title>}
          {showAxis &&
            ticks.map((t) => (
              <g key={t}>
                <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} className="ui-chart-grid" />
                <text x={pad.left - 8} y={y(t)} dy="0.32em" textAnchor="end" className="ui-chart-tick">
                  {formatTick(t)}
                </text>
              </g>
            ))}
          {!showAxis && (
            <line x1={pad.left} x2={W - pad.right} y1={y(0)} y2={y(0)} className="ui-chart-grid" />
          )}
          {data.map((d, i) => {
            const x0 = pad.left + band * i + (band - groupW) / 2
            return (
              <g key={d.label} className={hover === i ? 'ui-is-hover' : hover != null ? 'ui-is-dim' : ''}>
                {d.values.map((v, s) => (
                  <path
                    key={series[s].name}
                    d={columnPath(x0 + s * (colW + gap), y(v), colW, y(0) - y(v))}
                    style={{ fill: series[s].color }}
                    className="ui-chart-mark"
                  />
                ))}
                <text x={pad.left + band * i + band / 2} y={height - 8} textAnchor="middle" className="ui-chart-tick">
                  {d.label}
                </text>
                <rect
                  x={pad.left + band * i}
                  y={pad.top}
                  width={band}
                  height={innerH}
                  className="ui-chart-hit"
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                />
              </g>
            )
          })}
        </svg>
        {hover != null && (
          <div
            className="ui-chart-tooltip"
            style={{ left: `${((pad.left + band * hover + band / 2) / W) * 100}%` }}
            role="status"
          >
            <div className="ui-chart-tooltip-title">{data[hover].label}</div>
            {series.map((s, si) => (
              <div key={s.name} className="ui-chart-tooltip-row">
                <span className="ui-chart-swatch" style={{ background: s.color }} />
                <span>{s.name}</span>
                <strong>{format(data[hover].values[si])}</strong>
              </div>
            ))}
          </div>
        )}
      </div>
      {series.length > 1 && (
        <figcaption className="ui-chart-legend">
          {series.map((s) => (
            <span key={s.name}>
              <span className="ui-chart-swatch" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </figcaption>
      )}
      {showTable && (
        <details className="ui-chart-table">
          <summary>View as table</summary>
          <table>
            <thead>
              <tr>
                <th>Period</th>
                {series.map((s) => (
                  <th key={s.name} className="num">{s.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.label}>
                  <td>{d.label}</td>
                  {d.values.map((v, i) => (
                    <td key={series[i].name} className="num">{format(v)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </figure>
  )
}
