import { Link } from 'react-router-dom';
import { api } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { rupees, timeAgo } from '../lib/format.js';
import { Empty, ErrorNote, Spinner, Status, useLoad } from '../components/ui.jsx';
import { TrustMeter } from '../components/TrustMeter.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const isClient = user.role === 'client';
  const jobs = useLoad(() => api('/jobs/mine'), [user.id]);
  const me = useLoad(() => (isClient ? Promise.resolve(null) : api(`/freelancers/${user.id}`)), [user.id]);

  const groups = {};
  (jobs.data?.jobs || []).forEach((j) => {
    const key = isClient ? j.status : j.proposal_status;
    (groups[key] ||= []).push(j);
  });
  const order = isClient ? ['open', 'in_progress', 'completed'] : ['accepted', 'pending', 'declined'];
  const heading = isClient
    ? { open: 'Hiring', in_progress: 'In progress', completed: 'Completed' }
    : { accepted: 'Hired', pending: 'Waiting to hear back', declined: 'Not selected' };

  return (
    <div className="wrap page">
      <div className="page-head spread">
        <div>
          <h1>Hi, {user.name.split(' ')[0]}</h1>
          <p>{isClient ? 'Your job posts and who applied.' : 'Your proposals and how your profile is doing.'}</p>
        </div>
        {isClient ? (
          <Link to="/jobs/new" className="btn btn-gold">Post a job</Link>
        ) : (
          <Link to="/jobs" className="btn btn-primary">Find jobs that match you</Link>
        )}
      </div>

      <div className="detail-layout">
        <div className="stack" style={{ '--gap': '28px' }}>
          <ErrorNote error={jobs.error} />
          {jobs.loading && !jobs.data ? (
            <Spinner />
          ) : jobs.data.jobs.length === 0 ? (
            <div className="list">
              {isClient ? (
                <Empty title="You haven’t posted a job yet" action={<Link to="/jobs/new" className="btn btn-primary">Post your first job</Link>}>
                  Once you post, SkillMatch ranks every freelancer on the platform for it.
                </Empty>
              ) : (
                <Empty title="No proposals yet" action={<Link to="/jobs" className="btn btn-primary">Browse jobs</Link>}>
                  Jobs are sorted by how well they fit you, so start at the top.
                </Empty>
              )}
            </div>
          ) : (
            order
              .filter((k) => groups[k]?.length)
              .map((k) => (
                <section key={k}>
                  <h2 style={{ fontSize: 20, marginBottom: 10 }}>
                    {heading[k]} <span className="muted num" style={{ fontWeight: 500 }}>{groups[k].length}</span>
                  </h2>
                  <div className="list">
                    {groups[k].map((j) => (
                      <Link key={j.id} to={`/jobs/${j.id}`} className="list-row">
                        <div>
                          <h3>{j.title}</h3>
                          <div className="meta" style={{ marginBottom: 0 }}>
                            {isClient ? (
                              <span className="num">{j.proposal_count} proposal{j.proposal_count === 1 ? '' : 's'}</span>
                            ) : (
                              <>
                                <span>{j.client_name}</span>
                                <span className="num">Your bid {rupees(j.bid_rate)}/hr</span>
                              </>
                            )}
                            <span>{timeAgo(j.created_at)}</span>
                          </div>
                        </div>
                        <div className="aside" style={{ justifyContent: 'center' }}>
                          <Status value={j.status} />
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              ))
          )}
        </div>

        {!isClient && me.data && (
          <aside className="panel sticky stack">
            <div className="spread">
              <h2>Your trust score</h2>
              <Link to={`/freelancers/${user.id}`} className="small">View profile</Link>
            </div>
            <TrustMeter trust={me.data.profile.trust} />
            <Link to="/skill-lab" className="btn btn-ghost">Earn a skill badge</Link>
          </aside>
        )}
        {isClient && (
          <aside className="panel sticky stack">
            <h2>How ranking works</h2>
            <p className="small muted">
              Open any of your jobs and switch to “Suggested freelancers”. Everyone on SkillBridge is scored out of 100
              for that job: 45 for skills, 20 budget, 15 experience, 10 availability, 10 trust. Click “Why this score?”
              to see each point.
            </p>
            <Link to="/profile" className="btn btn-ghost">Edit company profile</Link>
          </aside>
        )}
      </div>
    </div>
  );
}
