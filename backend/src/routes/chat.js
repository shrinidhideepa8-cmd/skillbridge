import { Router } from 'express';
import { query } from '../db/pool.js';
import { asyncRoute, HttpError } from '../middleware/errors.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();
router.use(requireAuth);

// One row per person I've talked to, with the latest message and unread count
router.get(
  '/conversations',
  asyncRoute(async (req, res) => {
    const { rows } = await query(
      `WITH mine AS (
         SELECT *, CASE WHEN sender_id = $1 THEN recipient_id ELSE sender_id END AS other_id
         FROM messages WHERE sender_id = $1 OR recipient_id = $1
       ), latest AS (
         SELECT DISTINCT ON (other_id) other_id, body, created_at, sender_id
         FROM mine ORDER BY other_id, created_at DESC
       )
       SELECT l.other_id, l.body AS last_body, l.created_at AS last_at, l.sender_id = $1 AS last_from_me,
              u.name, u.role, u.headline,
              (SELECT count(*)::int FROM messages m WHERE m.sender_id = l.other_id AND m.recipient_id = $1 AND m.read_at IS NULL) AS unread
       FROM latest l JOIN users u ON u.id = l.other_id
       ORDER BY l.created_at DESC`,
      [req.user.id],
    );
    res.json({ conversations: rows });
  }),
);

router.get(
  '/:otherId/messages',
  asyncRoute(async (req, res) => {
    const otherId = Number(req.params.otherId);
    const { rows: other } = await query('SELECT id, name, role, headline FROM users WHERE id = $1', [otherId]);
    if (!other[0]) throw new HttpError(404, 'User not found');
    const { rows } = await query(
      `SELECT id, sender_id, recipient_id, body, created_at, read_at FROM messages
       WHERE (sender_id = $1 AND recipient_id = $2) OR (sender_id = $2 AND recipient_id = $1)
       ORDER BY created_at ASC LIMIT 300`,
      [req.user.id, otherId],
    );
    await query('UPDATE messages SET read_at = now() WHERE sender_id = $1 AND recipient_id = $2 AND read_at IS NULL', [
      otherId,
      req.user.id,
    ]);
    res.json({ other: other[0], messages: rows });
  }),
);

export default router;
