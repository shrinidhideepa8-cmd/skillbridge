import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { LEVEL_LABEL, rupees, timeAgo } from '../lib/format.js';
import { Empty, ErrorNote, SkillChips, Spinner, useLoad } from '../components/ui.jsx';
import { Ledger, ScoreChip } from '../components/SkillMatch.jsx';

export default function Jobs() {
  const { user } = useAuth();
  const isFreelancer = user?.role === 'freelancer';
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const category = params.get('category') || '';
  const sort = params.get('sort') || (isFreelancer ? 'match' : 'newest');

  const set = (k, v) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    setParams(next, { replace: true });
  };

  // debounce search typing
  useEffect(() => {
    const t = setTimeout(() => q !== (params.get('q') || '') && set('q', q), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const cats = useLoad(() => api('/jobs/categories'), []);
  const { data, error, loading } = useLoad(
    () => api('/jobs', { params: { q: params.get('q'), category, sort } }),
    [params.toString(), user?.id],
  );

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Open jobs</h1>
        <p>
          {isFreelancer
            ? 'Sorted by how well each job fits your profile. Open one to see exactly why.'
            : 'Log in as a freelancer to see your personal match score on every job.'}
        </p>
      </div>

      <div className="with-sidebar">
        <aside className="filters">
          <label className="field">
            <span>Search</span>
            <input className="input" type="search" placeholder="Title or keyword" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <div>
            <h4>Category</h4>
            <div className="radio-list">
              <button aria-pressed={!category} onClick={() => set('category', '')}>All categories</button>
              {cats.data?.categories.map((c) => (
                <button key={c.category} aria-pressed={category === c.category} onClick={() => set('category', c.category)}>
                  {c.category} <span className="num">{c.n}</span>
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            <span>Sort by</span>
            <select className="select" value={sort} onChange={(e) => set('sort', e.target.value)}>
              {isFreelancer && <option value="match">Best match for me</option>}
              <option value="newest">Newest</option>
              <option value="budget">Highest budget</option>
            </select>
          </label>
        </aside>

        <section aria-live="polite">
          <ErrorNote error={error} />
          {loading && !data ? (
            <Spinner />
          ) : data?.jobs.length === 0 ? (
            <div className="list">
              <Empty title="No jobs match these filters">Try a different keyword or clear the category.</Empty>
            </div>
          ) : (
            <div className="list">
              {data?.jobs.map((job) => (
                <Link to={`/jobs/${job.id}`} className="list-row" key={job.id}>
                  <div>
                    <h3>{job.title}</h3>
                    <div className="meta">
                      <span>{job.client_name}</span>
                      <span className="num">{rupees(job.budget_min)}–{rupees(job.budget_max).slice(1)}/hr</span>
                      <span>{LEVEL_LABEL[job.experience_level]}</span>
                      <span>{job.hours_per_week} hrs/week</span>
                      <span>{timeAgo(job.created_at)}</span>
                    </div>
                    <SkillChips skills={job.skills} />
                  </div>
                  <div className="aside">
                    {job.match ? (
                      <>
                        <ScoreChip match={job.match} />
                        <Ledger breakdown={job.match.breakdown} />
                      </>
                    ) : (
                      <span className="small muted num">{job.proposal_count} proposal{job.proposal_count === 1 ? '' : 's'}</span>
                    )}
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
