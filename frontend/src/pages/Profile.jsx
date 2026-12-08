import { Link, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { rupees, skillLabel, timeAgo } from '../lib/format.js';
import { Avatar, Empty, ErrorNote, SealIcon, SkillChips, Spinner, useLoad } from '../components/ui.jsx';
import { TrustMeter } from '../components/TrustMeter.jsx';

export default function Profile() {
  const { id } = useParams();
  const { user } = useAuth();
  const { data, error, loading } = useLoad(() => api(`/freelancers/${id}`), [id]);

  if (loading && !data) return <Spinner />;
  if (error) return <div className="wrap page"><ErrorNote error={error} /></div>;
  const { profile: p, reviews } = data;
  const isMe = user?.id === p.id;

  return (
    <div className="wrap page">
      <div className="detail-layout">
        <div className="stack" style={{ '--gap': '24px' }}>
          <div className="panel stack" style={{ '--gap': '18px' }}>
            <div className="row" style={{ gap: 18, alignItems: 'center' }}>
              <Avatar name={p.name} id={p.id} size={76} />
              <div style={{ flex: 1 }}>
                <h1 style={{ fontSize: 32 }}>{p.name}</h1>
                <p className="muted">{p.headline}</p>
                <p className="small faint">{[p.location, `${p.years_experience} yrs experience`, p.role === 'freelancer' && `${p.availability_hours} hrs/week free`].filter(Boolean).join(', ')}</p>
              </div>
              {p.role === 'freelancer' && (
                <div style={{ textAlign: 'right' }}>
                  <div className="score num" style={{ fontSize: 28 }}>{rupees(p.hourly_rate)}</div>
                  <div className="tiny muted">per hour</div>
                </div>
              )}
            </div>
            {p.bio && <p style={{ maxWidth: '68ch', whiteSpace: 'pre-line' }}>{p.bio}</p>}
            <SkillChips skills={p.skills} verified={p.badges.map((b) => b.skill)} />
            <div className="row" style={{ flexWrap: 'wrap' }}>
              {isMe ? (
                <>
                  <Link to="/profile" className="btn btn-primary btn-sm">Edit profile</Link>
                  {p.role === 'freelancer' && <Link to="/skill-lab" className="btn btn-ghost btn-sm">Take a skill test</Link>}
                </>
              ) : (
                user && <Link to={`/messages/${p.id}`} className="btn btn-primary btn-sm">Message {p.name.split(' ')[0]}</Link>
              )}
            </div>
          </div>

          {p.badges.length > 0 && (
            <div className="panel stack">
              <h2>Skill badges</h2>
              <div className="row" style={{ flexWrap: 'wrap', gap: 10 }}>
                {p.badges.map((b) => (
                  <span className="seal" key={b.skill} title={`Scored ${b.score}% on ${timeAgo(b.earned_at)}`}>
                    <SealIcon /> {skillLabel(b.skill)}, {b.level} <span className="num" style={{ fontWeight: 400 }}>{b.score}%</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="panel panel-flush">
            <div style={{ padding: '20px 24px 0' }}>
              <h2>Reviews {p.avgRating && <span className="muted num" style={{ fontSize: 16, fontFamily: 'var(--body)', fontWeight: 500 }}>★ {p.avgRating} average</span>}</h2>
            </div>
            {reviews.length === 0 ? (
              <Empty title="No reviews yet">Reviews appear here after a client marks a job as completed.</Empty>
            ) : (
              <div>
                {reviews.map((r, i) => (
                  <div key={i} className="list-row" style={{ display: 'block' }}>
                    <div className="spread">
                      <b>{r.job_title}</b>
                      <span style={{ color: 'var(--marigold)' }} aria-label={`${r.rating} of 5 stars`}>{'★'.repeat(r.rating)}<span style={{ color: 'var(--line-strong)' }}>{'★'.repeat(5 - r.rating)}</span></span>
                    </div>
                    {r.comment && <p style={{ margin: '6px 0' }}>{r.comment}</p>}
                    <p className="tiny faint">{r.reviewer_name}, {timeAgo(r.created_at)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className="panel sticky stack">
          <h2>Trust score</h2>
          <TrustMeter trust={p.trust} />
          {isMe && <p className="tiny muted">Raise it by earning skill badges, finishing jobs and replying to messages within a day.</p>}
        </aside>
      </div>
    </div>
  );
}
