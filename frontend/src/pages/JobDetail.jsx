import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { LEVEL_LABEL, rupees, timeAgo } from '../lib/format.js';
import { Avatar, Empty, ErrorNote, SkillChips, Spinner, Status, Toast, useLoad } from '../components/ui.jsx';
import { Ledger, MatchExplainer, ScoreChip } from '../components/SkillMatch.jsx';
import { TrustMeter } from '../components/TrustMeter.jsx';

function ApplyForm({ job, onDone }) {
  const [form, setForm] = useState({ cover_letter: '', bid_rate: job.budget_max });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api(`/jobs/${job.id}/proposals`, { method: 'POST', body: { ...form, bid_rate: Number(form.bid_rate) } });
      onDone();
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };
  return (
    <form className="stack" onSubmit={submit}>
      <h2>Send a proposal</h2>
      <label className="field">
        <span>Your hourly rate (₹)</span>
        <input className="input num" type="number" min={100} max={20000} required value={form.bid_rate} onChange={(e) => setForm({ ...form, bid_rate: e.target.value })} />
        <small>Budget is {rupees(job.budget_min)}–{rupees(job.budget_max).slice(1)}. Your match score uses this rate.</small>
      </label>
      <label className="field">
        <span>Cover letter</span>
        <textarea className="textarea" required minLength={30} placeholder="What have you built that’s similar? How would you start?" value={form.cover_letter} onChange={(e) => setForm({ ...form, cover_letter: e.target.value })} />
      </label>
      <ErrorNote error={error} />
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Sending…' : 'Send proposal'}</button>
    </form>
  );
}

function ReviewForm({ job, onDone, whom }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    try {
      await api(`/jobs/${job.id}/reviews`, { method: 'POST', body: { rating, comment } });
      onDone();
    } catch (err) {
      setError(err);
    }
  };
  return (
    <form className="stack" onSubmit={submit}>
      <h2>Review {whom}</h2>
      <div className="row" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button type="button" key={n} role="radio" aria-checked={rating === n} onClick={() => setRating(n)} className="btn btn-quiet" style={{ fontSize: 26, padding: 2, color: n <= rating ? 'var(--marigold)' : 'var(--line-strong)' }} aria-label={`${n} star${n > 1 ? 's' : ''}`}>
            ★
          </button>
        ))}
      </div>
      <textarea className="textarea" style={{ minHeight: 80 }} placeholder="What was it like working together?" value={comment} onChange={(e) => setComment(e.target.value)} />
      <ErrorNote error={error} />
      <button className="btn btn-primary">Post review</button>
    </form>
  );
}

function Candidate({ p, job, onAction, busy }) {
  const [open, setOpen] = useState(false);
  const f = p.freelancer;
  return (
    <div className="list-row" style={{ gridTemplateColumns: '1fr', display: 'block' }}>
      <div className="spread">
        <Link to={`/freelancers/${f.id}`} className="row" style={{ textDecoration: 'none' }}>
          <Avatar name={f.name} id={f.id} size={44} />
          <div>
            <div style={{ fontWeight: 600 }}>{f.name}</div>
            <div className="small muted">{f.headline}</div>
          </div>
        </Link>
        <div className="row">
          <TrustMeter trust={f.trust} compact />
          <ScoreChip match={p.match} />
        </div>
      </div>
      <div style={{ margin: '12px 0' }}>
        <Ledger breakdown={p.match.breakdown} />
      </div>
      {p.cover_letter && <p className="small" style={{ whiteSpace: 'pre-line' }}>{p.cover_letter}</p>}
      <div className="spread" style={{ marginTop: 12 }}>
        <div className="row small muted">
          {p.bid_rate && <span className="num">Bid {rupees(p.bid_rate)}/hr</span>}
          {p.status && <Status value={p.status} />}
        </div>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn btn-quiet btn-sm" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? 'Hide breakdown' : 'Why this score?'}
          </button>
          <Link to={`/messages/${f.id}`} className="btn btn-ghost btn-sm">Message</Link>
          {p.status === 'pending' && job.status === 'open' && (
            <>
              <button className="btn btn-quiet btn-sm" disabled={busy} onClick={() => onAction(p.id, 'decline')}>Decline</button>
              <button className="btn btn-primary btn-sm" disabled={busy} onClick={() => onAction(p.id, 'accept')}>Hire</button>
            </>
          )}
        </div>
      </div>
      {open && (
        <div className="panel" style={{ marginTop: 14, background: '#fafbfd' }}>
          <MatchExplainer match={p.match} title="Score breakdown" />
        </div>
      )}
    </div>
  );
}

