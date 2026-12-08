import { FACTOR } from '../lib/format.js';

// The signature visual: a stacked bar where each factor's points add up to the score.
export function Ledger({ breakdown, large = false, label }) {
  const total = Math.round(breakdown.reduce((s, f) => s + f.points, 0));
  return (
    <div
      className={`ledger ${large ? 'ledger-lg' : ''}`}
      role="img"
      aria-label={label || `Match ${total} of 100: ` + breakdown.map((f) => `${FACTOR[f.key].label} ${f.points}`).join(', ')}
    >
      {breakdown.map((f) => (
        <span key={f.key} className="ledger-seg" style={{ width: `${f.points}%`, background: FACTOR[f.key].color }} />
      ))}
    </div>
  );
}

export function ScoreChip({ match }) {
  return (
    <div className="score-chip">
      <span className="score">{match.score}</span>
      <span>{match.verdict}</span>
    </div>
  );
}

const MARK = { good: '✓', bad: '!', info: '~' };

// Full "why this score" explanation
export function MatchExplainer({ match, title = 'Why this match' }) {
  return (
    <div className="stack" style={{ '--gap': '18px' }}>
      <div className="spread">
        <h2>{title}</h2>
        <div className="row" style={{ gap: 8, alignItems: 'baseline' }}>
          <span className="score" style={{ fontSize: 40 }}>{match.score}</span>
          <span className="muted small">/ 100</span>
        </div>
      </div>
      <Ledger breakdown={match.breakdown} large />
      <ul className="factors">
        {match.breakdown.map((f) => (
          <li className="factor" key={f.key}>
            <span className="sw" style={{ background: FACTOR[f.key].color }} />
            <b>{FACTOR[f.key].label}</b>
            <span className="pts">
              {f.points} <small>/ {f.weight}</small>
            </span>
            <span className="note muted">{f.note}</span>
          </li>
        ))}
      </ul>
      {(match.matched.length > 0 || match.partial.length > 0 || match.missing.length > 0) && (
        <div className="chips">
          {match.matched.map((m) => (
            <span key={m.skill} className={`chip ${m.verified ? 'chip-verified' : ''}`}>
              {m.verified ? '✓ ' : ''}
              {m.skill}
            </span>
          ))}
          {match.partial.map((p) => (
            <span key={p.skill} className="chip chip-partial" title={`Partial credit via ${p.via}`}>
              {p.skill} via {p.via}
            </span>
          ))}
          {match.missing.map((m) => (
            <span key={m} className="chip chip-missing">
              {m}
            </span>
          ))}
        </div>
      )}
      {match.highlights.length > 0 && (
        <ul className="highlights">
          {match.highlights.map((h, i) => (
            <li key={i}>
              <span className={`mark mark-${h.type}`} aria-hidden="true">
                {MARK[h.type]}
              </span>
              {h.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
