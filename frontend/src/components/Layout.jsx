import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { API_URL } from '../lib/api.js';
import { getSocket } from '../lib/socket.js';
import { Avatar } from './ui.jsx';

function Logo() {
  return (
    <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#F0A202" />
      <path d="M6 21c3-7 17-7 20 0" fill="none" stroke="#1F2757" strokeWidth="3" strokeLinecap="round" />
      <path d="M9 21v4M16 17v8M23 21v4" stroke="#1F2757" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

// Free hosting puts the API to sleep when idle; tell people why the first load is slow.
function useServerWaking() {
  const [waking, setWaking] = useState(false);
  useEffect(() => {
    let done = false;
    const t = setTimeout(() => !done && setWaking(true), 2500);
    fetch(API_URL + '/api/health')
      .catch(() => {})
      .finally(() => {
        done = true;
        clearTimeout(t);
        setWaking(false);
      });
    return () => clearTimeout(t);
  }, []);
  return waking;
}

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [unread, setUnread] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const waking = useServerWaking();

  useEffect(() => setOpen(false), [location.pathname]);

  // Count new messages that arrive while you're elsewhere in the app
  useEffect(() => {
    if (!user) return;
    const s = getSocket();
    if (!s) return;
    const onMsg = (m) => {
      if (m.recipient_id === user.id && !location.pathname.startsWith('/messages')) setUnread((n) => n + 1);
    };
    s.on('message:new', onMsg);
    return () => s.off('message:new', onMsg);
  }, [user, location.pathname]);

  useEffect(() => {
    if (location.pathname.startsWith('/messages')) setUnread(0);
  }, [location.pathname]);

  return (
    <>
      {waking && <div className="waking">Waking up the server — the free hosting plan sleeps when nobody’s around. This takes about 30 seconds.</div>}
      <header className={`nav ${open ? 'open' : ''}`}>
        <div className="wrap">
          <Link to="/" className="brand">
            <Logo />
            SkillBridge
          </Link>
          <nav className="nav-links" aria-label="Main">
            <NavLink to="/jobs">Find work</NavLink>
            <NavLink to="/freelancers">Find talent</NavLink>
            {user?.role === 'freelancer' && <NavLink to="/skill-lab">Skill tests</NavLink>}
            {user && (
              <NavLink to="/messages">
                Messages{unread > 0 && <span className="unread-dot">{unread}</span>}
              </NavLink>
            )}
            {user && <NavLink to="/dashboard">Dashboard</NavLink>}
          </nav>
          <div className="nav-right">
            {user ? (
              <>
                {user.role === 'client' && (
                  <Link to="/jobs/new" className="btn btn-gold btn-sm">
                    Post a job
                  </Link>
                )}
                <Link to={user.role === 'freelancer' ? `/freelancers/${user.id}` : '/profile'} title="Your profile">
                  <Avatar name={user.name} id={user.id} size={34} />
                </Link>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    logout();
                    navigate('/');
                  }}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-gold btn-sm">
                  Sign up
                </Link>
              </>
            )}
          </div>
          <button className="nav-burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <footer className="footer">
        <div className="wrap">
          <span>SkillBridge is a portfolio project. Demo data only; no real payments.</span>
          <a href="https://github.com/shrinidhideepa8-cmd/skillbridge">Source on GitHub</a>
        </div>
      </footer>
    </>
  );
}
