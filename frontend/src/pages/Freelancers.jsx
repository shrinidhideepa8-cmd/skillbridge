import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { rupees } from '../lib/format.js';
import { Avatar, Empty, ErrorNote, SkillChips, Spinner, useLoad } from '../components/ui.jsx';
import { TrustMeter } from '../components/TrustMeter.jsx';

export default function Freelancers() {
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [verified, setVerified] = useState(false);
  const [sort, setSort] = useState('trust');

  useEffect(() => {
    const t = setTimeout(() => setQuery(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const { data, error, loading } = useLoad(
    () => api('/freelancers', { params: { q: query, verified: verified ? 'true' : undefined, sort } }),
    [query, verified, sort],
  );

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Freelancers</h1>
        <p>Ranked by trust score by default. Gold skills were proven in a timed test.</p>
      </div>
      <div className="with-sidebar">
        <aside className="filters">
          <label className="field">
            <span>Search</span>
            <input className="input" type="search" placeholder="Name, headline or skill" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <label className="row small" style={{ cursor: 'pointer' }}>
            <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
            Only people with skill badges
          </label>
          <label className="field">
            <span>Sort by</span>
            <select className="select" value={sort} onChange={(e) => setSort(e.target.value)}>
              <option value="trust">Highest trust</option>
              <option value="rate_low">Lowest rate</option>
              <option value="rate_high">Highest rate</option>
              <option value="newest">Newest</option>
            </select>
          </label>
        </aside>
        <section aria-live="polite">
          <ErrorNote error={error} />
          {loading && !data ? (
            <Spinner />
          ) : !data?.freelancers.length ? (
            <div className="list"><Empty title="Nobody matches that search">Try a broader skill or turn off the badge filter.</Empty></div>
          ) : (
            <div className="list">
              {data.freelancers.map((f) => (
                <Link key={f.id} to={`/freelancers/${f.id}`} className="list-row">
                  <div className="row" style={{ alignItems: 'flex-start', gap: 16 }}>
                    <Avatar name={f.name} id={f.id} size={52} />
                    <div style={{ minWidth: 0 }}>
                      <h3>{f.name}</h3>
                      <div className="meta">
                        <span>{f.headline || 'Freelancer'}</span>
                        {f.location && <span>{f.location}</span>}
                        <span>{f.years_experience} yrs</span>
                        {f.avgRating && <span className="num">★ {f.avgRating} ({f.reviewCount})</span>}
                      </div>
                      <SkillChips skills={f.skills} verified={f.badges.map((b) => b.skill)} />
                    </div>
                  </div>
                  <div className="aside">
                    <span className="num" style={{ fontWeight: 600 }}>{rupees(f.hourly_rate)}/hr</span>
                    <span className="row" style={{ gap: 8 }}>
                      <TrustMeter trust={f.trust} compact />
                      <span className="tier">{f.trust.tier}</span>
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
