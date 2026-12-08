import { Router } from 'express';
import { z } from 'zod';
import { query, withTransaction } from '../db/pool.js';
import { asyncRoute, validate, HttpError } from '../middleware/errors.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { PUBLIC_USER_COLUMNS, withTrust } from '../services/profiles.js';
import { skillMatch } from '../services/skillmatch.js';
import { normalizeSkills, normalizeSkill } from '../services/skills.js';

const router = Router();

const JOB_COLUMNS = `j.id, j.client_id, j.title, j.description, j.category, j.skills, j.budget_min, j.budget_max,
  j.experience_level, j.hours_per_week, j.status, j.hired_freelancer_id, j.created_at,
  c.name AS client_name, c.location AS client_location,
  (SELECT count(*)::int FROM proposals p WHERE p.job_id = j.id) AS proposal_count`;

const jobSchema = z
  .object({
    title: z.string().trim().min(8).max(120),
    description: z.string().trim().min(30).max(5000),
    category: z.string().trim().min(2).max(40),
    skills: z.array(z.string().trim().min(1).max(40)).min(1).max(12),
    budget_min: z.number().int().min(100).max(20000),
    budget_max: z.number().int().min(100).max(20000),
    experience_level: z.enum(['entry', 'mid', 'senior']),
    hours_per_week: z.number().int().min(1).max(60),
  })
  .refine((j) => j.budget_max >= j.budget_min, { message: 'max must be ≥ min', path: ['budget_max'] });

const listSchema = z.object({
  q: z.string().trim().max(80).optional(),
  category: z.string().trim().max(40).optional(),
  skill: z.string().trim().max(40).optional(),
  status: z.enum(['open', 'in_progress', 'completed', 'all']).default('open'),
  sort: z.enum(['newest', 'match', 'budget']).default('newest'),
});

// Load a freelancer with everything SkillMatch needs (badges + trust)
async function loadFreelancer(id) {
  const { rows } = await query(`SELECT ${PUBLIC_USER_COLUMNS} FROM users u WHERE u.id = $1 AND u.role = 'freelancer'`, [id]);
  if (!rows[0]) return null;
  const [f] = await withTrust(rows);
  return f;
}

const matchFor = (job, f) =>
  skillMatch(job, f, { verifiedSkills: f.badges.map((b) => b.skill), trustScore: f.trust.score });

async function getJob(id) {
  const { rows } = await query(`SELECT ${JOB_COLUMNS} FROM jobs j JOIN users c ON c.id = j.client_id WHERE j.id = $1`, [id]);
  if (!rows[0]) throw new HttpError(404, 'Job not found');
  return rows[0];
}

