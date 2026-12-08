import { Router } from 'express';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { asyncRoute, validate, HttpError } from '../middleware/errors.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { normalizeSkills } from '../services/skills.js';

const router = Router();

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(8, 'must be at least 8 characters').max(100),
  role: z.enum(['client', 'freelancer']),
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  headline: z.string().trim().max(120).optional(),
  bio: z.string().trim().max(2000).optional(),
  location: z.string().trim().max(80).optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  hourly_rate: z.number().int().min(100).max(20000).nullable().optional(),
  years_experience: z.number().int().min(0).max(50).optional(),
  availability_hours: z.number().int().min(0).max(80).optional(),
});

const ME_COLUMNS = `id, name, email, role, headline, bio, location, skills, hourly_rate,
                    years_experience, availability_hours, created_at`;

router.post(
  '/register',
  limiter,
  validate(registerSchema),
  asyncRoute(async (req, res) => {
    const { name, email, password, role } = req.body;
    const hash = await bcrypt.hash(password, 10);
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4)
       ON CONFLICT (email) DO NOTHING RETURNING ${ME_COLUMNS}`,
      [name, email, hash, role],
    );
    if (!rows[0]) throw new HttpError(409, 'An account with that email already exists');
    res.status(201).json({ token: signToken(rows[0]), user: rows[0] });
  }),
);

router.post(
  '/login',
  limiter,
  validate(loginSchema),
  asyncRoute(async (req, res) => {
    const { rows } = await query(`SELECT ${ME_COLUMNS}, password_hash FROM users WHERE email = $1`, [req.body.email]);
    const user = rows[0];
    if (!user || !(await bcrypt.compare(req.body.password, user.password_hash))) {
      throw new HttpError(401, 'Email or password is incorrect');
    }
    delete user.password_hash;
    res.json({ token: signToken(user), user });
  }),
);

router.get(
  '/me',
  requireAuth,
  asyncRoute(async (req, res) => {
    const { rows } = await query(`SELECT ${ME_COLUMNS} FROM users WHERE id = $1`, [req.user.id]);
    if (!rows[0]) throw new HttpError(404, 'Account no longer exists');
    res.json({ user: rows[0] });
  }),
);

router.patch(
  '/me',
  requireAuth,
  validate(profileSchema),
  asyncRoute(async (req, res) => {
    const fields = { ...req.body };
    if (fields.skills) fields.skills = normalizeSkills(fields.skills);
    const keys = Object.keys(fields);
    if (!keys.length) throw new HttpError(400, 'Nothing to update');
    const sets = keys.map((k, i) => `${k} = $${i + 1}`).join(', ');
    const { rows } = await query(
      `UPDATE users SET ${sets} WHERE id = $${keys.length + 1} RETURNING ${ME_COLUMNS}`,
      [...keys.map((k) => fields[k]), req.user.id],
    );
    res.json({ user: rows[0] });
  }),
);

export default router;
