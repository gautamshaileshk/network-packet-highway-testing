import { PROTOCOLS } from './Highway3D'

export default function StatsPanel({ stats }) {
  const { total = 0, perSec = 0, activeCount = 0, byProtocol = {}, topSrc = [] } = stats

  const maxCount = Math.max(1, ...Object.values(byProtocol))

  return (
    <aside className="stats-panel">
      {/* totals */}
      <section>
        <div className="stat-section-title">PACKETS CAPTURED</div>
        <div className="big-number">{total.toLocaleString()}</div>
        <div className="rate-row">
          <span className="rate-label">per second</span>
          <span className="rate-value">{perSec}</span>
        </div>
        <div className="rate-row">
          <span className="rate-label">on road</span>
          <span className="rate-value" style={{ color: 'var(--blue)' }}>{activeCount}</span>
        </div>
      </section>

      {/* protocol breakdown */}
      <section>
        <div className="stat-section-title">BY PROTOCOL</div>
        {Object.entries(PROTOCOLS).map(([name, cfg]) => {
          const count = byProtocol[name] || 0
          const pct   = Math.round((count / Math.max(total, 1)) * 100)
          return (
            <div className="proto-row" key={name}>
              <div className="proto-header">
                <span className="proto-name" style={{ color: cfg.color }}>{name}</span>
                <span className="proto-count">{count.toLocaleString()} ({pct}%)</span>
              </div>
              <div className="proto-bar-bg">
                <div
                  className="proto-bar-fill"
                  style={{
                    width:      `${(count / maxCount) * 100}%`,
                    background: cfg.color,
                    boxShadow:  `0 0 6px ${cfg.color}88`,
                  }}
                />
              </div>
            </div>
          )
        })}
      </section>

      {/* top sources */}
      {topSrc.length > 0 && (
        <section>
          <div className="stat-section-title">TOP SOURCES</div>
          {topSrc.map(([ip, cnt]) => (
            <div className="ip-row" key={ip}>
              <span className="ip-addr">{ip}</span>
              <span>{cnt}</span>
            </div>
          ))}
        </section>
      )}
    </aside>
  )
}
