import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config.js';
import { query } from './db/pool.js';
import { asyncRoute, errorHandler, notFound } from './middleware/errors.js';
import authRoutes from './routes/auth.js';
import freelancerRoutes from './routes/freelancers.js';
import jobRoutes from './routes/jobs.js';
import assessmentRoutes from './routes/assessments.js';
import chatRoutes from './routes/chat.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1); // Render sits behind a proxy; needed for rate limiting by IP
  app.use(helmet());
  app.use(cors({ origin: config.clientOrigins }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

  app.get(
    '/api/stats',
    asyncRoute(async (_req, res) => {
      const { rows } = await query(`SELECT
        (SELECT count(*)::int FROM users WHERE role = 'freelancer') AS freelancers,
        (SELECT count(*)::int FROM jobs WHERE status = 'open') AS open_jobs,
        (SELECT count(*)::int FROM skill_badges) AS badges,
        (SELECT count(*)::int FROM jobs WHERE status = 'completed') AS completed_jobs`);
      res.json(rows[0]);
    }),
  );

  app.use('/api/auth', authRoutes);
  app.use('/api/freelancers', freelancerRoutes);
  app.use('/api/jobs', jobRoutes);
  app.use('/api/assessments', assessmentRoutes);
  app.use('/api/chat', chatRoutes);

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