export default function JobDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [toast, setToast] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('proposals');
  const { data, error, loading, reload } = useLoad(() => api(`/jobs/${id}`), [id, user?.id]);
  const isOwner = data && user?.id === data.job.client_id;
  const matches = useLoad(() => (isOwner && tab === 'suggested' ? api(`/jobs/${id}/matches`) : Promise.resolve(null)), [isOwner, tab, id]);

  if (loading && !data) return <Spinner />;
  if (error) return <div className="wrap page"><ErrorNote error={error} /></div>;
  const { job, match, myProposal, proposals } = data;
  const isHired = user?.id === job.hired_freelancer_id;

  const act = async (proposalId, action) => {
    setBusy(true);
    try {
      await api(`/jobs/${job.id}/proposals/${proposalId}/${action}`, { method: 'POST' });
      setToast(action === 'accept' ? 'Hired. The job is now in progress.' : 'Proposal declined');
      reload();
    } catch (e) {
      setToast(e.message);
    } finally {
      setBusy(false);
    }
  };

  const complete = async () => {
    try {
      await api(`/jobs/${job.id}/complete`, { method: 'POST' });
      setToast('Job marked as completed');
      reload();
    } catch (e) {
      setToast(e.message);
    }
  };

  return (
    <div className="wrap page">
      <Link to="/jobs" className="small muted">Back to jobs</Link>
      <div className="detail-layout" style={{ marginTop: 16 }}>
        <div className="stack" style={{ '--gap': '24px' }}>
          <div className="panel stack">
            <div className="spread">
              <Status value={job.status} />
              <span className="small faint">Posted {timeAgo(job.created_at)}</span>
            </div>
            <h1 style={{ fontSize: 'clamp(26px, 3vw, 34px)' }}>{job.title}</h1>
            <div className="row small muted" style={{ flexWrap: 'wrap', gap: '4px 18px' }}>
              <span>{job.client_name}{job.client_location && `, ${job.client_location}`}</span>
              <span>{job.category}</span>
              <span className="num">{job.proposal_count} proposal{job.proposal_count === 1 ? '' : 's'}</span>
            </div>
            <dl className="grid-2" style={{ margin: '8px 0', gridTemplateColumns: 'repeat(3, 1fr)' }}>
              <div><dt className="tiny muted">Budget</dt><dd className="num" style={{ margin: 0, fontWeight: 600 }}>{rupees(job.budget_min)}–{rupees(job.budget_max).slice(1)}/hr</dd></div>
              <div><dt className="tiny muted">Level</dt><dd style={{ margin: 0, fontWeight: 600 }}>{LEVEL_LABEL[job.experience_level]}</dd></div>
              <div><dt className="tiny muted">Hours</dt><dd className="num" style={{ margin: 0, fontWeight: 600 }}>{job.hours_per_week}/week</dd></div>
            </dl>
            <p style={{ whiteSpace: 'pre-line', maxWidth: '68ch' }}>{job.description}</p>
            <SkillChips skills={job.skills} />
          </div>

          {isOwner && (
            <div className="stack">
              <div className="spread">
                <div className="row" role="tablist">
                  <button role="tab" aria-selected={tab === 'proposals'} className={`btn btn-sm ${tab === 'proposals' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('proposals')}>
                    Proposals ({proposals.length})
                  </button>
                  <button role="tab" aria-selected={tab === 'suggested'} className={`btn btn-sm ${tab === 'suggested' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('suggested')}>
                    Suggested freelancers
                  </button>
                </div>
                {job.status === 'in_progress' && <button className="btn btn-gold btn-sm" onClick={complete}>Mark as completed</button>}
              </div>
              <div className="list">
                {tab === 'proposals' &&
                  (proposals.length ? (
                    proposals.map((p) => <Candidate key={p.id} p={p} job={job} onAction={act} busy={busy} />)
                  ) : (
                    <Empty title="No proposals yet">Check the suggested freelancers tab and invite someone who fits.</Empty>
                  ))}
                {tab === 'suggested' &&
                  (matches.loading ? (
                    <Spinner />
                  ) : (
                    matches.data?.matches.map((m) => <Candidate key={m.freelancer.id} p={{ freelancer: m.freelancer, match: m.match }} job={job} />)
                  ))}
              </div>
            </div>
          )}
        </div>

        <aside className="stack sticky" style={{ '--gap': '20px' }}>
          {match && (
            <div className="panel">
              <MatchExplainer match={match} title="Your match" />
            </div>
          )}

          {user?.role === 'freelancer' && job.status === 'open' && !myProposal && (
            <div className="panel">
              <ApplyForm job={job} onDone={() => { setToast('Proposal sent'); reload(); }} />
            </div>
          )}
          {myProposal && (
            <div className="panel stack">
              <div className="spread">
                <h2>Your proposal</h2>
                <Status value={myProposal.status} />
              </div>
              <p className="small muted">Sent {timeAgo(myProposal.created_at)} at {rupees(myProposal.bid_rate)}/hr.</p>
              <Link to={`/messages/${job.client_id}`} className="btn btn-ghost">Message {job.client_name.split(' ')[0]}</Link>
            </div>
          )}
          {!user && (
            <div className="panel stack">
              <h2>See how well you fit</h2>
              <p className="small muted">Log in as a freelancer to get your SkillMatch score for this job and apply.</p>
              <button className="btn btn-primary" onClick={() => navigate('/login', { state: { from: `/jobs/${job.id}` } })}>Log in to apply</button>
            </div>
          )}
          {job.status === 'completed' && (isOwner || isHired) && (
            <div className="panel">
              <ReviewForm job={job} whom={isOwner ? 'the freelancer' : 'the client'} onDone={() => setToast('Review posted. Thanks!')} />
            </div>
          )}
        </aside>
      </div>
      <Toast message={toast} onDone={() => setToast('')} />
    </div>
  );
}
