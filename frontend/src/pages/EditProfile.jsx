import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ErrorNote } from '../components/ui.jsx';
import { SkillInput } from '../components/SkillInput.jsx';

export default function EditProfile() {
  const { user, updateProfile } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const isFreelancer = user.role === 'freelancer';
  const [form, setForm] = useState({
    name: user.name,
    headline: user.headline || '',
    bio: user.bio || '',
    location: user.location || '',
    skills: user.skills || [],
    hourly_rate: user.hourly_rate ?? '',
    years_experience: user.years_experience ?? 0,
    availability_hours: user.availability_hours ?? 20,
  });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const patch = { name: form.name, headline: form.headline, bio: form.bio, location: form.location };
    if (isFreelancer) {
      Object.assign(patch, {
        skills: form.skills,
        hourly_rate: form.hourly_rate === '' ? null : Number(form.hourly_rate),
        years_experience: Number(form.years_experience),
        availability_hours: Number(form.availability_hours),
      });
    }
    try {
      await updateProfile(patch);
      navigate(isFreelancer ? `/freelancers/${user.id}` : '/dashboard');
    } catch (err) {
      setError(err);
      setBusy(false);
    }
  };

  return (
    <div className="wrap page" style={{ maxWidth: 760 }}>
      <div className="page-head">
        <h1>{params.get('welcome') ? `Welcome, ${user.name.split(' ')[0]}` : 'Edit profile'}</h1>
        <p>
          {isFreelancer
            ? 'Every field here feeds your match score and trust score. A complete profile is worth 10 trust points on its own.'
            : 'Freelancers see this next to your job posts.'}
        </p>
      </div>
      <form className="panel stack" style={{ '--gap': '20px' }} onSubmit={submit}>
        <div className="grid-2">
          <label className="field">
            <span>Name</span>
            <input className="input" required value={form.name} onChange={set('name')} />
          </label>
          <label className="field">
            <span>City</span>
            <input className="input" placeholder="e.g. Bengaluru" value={form.location} onChange={set('location')} />
          </label>
        </div>
        <label className="field">
          <span>Headline</span>
          <input className="input" maxLength={120} placeholder={isFreelancer ? 'e.g. Full-stack developer · React & Node' : 'e.g. Founder, KiranaKart'} value={form.headline} onChange={set('headline')} />
        </label>
        <label className="field">
          <span>About</span>
          <textarea className="textarea" value={form.bio} onChange={set('bio')} />
          {isFreelancer && <small>40 characters or more counts as complete.</small>}
        </label>
        {isFreelancer && (
          <>
            <div className="field">
              <span>Skills</span>
              <SkillInput value={form.skills} onChange={(skills) => setForm({ ...form, skills })} max={20} />
            </div>
            <div className="grid-2" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
              <label className="field">
                <span>Hourly rate (₹)</span>
                <input className="input num" type="number" min={100} max={20000} value={form.hourly_rate} onChange={set('hourly_rate')} />
              </label>
              <label className="field">
                <span>Years of experience</span>
                <input className="input num" type="number" min={0} max={50} value={form.years_experience} onChange={set('years_experience')} />
              </label>
              <label className="field">
                <span>Free hours / week</span>
                <input className="input num" type="number" min={0} max={80} value={form.availability_hours} onChange={set('availability_hours')} />
              </label>
            </div>
          </>
        )}
        <ErrorNote error={error} />
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button>
        </div>
      </form>
    </div>
  );
}
