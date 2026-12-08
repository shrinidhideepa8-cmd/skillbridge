import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../lib/api.js';
import { getSocket } from '../lib/socket.js';
import { useAuth } from '../context/AuthContext.jsx';
import { clock, timeAgo } from '../lib/format.js';
import { Avatar, Empty, ErrorNote, Spinner } from '../components/ui.jsx';
import './messages.css';

export default function Messages() {
  const { otherId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [convos, setConvos] = useState(null);
  const [thread, setThread] = useState(null);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [online, setOnline] = useState(new Set());
  const [error, setError] = useState(null);
  const endRef = useRef(null);
  const typingTimer = useRef(null);
  const other = otherId ? Number(otherId) : null;

  const loadConvos = () => api('/chat/conversations').then((d) => setConvos(d.conversations)).catch(setError);

  useEffect(() => {
    loadConvos();
  }, []);

  useEffect(() => {
    setThread(null);
    if (!other) return;
    api(`/chat/${other}/messages`)
      .then((d) => {
        setThread(d);
        loadConvos();
      })
      .catch(setError);
  }, [other]);

  // Live updates
  useEffect(() => {
    const s = getSocket();
    if (!s) return;
    const onNew = (m) => {
      const partner = m.sender_id === user.id ? m.recipient_id : m.sender_id;
      if (partner === other) {
        setThread((t) => (t && !t.messages.some((x) => x.id === m.id) ? { ...t, messages: [...t.messages, m] } : t));
        if (m.sender_id === other) s.emit('message:read', { from: other });
        setTyping(false);
      }
      loadConvos();
    };
    const onTyping = ({ from }) => {
      if (from !== other) return;
      setTyping(true);
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => setTyping(false), 2500);
    };
    const onSeen = ({ by }) => {
      if (by !== other) return;
      setThread((t) => t && { ...t, messages: t.messages.map((m) => (m.sender_id === user.id && !m.read_at ? { ...m, read_at: new Date().toISOString() } : m)) });
    };
    const onPresence = ({ userId, online: on }) =>
      setOnline((prev) => {
        const next = new Set(prev);
        on ? next.add(userId) : next.delete(userId);
        return next;
      });
    s.on('message:new', onNew);
    s.on('typing', onTyping);
    s.on('message:seen', onSeen);
    s.on('presence', onPresence);
    return () => {
      s.off('message:new', onNew);
      s.off('typing', onTyping);
      s.off('message:seen', onSeen);
      s.off('presence', onPresence);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [other, user.id]);

  // Ask who's online among my contacts
  useEffect(() => {
    const s = getSocket();
    if (!s || !convos) return;
    const ids = [...new Set([...convos.map((c) => c.other_id), other].filter(Boolean))];
    s.emit('presence:check', ids, (list) => setOnline(new Set(list)));
  }, [convos, other]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [thread?.messages.length, typing]);

  const send = (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText('');
    getSocket()?.emit('message:send', { to: other, body }, (res) => {
      if (res?.error) setError(new Error(res.error));
    });
  };

  const onType = (e) => {
    setText(e.target.value);
    getSocket()?.emit('typing', { to: other });
  };

  const lastMineSeen = thread?.messages.filter((m) => m.sender_id === user.id).at(-1)?.read_at;

  return (
    <div className="wrap page">
      <div className={`chat ${other ? 'has-thread' : ''}`}>
        <aside className="chat-list" aria-label="Conversations">
          <h1 style={{ fontSize: 24, padding: '18px 18px 10px' }}>Messages</h1>
          {!convos ? (
            <Spinner />
          ) : convos.length === 0 ? (
            <Empty title="No conversations yet">
              Message someone from their profile or a job page.
            </Empty>
          ) : (
            convos.map((c) => (
              <Link key={c.other_id} to={`/messages/${c.other_id}`} className={`chat-item ${c.other_id === other ? 'active' : ''}`}>
                <Avatar name={c.name} id={c.other_id} size={42} online={online.has(c.other_id)} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div className="spread" style={{ gap: 6 }}>
                    <b>{c.name}</b>
                    <span className="tiny faint">{timeAgo(c.last_at)}</span>
                  </div>
                  <div className="chat-preview small">
                    {c.last_from_me && 'You: '}
                    {c.last_body}
                  </div>
                </div>
                {c.unread > 0 && c.other_id !== other && <span className="unread-dot">{c.unread}</span>}
              </Link>
            ))
          )}
        </aside>

        <section className="chat-thread">
          {!other ? (
            <Empty title="Pick a conversation">Messages are delivered instantly and saved, so nothing is lost if the other person is offline.</Empty>
          ) : !thread ? (
            <Spinner />
          ) : (
            <>
              <header className="chat-head">
                <button className="btn btn-quiet chat-back" onClick={() => navigate('/messages')} aria-label="Back to conversations">‹</button>
                <Avatar name={thread.other.name} id={thread.other.id} size={40} online={online.has(thread.other.id)} />
                <div>
                  <Link to={`/freelancers/${thread.other.id}`} style={{ fontWeight: 600, textDecoration: 'none' }}>{thread.other.name}</Link>
                  <div className="tiny muted">{typing ? 'typing…' : online.has(thread.other.id) ? 'Online now' : thread.other.headline}</div>
                </div>
              </header>
              <div className="chat-body" aria-live="polite">
                {thread.messages.length === 0 && <p className="small muted" style={{ textAlign: 'center', marginTop: 40 }}>Say hello to {thread.other.name.split(' ')[0]}.</p>}
                {thread.messages.map((m) => (
                  <div key={m.id} className={`bubble ${m.sender_id === user.id ? 'mine' : ''}`}>
                    <p>{m.body}</p>
                    <time className="tiny" dateTime={m.created_at}>{clock(m.created_at)}</time>
                  </div>
                ))}
                {lastMineSeen && thread.messages.at(-1)?.sender_id === user.id && <div className="tiny faint" style={{ textAlign: 'right' }}>Seen</div>}
                {typing && <div className="bubble typing"><span /><span /><span /></div>}
                <div ref={endRef} />
              </div>
              <form className="chat-input" onSubmit={send}>
                <label className="visually-hidden" htmlFor="msg">Message</label>
                <input id="msg" className="input" autoComplete="off" placeholder="Write a message" value={text} onChange={onType} />
                <button className="btn btn-primary" disabled={!text.trim()}>Send</button>
              </form>
            </>
          )}
          <div style={{ padding: '0 16px' }}><ErrorNote error={error} /></div>
        </section>
      </div>
    </div>
  );
}
