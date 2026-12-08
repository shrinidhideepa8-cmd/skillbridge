import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { asyncRoute, validate, HttpError } from '../middleware/errors.js';
import { PUBLIC_USER_COLUMNS, withTrust } from '../services/profiles.js';
import { normalizeSkill } from '../services/skills.js';

const router = Router();

const listSchema = z.object({
  q: z.string().trim().max(80).optional(),
  skill: z.string().trim().max(40).optional(),
  verified: z.enum(['true', 'false']).optional(),
  sort: z.enum(['trust', 'rate_low', 'rate_high', 'newest']).default('trust'),
});

router.get(
  '/',
  validate(listSchema, 'query'),
  asyncRoute(async (req, res) => {
    const { q, skill, verified, sort } = req.query;
    const where = [`u.role = 'freelancer'`];
    const params = [];
    if (q) {
      params.push(`%${q}%`);
      where.push(`(u.name ILIKE $${params.length} OR u.headline ILIKE $${params.length} OR array_to_string(u.skills, ' ') ILIKE $${params.length})`);
    }
    if (skill) {
      params.push(normalizeSkill(skill));
      where.push(`$${params.length} = ANY(u.skills)`);
    }
    if (verified === 'true') {
      where.push('EXISTS (SELECT 1 FROM skill_badges b WHERE b.user_id = u.id)');
    }
    const { rows } = await query(
      `SELECT ${PUBLIC_USER_COLUMNS} FROM users u WHERE ${where.join(' AND ')} ORDER BY u.created_at DESC LIMIT 60`,
      params,
    );
    let list = await withTrust(rows);
    const sorters = {
      trust: (a, b) => b.trust.score - a.trust.score,
      rate_low: (a, b) => (a.hourly_rate ?? 1e9) - (b.hourly_rate ?? 1e9),
      rate_high: (a, b) => (b.hourly_rate ?? 0) - (a.hourly_rate ?? 0),
      newest: () => 0,
    };
    list = list.sort(sorters[sort]);
    res.json({ freelancers: list });
  }),
);

router.get(
  '/:id',
  asyncRoute(async (req, res) => {
    const id = Number(req.params.id);
    const { rows } = await query(`SELECT ${PUBLIC_USER_COLUMNS} FROM users u WHERE u.id = $1`, [id]);
    if (!rows[0]) throw new HttpError(404, 'Profile not found');
    const [profile] = await withTrust(rows);

    const reviews = await query(
      `SELECT r.rating, r.comment, r.created_at, u.name AS reviewer_name, j.title AS job_title
       FROM reviews r JOIN users u ON u.id = r.reviewer_id JOIN jobs j ON j.id = r.job_id
       WHERE r.reviewee_id = $1 ORDER BY r.created_at DESC LIMIT 20`,
      [id],
    );
    res.json({ profile, reviews: reviews.rows });
  }),
);

export default router;
