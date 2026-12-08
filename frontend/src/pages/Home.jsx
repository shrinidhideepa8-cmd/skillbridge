import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { HERO_CANDIDATES, HERO_JOB } from '../lib/heroDemo.js';
import { FACTOR, skillLabel } from '../lib/format.js';
import { Avatar, SealIcon } from '../components/ui.jsx';
import { Ledger } from '../components/SkillMatch.jsx';
import './home.css';

function HeroDemo() {
  const [active, setActive] = useState(0);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShown(true), 250); // the one orchestrated moment: the bar fills on load
    return () => clearTimeout(t);
  }, []);
  const c = HERO_CANDIDATES[active];
  const breakdown = shown ? c.match.breakdown : c.match.breakdown.map((f) => ({ ...f, points: 0 }));

  return (
    <div className="demo" aria-label="SkillMatch example">
      <div className="demo-job">
        <span className="tiny muted">{HERO_JOB.client}</span>
        <h3>{HERO_JOB.title}</h3>
        <div className="demo-meta tiny muted">
          <span>{HERO_JOB.budget}</span>
          <span>{HERO_JOB.level}</span>
          <span>{HERO_JOB.hours} hrs/week</span>
        </div>
        <div className="chips">
          {HERO_JOB.skills.map((s) => (
            <span key={s} className="chip">{skillLabel(s)}</span>
          ))}
        </div>
      </div>

      <div className="demo-tabs" role="tablist" aria-label="Candidates">
        {HERO_CANDIDATES.map((x, i) => (
          <button key={x.name} role="tab" aria-selected={i === active} onClick={() => setActive(i)}>
            <Avatar name={x.name} id={i + 3} size={30} />
            <span>
              <b>{x.name.split(' ')[0]}</b>
              <span className="num">{x.match.score}</span>
            </span>
          </button>
        ))}
      </div>

      <div className="demo-result" role="tabpanel">
        <div className="spread">
          <div>
            <div style={{ fontWeight: 600 }}>{c.name}</div>
            <div className="tiny muted">{c.sub}</div>
          </div>
          <div className="row" style={{ alignItems: 'baseline', gap: 6 }}>
            <span className="score" style={{ fontSize: 44 }}>{shown ? c.match.score : 0}</span>
            <span className="tiny muted">/ 100</span>
          </div>
        </div>
        <Ledger breakdown={breakdown} large label={`${c.name}: ${c.match.score} of 100`} />
        <ul className="demo-legend">
          {c.match.breakdown.map((f) => (
            <li key={f.key}>
              <i style={{ background: FACTOR[f.key].color }} />
              {FACTOR[f.key].label} <b className="num">{f.points}</b>
            </li>
          ))}
        </ul>
        <ul className="highlights">
          {c.match.highlights.slice(0, 3).map((h, i) => (
            <li key={i}>
              <span className={`mark mark-${h.type}`} aria-hidden="true">{h.type === 'good' ? '✓' : h.type === 'bad' ? '!' : '~'}</span>
              {h.text}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default function Home() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/stats').then(setStats).catch(() => {});
  }, []);

  const tryDemo = async (role) => {
    setBusy(role);
    setErr('');
    try {
      await login(role === 'client' ? 'client@skillbridge.dev' : 'freelancer@skillbridge.dev', 'demo1234');
      navigate(role === 'client' ? '/dashboard' : '/jobs');
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <h1>Hire for proof, not&nbsp;promises.</h1>
            <p className="lede">
              SkillBridge scores every freelancer against your job and shows the working: verified skills, budget fit,
              experience, availability and trust, point by point.
            </p>
            <div className="row hero-ctas">
              <Link to={user?.role === 'client' ? '/jobs/new' : '/register?role=client'} className="btn btn-gold">
                Post a job
              </Link>
              <Link to="/jobs" className="btn btn-ghost hero-ghost">
                Find work
              </Link>
            </div>
            {!user && (
              <div className="demo-login">
                <span>Look around with a demo account:</span>
                <button className="btn btn-quiet" disabled={!!busy} onClick={() => tryDemo('client')}>
                  {busy === 'client' ? 'Signing in…' : 'I’m hiring'}
                </button>
                <button className="btn btn-quiet" disabled={!!busy} onClick={() => tryDemo('freelancer')}>
                  {busy === 'freelancer' ? 'Signing in…' : 'I’m a freelancer'}
                </button>
              </div>
            )}
            {err && <div className="alert alert-error" style={{ marginTop: 12 }}>{err}</div>}
          </div>
          <HeroDemo />
        </div>
      </section>

      <section className="wrap explain">
        <div className="explain-item">
          <div className="explain-text">
            <h2>A score you can read</h2>
            <p>
              Keyword search tells you a profile mentions React. SkillMatch tells you <em>how much</em> it fits: each
              factor has a fixed share of the 100 points, and every point comes with a reason. Clients see candidates
              ranked this way; freelancers see their score on every job before they apply.
            </p>
          </div>
          <ul className="weights">
            {[
              ['skills', 45, 'Verified skills count in full, claimed ones 60%, close neighbours (Next.js for React) partly'],
              ['budget', 20, 'Hourly rate against the job’s range'],
              ['experience', 15, 'Years against the level asked for'],
              ['availability', 10, 'Free hours per week against what’s needed'],
              ['trust', 10, 'The freelancer’s trust score, scaled'],
            ].map(([k, w, d]) => (
              <li key={k}>
                <span className="w-bar" style={{ width: `${w * 2}%`, background: FACTOR[k].color }} />
                <span className="w-label">
                  <b>{FACTOR[k].label}</b> <span className="num">{w} pts</span>
                </span>
                <span className="tiny muted">{d}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="explain-item">
          <div className="explain-text">
            <h2>Badges you earn, not type</h2>
            <p>
              Anyone can list ten skills. To get a badge, a freelancer passes a short timed test. Questions are drawn
              at random, answers never reach the browser, and the clock runs on the server. A verified skill then counts in
              full in every match, where a claimed one counts 60%.
            </p>
          </div>
          <div className="badge-wall">
            <span className="seal"><SealIcon /> React · Expert</span>
            <span className="seal"><SealIcon /> SQL · Advanced</span>
            <span className="seal"><SealIcon /> Python · Verified</span>
            <p className="tiny muted">5 questions · 2½ minutes · 60% to pass · retake after 12 hours</p>
          </div>
        </div>

        <div className="explain-item">
          <div className="explain-text">
            <h2>Trust that shows its sources</h2>
            <p>
              One five-star review shouldn’t outrank forty great ones. The trust score blends reviews (with a
              Bayesian average), verified skills, finished jobs, how quickly someone replies in chat, and profile
              completeness, and lists exactly where each point came from.
            </p>
          </div>
          <div className="trust-sample">
            {[
              ['Client reviews', 30.4, 35],
              ['Verified skills', 16.2, 25],
              ['Track record', 5, 20],
              ['Responsiveness', 10, 10],
              ['Profile completeness', 10, 10],
            ].map(([l, p, m]) => (
              <div className="trust-row" key={l}>
                <span>{l}</span>
                <span className="num small">{p} <span className="faint">/ {m}</span></span>
                <span className="bar"><i style={{ width: `${(p / m) * 100}%` }} /></span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {stats && (
        <section className="wrap stats-line">
          <p>
            Right now: <b className="num">{stats.open_jobs}</b> open jobs, <b className="num">{stats.freelancers}</b>{' '}
            freelancers, <b className="num">{stats.badges}</b> skill badges earned and{' '}
            <b className="num">{stats.completed_jobs}</b> projects finished.
          </p>
          <Link to="/jobs" className="btn btn-primary">Browse open jobs</Link>
        </section>
      )}
    </>
  );
}
