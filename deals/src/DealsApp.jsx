import { useMemo, useState } from 'react'
import { DEALS, STAGES, STAGE_BADGE_CLASS } from './constants/deals'

export default function DealsApp() {
  const [deals, setDeals] = useState(DEALS)
  const [stageFilter, setStageFilter] = useState('All')
  const [sortDesc, setSortDesc] = useState(true)

  function advanceStage(id) {
    setDeals((prev) =>
      prev.map((d) => {
        if (d.id !== id) return d
        const next = STAGES[Math.min(STAGES.indexOf(d.stage) + 1, STAGES.length - 1)]
        return { ...d, stage: next }
      }),
    )
  }

  function removeDeal(id) {
    setDeals((prev) => prev.filter((d) => d.id !== id))
  }

  const filtered = useMemo(() => {
    const list = deals.filter((d) => stageFilter === 'All' || d.stage === stageFilter)
    return [...list].sort((a, b) => (sortDesc ? b.value - a.value : a.value - b.value))
  }, [deals, stageFilter, sortDesc])

  const total = deals.reduce((sum, d) => sum + d.value, 0)

  return (
    <div>
      <h2>Deals</h2>
      <p>Pipeline total: ${total.toLocaleString()}</p>

      <div className="toolbar">
        <select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
          <option value="All">All stages</option>
          {STAGES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <button className="btn" onClick={() => setSortDesc((v) => !v)}>
          Sort by value {sortDesc ? '↓' : '↑'}
        </button>
      </div>

      <div className="card">
        {filtered.length === 0 ? (
          <div className="empty-state">No deals match your filters.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Deal</th>
                <th>Value</th>
                <th>Stage</th>
                <th>Progress</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((d) => {
                const progress = ((STAGES.indexOf(d.stage) + 1) / STAGES.length) * 100
                const isDone = d.stage === 'Won' || d.stage === 'Lost'
                return (
                  <tr key={d.id}>
                    <td>{d.title}</td>
                    <td>${d.value.toLocaleString()}</td>
                    <td>
                      <span className={STAGE_BADGE_CLASS[d.stage]}>{d.stage}</span>
                    </td>
                    <td>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${progress}%` }} />
                      </div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {!isDone && (
                        <button className="btn" onClick={() => advanceStage(d.id)}>
                          Advance
                        </button>
                      )}
                      <button className="btn btn-danger" onClick={() => removeDeal(d.id)} style={{ marginLeft: 6 }}>
                        Remove
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
