import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { initials, skillLabel } from '../lib/format.js';

const AVATAR_COLORS = ['#1F2757', '#1F8A8A', '#7A5AF8', '#2F7D5B', '#9C4A1A', '#3B5BDB', '#A61E4D'];

export function Avatar({ name, id = 0, size = 40, online }) {
  const bg = AVATAR_COLORS[Number(id) % AVATAR_COLORS.length];
  return (
    <span className="avatar" style={{ width: size, height: size, background: bg, fontSize: size * 0.38 }} aria-hidden="true">
      {initials(name)}
      {online && <span className="online" />}
    </span>
  );
}

export function SealIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true">
      <path d="M10 1.5l2.1 1.6 2.6-.2.9 2.5 2.2 1.4-.8 2.5.8 2.5-2.2 1.4-.9 2.5-2.6-.2L10 18.5l-2.1-1.6-2.6.2-.9-2.5-2.2-1.4.8-2.5-.8-2.5 2.2-1.4.9-2.5 2.6.2z" fill="#F0A202" />
      <path d="M6.6 10.2l2.2 2.2 4.6-4.8" fill="none" stroke="#1F2757" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SkillChips({ skills = [], verified = [] }) {
  const v = new Set(verified);
  return (
    <div className="chips">
      {skills.map((s) => (
        <span key={s} className={`chip ${v.has(s) ? 'chip-verified' : ''}`} title={v.has(s) ? 'Verified by skill test' : undefined}>
          {v.has(s) && <span aria-hidden="true">✓</span>}
          {skillLabel(s)}
          {v.has(s) && <span className="visually-hidden">(verified)</span>}
        </span>
      ))}
    </div>
  );
}

export function Status({ value }) {
  const label = { open: 'Open', in_progress: 'In progress', completed: 'Completed', pending: 'Pending', accepted: 'Hired', declined: 'Not selected' }[value] || value;
  return <span className={`status status-${value}`}>{label}</span>;
}

export const Spinner = () => (
  <div className="center" role="status">
    <div className="spinner" />
    <span className="visually-hidden">Loading</span>
  </div>
);

export function Empty({ title, children, action }) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}

export function ErrorNote({ error }) {
  if (!error) return null;
  return (
    <div className="alert alert-error" role="alert">
      {error.message || String(error)}
    </div>
  );
}

export function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div className="toast" role="status">
      {message}
    </div>
  );
}

// Simple data-loading hook with refresh
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let alive = true;
    setState((s) => ({ ...s, loading: true }));
    fn()
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((error) => alive && setState({ data: null, error, loading: false }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  return { ...state, reload: () => setTick((t) => t + 1) };
}

export function PersonLink({ person, sub }) {
  return (
    <Link to={`/freelancers/${person.id}`} className="row" style={{ textDecoration: 'none' }}>
      <Avatar name={person.name} id={person.id} size={44} />
      <div>
        <div style={{ fontWeight: 600 }}>{person.name}</div>
        {sub && <div className="small muted">{sub}</div>}
      </div>
    </Link>
  );
}
