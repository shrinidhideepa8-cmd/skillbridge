import { Server } from 'socket.io';
import { query } from '../db/pool.js';
import { verifyToken } from '../middleware/auth.js';

/*
 * Real-time chat over Socket.IO.
 * Each user joins a private room named after their id, so sending a message
 * is just "save to Postgres, then emit to the recipient's room and my room".
 * Messages are stored first, so nothing is lost if the other person is offline.
 */
export function attachChat(httpServer, { origins }) {
  const io = new Server(httpServer, { cors: { origin: origins } });
  const online = new Map(); // userId -> number of open tabs

  io.use((socket, next) => {
    try {
      const payload = verifyToken(socket.handshake.auth?.token);
      socket.user = { id: payload.sub, name: payload.name };
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const { id } = socket.user;
    const room = `user:${id}`;
    socket.join(room);
    online.set(id, (online.get(id) || 0) + 1);
    io.emit('presence', { userId: id, online: true });

    socket.on('presence:check', (ids, ack) => {
      if (typeof ack === 'function' && Array.isArray(ids)) ack(ids.filter((x) => online.has(x)));
    });

    socket.on('message:send', async ({ to, body } = {}, ack) => {
      const text = String(body || '').trim().slice(0, 2000);
      const recipient = Number(to);
      if (!text || !recipient || recipient === id) return ack?.({ error: 'Invalid message' });
      try {
        const { rows: exists } = await query('SELECT 1 FROM users WHERE id = $1', [recipient]);
        if (!exists[0]) return ack?.({ error: 'User not found' });
        const { rows } = await query(
          'INSERT INTO messages (sender_id, recipient_id, body) VALUES ($1, $2, $3) RETURNING *',
          [id, recipient, text],
        );
        io.to(`user:${recipient}`).to(room).emit('message:new', rows[0]);
        ack?.({ message: rows[0] });
      } catch (err) {
        console.error('chat send failed', err);
        ack?.({ error: 'Could not send message' });
      }
    });

    socket.on('typing', ({ to } = {}) => {
      if (to) io.to(`user:${Number(to)}`).emit('typing', { from: id });
    });

    socket.on('message:read', async ({ from } = {}) => {
      if (!from) return;
      await query('UPDATE messages SET read_at = now() WHERE sender_id = $1 AND recipient_id = $2 AND read_at IS NULL', [
        Number(from),
        id,
      ]).catch(() => {});
      io.to(`user:${Number(from)}`).emit('message:seen', { by: id });
    });

    socket.on('disconnect', () => {
      const left = (online.get(id) || 1) - 1;
      if (left <= 0) {
        online.delete(id);
        io.emit('presence', { userId: id, online: false });
      } else online.set(id, left);
    });
  });

  return io;
}