router.get(
  '/',
  optionalAuth,
  validate(listSchema, 'query'),
  asyncRoute(async (req, res) => {
    const { q, category, skill, status, sort } = req.query;
    const where = [];
    const params = [];
    if (status !== 'all') {
      params.push(status);
      where.push(`j.status = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      where.push(`(j.title ILIKE $${params.length} OR j.description ILIKE $${params.length})`);
    }
    if (category) {
      params.push(category);
      where.push(`j.category = $${params.length}`);
    }
    if (skill) {
      params.push(normalizeSkill(skill));
      where.push(`$${params.length} = ANY(j.skills)`);
    }
    const { rows } = await query(
      `SELECT ${JOB_COLUMNS} FROM jobs j JOIN users c ON c.id = j.client_id
       ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY j.created_at DESC LIMIT 60`,
      params,
    );

    // Logged-in freelancers see their personal match score on every job card
    let jobs = rows;
    if (req.user?.role === 'freelancer') {
      const me = await loadFreelancer(req.user.id);
      if (me) jobs = rows.map((j) => ({ ...j, match: matchFor(j, me) }));
    }
    if (sort === 'match' && jobs[0]?.match) jobs.sort((a, b) => b.match.score - a.match.score);
    if (sort === 'budget') jobs.sort((a, b) => b.budget_max - a.budget_max);

    res.json({ jobs });
  }),
);

router.get(
  '/categories',
  asyncRoute(async (_req, res) => {
    const { rows } = await query(`SELECT category, count(*)::int AS n FROM jobs WHERE status = 'open' GROUP BY category ORDER BY n DESC`);
    res.json({ categories: rows });
  }),
);

router.get(
  '/mine',
  requireAuth,
  asyncRoute(async (req, res) => {
    const sql =
      req.user.role === 'client'
        ? `SELECT ${JOB_COLUMNS} FROM jobs j JOIN users c ON c.id = j.client_id WHERE j.client_id = $1 ORDER BY j.created_at DESC`
        : `SELECT ${JOB_COLUMNS}, p.status AS proposal_status, p.bid_rate
           FROM proposals p JOIN jobs j ON j.id = p.job_id JOIN users c ON c.id = j.client_id
           WHERE p.freelancer_id = $1 ORDER BY p.created_at DESC`;
    const { rows } = await query(sql, [req.user.id]);
    res.json({ jobs: rows });
  }),
);

router.get(
  '/:id',
  optionalAuth,
  asyncRoute(async (req, res) => {
    const job = await getJob(Number(req.params.id));
    const payload = { job };

    if (req.user?.role === 'freelancer') {
      const me = await loadFreelancer(req.user.id);
      if (me) payload.match = matchFor(job, me);
      const { rows } = await query('SELECT id, status, bid_rate, created_at FROM proposals WHERE job_id = $1 AND freelancer_id = $2', [
        job.id,
        req.user.id,
      ]);
      payload.myProposal = rows[0] || null;
    }

    if (req.user?.id === job.client_id) {
      const { rows } = await query(
        `SELECT p.id, p.cover_letter, p.bid_rate, p.status, p.created_at, p.freelancer_id
         FROM proposals p WHERE p.job_id = $1 ORDER BY p.created_at`,
        [job.id],
      );
      const freelancerRows = rows.length
        ? (await query(`SELECT ${PUBLIC_USER_COLUMNS} FROM users u WHERE u.id = ANY($1)`, [rows.map((r) => r.freelancer_id)])).rows
        : [];
      const freelancers = new Map((await withTrust(freelancerRows)).map((f) => [f.id, f]));
      payload.proposals = rows
        .map((p) => {
          const f = freelancers.get(p.freelancer_id);
          return { ...p, freelancer: f, match: matchFor({ ...job }, { ...f, hourly_rate: p.bid_rate }) };
        })
        .sort((a, b) => b.match.score - a.match.score);
    }

    res.json(payload);
  }),
);

// SkillMatch: rank every freelancer on the platform for this job, with explanations
router.get(
  '/:id/matches',
  requireAuth,
  asyncRoute(async (req, res) => {
    const job = await getJob(Number(req.params.id));
    if (job.client_id !== req.user.id) throw new HttpError(403, 'Only the job owner can see candidate matches');
    const { rows } = await query(`SELECT ${PUBLIC_USER_COLUMNS} FROM users u WHERE u.role = 'freelancer'`);
    const ranked = (await withTrust(rows))
      .map((f) => ({ freelancer: f, match: matchFor(job, f) }))
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 10);
    res.json({ matches: ranked });
  }),
);

router.post(
  '/',
  requireAuth,
  requireRole('client'),
  validate(jobSchema),
  asyncRoute(async (req, res) => {
    const j = req.body;
    const { rows } = await query(
      `INSERT INTO jobs (client_id, title, description, category, skills, budget_min, budget_max, experience_level, hours_per_week)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [req.user.id, j.title, j.description, j.category, normalizeSkills(j.skills), j.budget_min, j.budget_max, j.experience_level, j.hours_per_week],
    );
    res.status(201).json({ job: await getJob(rows[0].id) });
  }),
);

// ---- Proposals --------------------------------------------------------------

const proposalSchema = z.object({
  cover_letter: z.string().trim().min(30, 'write at least a few sentences').max(3000),
  bid_rate: z.number().int().min(100).max(20000),
});

router.post(
  '/:id/proposals',
  requireAuth,
  requireRole('freelancer'),
  validate(proposalSchema),
  asyncRoute(async (req, res) => {
    const job = await getJob(Number(req.params.id));
    if (job.status !== 'open') throw new HttpError(400, 'This job is no longer accepting proposals');
    const { rows } = await query(
      `INSERT INTO proposals (job_id, freelancer_id, cover_letter, bid_rate) VALUES ($1, $2, $3, $4)
       ON CONFLICT (job_id, freelancer_id) DO NOTHING RETURNING *`,
      [job.id, req.user.id, req.body.cover_letter, req.body.bid_rate],
    );
    if (!rows[0]) throw new HttpError(409, 'You already applied to this job');
    res.status(201).json({ proposal: rows[0] });
  }),
);

router.post(
  '/:id/proposals/:proposalId/:action(accept|decline)',
  requireAuth,
  asyncRoute(async (req, res) => {
    const job = await getJob(Number(req.params.id));
    if (job.client_id !== req.user.id) throw new HttpError(403, 'Only the job owner can do that');
    const proposalId = Number(req.params.proposalId);

    if (req.params.action === 'decline') {
      await query(`UPDATE proposals SET status = 'declined' WHERE id = $1 AND job_id = $2 AND status = 'pending'`, [proposalId, job.id]);
      return res.json({ ok: true });
    }

    if (job.status !== 'open') throw new HttpError(400, 'Someone has already been hired');
    await withTransaction(async (db) => {
      const { rows } = await db.query(
        `UPDATE proposals SET status = 'accepted' WHERE id = $1 AND job_id = $2 AND status = 'pending' RETURNING freelancer_id`,
        [proposalId, job.id],
      );
      if (!rows[0]) throw new HttpError(404, 'Proposal not found');
      await db.query(`UPDATE proposals SET status = 'declined' WHERE job_id = $1 AND id <> $2 AND status = 'pending'`, [job.id, proposalId]);
      await db.query(`UPDATE jobs SET status = 'in_progress', hired_freelancer_id = $1 WHERE id = $2`, [rows[0].freelancer_id, job.id]);
    });
    res.json({ job: await getJob(job.id) });
  }),
);

router.post(
  '/:id/complete',
  requireAuth,
  asyncRoute(async (req, res) => {
    const job = await getJob(Number(req.params.id));
    if (job.client_id !== req.user.id) throw new HttpError(403, 'Only the job owner can do that');
    if (job.status !== 'in_progress') throw new HttpError(400, 'Only jobs in progress can be completed');
    await query(`UPDATE jobs SET status = 'completed' WHERE id = $1`, [job.id]);
    res.json({ job: await getJob(job.id) });
  }),
);

// ---- Reviews (both sides can review once a job is completed) -----------------

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).default(''),
});

router.post(
  '/:id/reviews',
  requireAuth,
  validate(reviewSchema),
  asyncRoute(async (req, res) => {
    const job = await getJob(Number(req.params.id));
    if (job.status !== 'completed') throw new HttpError(400, 'You can review once the job is completed');
    let reviewee;
    if (req.user.id === job.client_id) reviewee = job.hired_freelancer_id;
    else if (req.user.id === job.hired_freelancer_id) reviewee = job.client_id;
    else throw new HttpError(403, 'Only people who worked on this job can review it');

    const { rows } = await query(
      `INSERT INTO reviews (job_id, reviewer_id, reviewee_id, rating, comment) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (job_id, reviewer_id) DO NOTHING RETURNING *`,
      [job.id, req.user.id, reviewee, req.body.rating, req.body.comment],
    );
    if (!rows[0]) throw new HttpError(409, 'You already reviewed this job');
    res.status(201).json({ review: rows[0] });
  }),
);

export default router;
