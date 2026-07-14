import { STATS, DEALS_BY_STAGE, RECENT_ACTIVITY } from './constants/dashboard'

export default function DashboardApp() {
  const maxCount = Math.max(...DEALS_BY_STAGE.map((s) => s.count))

  return (
    <div>
      <h2>Dashboard</h2>

      <div className="stat-grid">
        {STATS.map((s) => (
          <div className="card stat-card" key={s.key}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-delta">{s.delta}</div>
          </div>
        ))}
      </div>

      <div className="dashboard-columns">
        <div className="card panel">
          <h3>Deals by stage</h3>
          {DEALS_BY_STAGE.map((s) => (
            <div className="stage-bar-row" key={s.stage}>
              <span className="stage-bar-label">{s.stage}</span>
              <div className="stage-bar-track">
                <div
                  className="stage-bar-fill"
                  style={{ width: `${(s.count / maxCount) * 100}%` }}
                />
              </div>
              <span className="stage-bar-count">{s.count}</span>
            </div>
          ))}
        </div>

        <div className="card panel">
          <h3>Recent activity</h3>
          <ul className="activity-list">
            {RECENT_ACTIVITY.map((a) => (
              <li key={a.id}>
                <span>{a.text}</span>
                <span className="activity-time">{a.time}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
