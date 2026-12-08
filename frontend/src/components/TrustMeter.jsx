export function TrustMeter({ trust, compact = false }) {
  if (compact) {
    return (
      <span className="row tiny" style={{ gap: 6 }} title={`Trust score ${trust.score}/100`}>
        <b className="num" style={{ color: 'var(--leaf)', fontSize: 15 }}>{trust.score}</b>
        <span className="muted">trust</span>
      </span>
    );
  }
  return (
    <div className="trust">
      <div className="trust-head">
        <span className="score">{trust.score}</span>
        <span className="muted small">/ 100</span>
        <span className="tier" style={{ marginLeft: 'auto' }}>{trust.tier}</span>
      </div>
      <div className="trust-rows">
        {trust.components.map((c) => (
          <div className="trust-row" key={c.key}>
            <span>{c.label}</span>
            <span className="num small">
              {c.points} <span className="faint">/ {c.max}</span>
            </span>
            <span className="bar">
              <i style={{ width: `${(c.points / c.max) * 100}%` }} />
            </span>
            <span className="detail">{c.detail}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
