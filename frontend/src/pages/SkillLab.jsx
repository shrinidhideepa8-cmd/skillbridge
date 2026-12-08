import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorNote, SealIcon, Spinner, useLoad } from '../components/ui.jsx';

function Quiz({ attempt, onFinish }) {
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(attempt.timeLimitSec);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const submitted = useRef(false);

  const submit = async () => {
    if (submitted.current) return;
    submitted.current = true;
    setBusy(true);
    try {
      const result = await api(`/assessments/attempts/${attempt.attemptId}/submit`, { method: 'POST', body: { answers } });
      onFinish(result);
    } catch (e) {
      setError(e);
      setBusy(false);
    }
  };

  useEffect(() => {
    const t = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (left === 0) submit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  const q = attempt.questions[index];
  const last = index === attempt.questions.length - 1;
  const mins = Math.floor(left / 60);
  const secs = String(left % 60).padStart(2, '0');

  return (
    <div className="panel stack" style={{ '--gap': '20px', maxWidth: 680 }}>
      <div className="spread">
        <span className="small muted">Question {index + 1} of {attempt.questions.length}</span>
        <span className="num" style={{ fontWeight: 600, color: left < 30 ? 'var(--crimson)' : 'var(--ink)' }} aria-live="off">
          {mins}:{secs} left
        </span>
      </div>
      <div className="ledger" style={{ height: 6 }}>
        <span className="ledger-seg" style={{ width: `${((index + 1) / attempt.questions.length) * 100}%`, background: 'var(--ink)' }} />
      </div>
      <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
        <legend style={{ fontFamily: 'var(--display)', fontSize: 22, fontWeight: 700, marginBottom: 16, lineHeight: 1.3 }}>{q.q}</legend>
        <div className="stack" style={{ '--gap': '8px' }}>
          {q.options.map((opt, i) => (
            <label key={i} className="btn btn-ghost" style={{ justifyContent: 'flex-start', whiteSpace: 'normal', textAlign: 'left', fontWeight: 500, ...(answers[q.id] === i ? { borderColor: 'var(--ink)', background: 'var(--ink-soft)' } : {}) }}>
              <input type="radio" name={q.id} checked={answers[q.id] === i} onChange={() => setAnswers({ ...answers, [q.id]: i })} />
              <code style={{ fontFamily: 'inherit' }}>{opt}</code>
            </label>
          ))}
        </div>
      </fieldset>
      <ErrorNote error={error} />
      <div className="spread">
        <button className="btn btn-quiet" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</button>
        {last ? (
          <button className="btn btn-primary" disabled={busy} onClick={submit}>{busy ? 'Grading…' : 'Submit answers'}</button>
        ) : (
          <button className="btn btn-primary" onClick={() => setIndex(index + 1)}>Next question</button>
        )}
      </div>
    </div>
  );
}

function Result({ result, label, onBack }) {
  return (
    <div className="panel stack" style={{ '--gap': '16px', maxWidth: 560, textAlign: 'center', padding: 40 }}>
      <div className="score" style={{ fontSize: 72, color: result.passed ? 'var(--leaf)' : 'var(--crimson)' }}>{result.score}%</div>
      <h2>{result.late ? 'Time ran out' : result.passed ? `You earned the ${label} badge` : 'Not this time'}</h2>
      <p className="muted">
        {result.correct} of {result.total} correct in {result.elapsedSec}s.{' '}
        {result.passed
          ? `Level: ${result.level}. It now counts in full in every SkillMatch score.`
          : 'You need 60% to pass. You can try again in 12 hours.'}
      </p>
      {result.passed && (
        <div className="row" style={{ justifyContent: 'center' }}>
          <span className="seal"><SealIcon /> {label}, {result.level}</span>
        </div>
      )}
      <div className="row" style={{ justifyContent: 'center' }}>
        <button className="btn btn-ghost" onClick={onBack}>Back to tests</button>
        <Link className="btn btn-primary" to="/jobs">See updated matches</Link>
      </div>
    </div>
  );
}

export default function SkillLab() {
  const { user } = useAuth();
  const { data, error, loading, reload } = useLoad(() => api('/assessments'), []);
  const [attempt, setAttempt] = useState(null);
  const [result, setResult] = useState(null);
  const [startError, setStartError] = useState(null);

  const start = async (t) => {
    setStartError(null);
    try {
      const a = await api(`/assessments/${encodeURIComponent(t.skill)}/start`, { method: 'POST' });
      setAttempt({ ...a, label: t.label });
    } catch (e) {
      setStartError(e);
    }
  };

  if (attempt && !result) return <div className="wrap page"><Quiz attempt={attempt} onFinish={setResult} /></div>;
  if (result) {
    return (
      <div className="wrap page">
        <Result result={result} label={attempt.label} onBack={() => { setAttempt(null); setResult(null); reload(); }} />
      </div>
    );
  }

  return (
    <div className="wrap page">
      <div className="page-head">
        <h1>Skill tests</h1>
        <p>
          Five questions, two and a half minutes. Pass with 60% or more to earn a badge. Badges count in full in SkillMatch
          (claimed skills count 60%) and add to your trust score.
        </p>
      </div>
      <ErrorNote error={error || startError} />
      {loading && !data ? (
        <Spinner />
      ) : (
        <div className="list">
          {data?.tests.map((t) => {
            const onProfile = user.skills?.includes(t.skill);
            return (
              <div className="list-row" key={t.skill} style={{ alignItems: 'center' }}>
                <div>
                  <h3>{t.label}</h3>
                  <div className="meta" style={{ marginBottom: 0 }}>
                    {t.badge ? (
                      <span className="seal" style={{ padding: '3px 10px 3px 6px' }}><SealIcon /> {t.badge.level}, {t.badge.score}%</span>
                    ) : t.lastScore != null ? (
                      <span>Last attempt {t.lastScore}%</span>
                    ) : (
                      <span>{onProfile ? 'On your profile, not verified yet' : 'Not attempted'}</span>
                    )}
                  </div>
                </div>
                <div className="aside" style={{ justifyContent: 'center' }}>
                  {t.retryAt ? (
                    <span className="small muted">Retake after {new Date(t.retryAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</span>
                  ) : t.badge?.score === 100 ? (
                    <span className="small muted">Top score</span>
                  ) : (
                    <button className="btn btn-primary btn-sm" onClick={() => start(t)}>{t.badge ? 'Retake to improve' : 'Start test'}</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
