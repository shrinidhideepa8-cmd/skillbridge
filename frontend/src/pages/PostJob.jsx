import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { ErrorNote } from '../components/ui.jsx';
import { SkillInput } from '../components/SkillInput.jsx';

const CATEGORIES = ['Web Development', 'Backend', 'Mobile', 'Design', 'Data', 'DevOps', 'Writing'];

export default function PostJob() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Web Development',
    skills: [],
    budget_min: 800,
    budget_max: 1500,
    experience_level: 'mid',
    hours_per_week: 20,
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { job } = await api('/jobs', {
        method: 'POST',
        body: { ...form, budget_min: Number(form.budget_min), budget_max: Number(form.budget_max), hours_per_week: Number(form.hours_per_week) },
      });
      navigate(`/jobs/${job.id}`);
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <div className="wrap page" style={{ maxWidth: 760 }}>
      <div className="page-head">
        <h1>Post a job</h1>
        <p>The more precise the skills, budget and hours, the better SkillMatch can rank candidates for you.</p>
      </div>
      <form className="panel stack" style={{ '--gap': '20px' }} onSubmit={submit}>
        <label className="field">
          <span>Job title</span>
          <input className="input" required minLength={8} placeholder="e.g. React developer for order dashboard" value={form.title} onChange={set('title')} />
        </label>
        <label className="field">
          <span>Description</span>
          <textarea className="textarea" required minLength={30} placeholder="What needs building, what exists already, and what done looks like" value={form.description} onChange={set('description')} />
        </label>
        <div className="grid-2">
          <label className="field">
            <span>Category</span>
            <select className="select" value={form.category} onChange={set('category')}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Experience level</span>
            <select className="select" value={form.experience_level} onChange={set('experience_level')}>
              <option value="entry">Entry level (0–2 yrs)</option>
              <option value="mid">Intermediate (2–5 yrs)</option>
              <option value="senior">Expert (5+ yrs)</option>
            </select>
          </label>
        </div>
        <div className="field">
          <span>Required skills</span>
          <SkillInput value={form.skills} onChange={(skills) => setForm({ ...form, skills })} />
          <small>Press Enter after each skill. Up to 12.</small>
        </div>
        <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
          <label className="field">
            <span>Min ₹/hr</span>
            <input className="input num" type="number" min={100} required value={form.budget_min} onChange={set('budget_min')} />
          </label>
          <label className="field">
            <span>Max ₹/hr</span>
            <input className="input num" type="number" min={100} required value={form.budget_max} onChange={set('budget_max')} />
          </label>
          <label className="field">
            <span>Hours / week</span>
            <input className="input num" type="number" min={1} max={60} required value={form.hours_per_week} onChange={set('hours_per_week')} />
          </label>
        </div>
        <ErrorNote error={error} />
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" disabled={busy || form.skills.length === 0}>{busy ? 'Publishing…' : 'Publish job'}</button>
        </div>
      </form>
    </div>
  );
}
