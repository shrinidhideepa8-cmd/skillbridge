// End-to-end API test against a real Postgres (DATABASE_URL).
// Skipped automatically when no database is configured.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

const hasDb = Boolean(process.env.DATABASE_URL);

let app;
let pool;
const stamp = Date.now();

before(async () => {
  if (!hasDb) return;
  ({ pool } = await import('../src/db/pool.js'));
  const { migrate } = await import('../src/db/migrate.js');
  const { createApp } = await import('../src/app.js');
  await migrate({ log: () => {} });
  app = createApp();
});

after(async () => {
  if (!hasDb) return;
  await pool.query('DELETE FROM users WHERE email LIKE $1', [`%+${stamp}@test.dev`]);
  await pool.end();
});

const register = (role) =>
  request(app)
    .post('/api/auth/register')
    .send({ name: `Test ${role}`, email: `${role}+${stamp}@test.dev`, password: 'password123', role })
    .expect(201);

test('client posts a job, freelancer sees an explained match and applies', { skip: !hasDb }, async () => {
  const client = (await register('client')).body;
  const free = (await register('freelancer')).body;
  const auth = (t) => ({ Authorization: `Bearer ${t}` });

  await request(app)
    .patch('/api/auth/me')
    .set(auth(free.token))
    .send({ skills: ['ReactJS', 'Node'], hourly_rate: 1200, years_experience: 3, availability_hours: 30 })
    .expect(200);

  const { body: posted } = await request(app)
    .post('/api/jobs')
    .set(auth(client.token))
    .send({
      title: 'Build a React dashboard',
      description: 'A dashboard for tracking orders with charts and filters, connected to our API.',
      category: 'Web Development',
      skills: ['React', 'Node.js'],
      budget_min: 1000,
      budget_max: 1500,
      experience_level: 'mid',
      hours_per_week: 20,
    })
    .expect(201);

  const { body: detail } = await request(app).get(`/api/jobs/${posted.job.id}`).set(auth(free.token)).expect(200);
  assert.ok(detail.match.score > 0);
  assert.equal(detail.match.matched.length, 2);

  // freelancers cannot post jobs
  await request(app).post('/api/jobs').set(auth(free.token)).send({}).expect(403);

  await request(app)
    .post(`/api/jobs/${posted.job.id}/proposals`)
    .set(auth(free.token))
    .send({ cover_letter: 'I have built several dashboards exactly like this one before.', bid_rate: 1200 })
    .expect(201);

  const { body: owner } = await request(app).get(`/api/jobs/${posted.job.id}`).set(auth(client.token)).expect(200);
  assert.equal(owner.proposals.length, 1);
  assert.ok(owner.proposals[0].match.breakdown.length === 5);

  await request(app).post(`/api/jobs/${posted.job.id}/proposals/${owner.proposals[0].id}/accept`).set(auth(client.token)).expect(200);
  await request(app).post(`/api/jobs/${posted.job.id}/complete`).set(auth(client.token)).expect(200);
  await request(app).post(`/api/jobs/${posted.job.id}/reviews`).set(auth(client.token)).send({ rating: 5, comment: 'Great' }).expect(201);

  const { body: profile } = await request(app).get(`/api/freelancers/${free.user.id}`).expect(200);
  assert.equal(profile.profile.completedJobs, 1);
  assert.equal(profile.reviews.length, 1);
});

test('skill test: answers are hidden and badge is awarded server-side', { skip: !hasDb }, async () => {
  const free = (await request(app)
    .post('/api/auth/register')
    .send({ name: 'Quiz Taker', email: `quiz+${stamp}@test.dev`, password: 'password123', role: 'freelancer' })).body;
  const auth = { Authorization: `Bearer ${free.token}` };

  const { body: start } = await request(app).post('/api/assessments/react/start').set(auth).expect(201);
  assert.equal(start.questions.length, 5);
  assert.equal(start.questions[0].answer, undefined, 'answer must not leak to the client');

  const { QUESTION_BANK } = await import('../src/services/questionBank.js');
  const key = Object.fromEntries(QUESTION_BANK.react.map((q) => [q.id, q.answer]));
  const answers = Object.fromEntries(start.questions.map((q) => [q.id, key[q.id]]));

  const { body: result } = await request(app).post(`/api/assessments/attempts/${start.attemptId}/submit`).set(auth).send({ answers }).expect(200);
  assert.equal(result.score, 100);
  assert.equal(result.level, 'Expert');

  // cooldown kicks in
  await request(app).post('/api/assessments/react/start').set(auth).expect(429);
});
