import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorNote } from '../components/ui.jsx';

function AuthShell({ title, children, footer }) {
  return (
    <div className="wrap page" style={{ maxWidth: 460 }}>
      <div className="panel stack" style={{ '--gap': '20px', padding: 32 }}>
        <h1 style={{ fontSize: 30 }}>{title}</h1>
        {children}
      </div>
      <p className="small muted" style={{ textAlign: 'center', marginTop: 18 }}>{footer}</p>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await login(form.email, form.password);
      navigate(location.state?.from || (user.role === 'client' ? '/dashboard' : '/jobs'), { replace: true });
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  const fillDemo = (email) => setForm({ email, password: 'demo1234' });

  return (
    <AuthShell title="Log in" footer={<>New here? <Link to="/register">Create an account</Link></>}>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          <span>Email</span>
          <input className="input" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="field">
          <span>Password</span>
          <input className="input" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </label>
        <ErrorNote error={error} />
        <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
      </form>
      <div className="alert alert-info small">
        Demo accounts (password <b>demo1234</b>):{' '}
        <button className="btn-quiet" style={{ padding: 0, textDecoration: 'underline', color: 'inherit', cursor: 'pointer', background: 'none', border: 0 }} onClick={() => fillDemo('client@skillbridge.dev')}>client</button>{' '}
        or{' '}
        <button className="btn-quiet" style={{ padding: 0, textDecoration: 'underline', color: 'inherit', cursor: 'pointer', background: 'none', border: 0 }} onClick={() => fillDemo('freelancer@skillbridge.dev')}>freelancer</button>
      </div>
    </AuthShell>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: '', email: '', password: '', role: params.get('role') === 'client' ? 'client' : 'freelancer' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await register(form);
      navigate(user.role === 'freelancer' ? '/profile?welcome=1' : '/jobs/new');
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" footer={<>Already have one? <Link to="/login">Log in</Link></>}>
      <form className="stack" onSubmit={submit}>
        <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="small" style={{ fontWeight: 600, marginBottom: 8 }}>I want to</legend>
          <div className="grid-2" style={{ gap: 10 }}>
            {[
              ['freelancer', 'Find work'],
              ['client', 'Hire freelancers'],
            ].map(([value, label]) => (
              <label key={value} className="btn btn-ghost" style={form.role === value ? { borderColor: 'var(--ink)', background: 'var(--ink-soft)' } : undefined}>
                <input type="radio" name="role" value={value} checked={form.role === value} onChange={() => setForm({ ...form, role: value })} className="visually-hidden" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="field">
          <span>Full name</span>
          <input className="input" required minLength={2} autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="field">
          <span>Email</span>
          <input className="input" type="email" required autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </label>
        <label className="field">
          <span>Password</span>
          <input className="input" type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <small>At least 8 characters</small>
        </label>
        <ErrorNote error={error} />
        <button className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
