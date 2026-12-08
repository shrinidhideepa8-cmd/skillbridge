import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { pool, withTransaction } from './pool.js';
import { migrate } from './migrate.js';

// Demo data so a first-time visitor sees a living marketplace.
// Every demo account uses the password `demo1234`.

const clients = [
  { key: 'ananya', name: 'Ananya Rao', email: 'client@skillbridge.dev', headline: 'Founder, KiranaKart', location: 'Bengaluru', bio: 'Building a grocery-delivery app for small neighbourhood stores. I hire for short, focused sprints.' },
  { key: 'vikram', name: 'Vikram Shah', email: 'vikram@skillbridge.dev', headline: 'CTO, LedgerLeaf', location: 'Pune', bio: 'Fintech for small businesses. We care about clean code and clear communication.' },
  { key: 'meera', name: 'Meera Iyer', email: 'meera@skillbridge.dev', headline: 'Product lead, CareNest', location: 'Chennai', bio: 'Healthcare scheduling for clinics in tier-2 cities.' },
];

const freelancers = [
  { key: 'arjun', name: 'Arjun Mehta', email: 'freelancer@skillbridge.dev', headline: 'Full-stack developer · React & Node', location: 'Hyderabad', skills: ['react', 'node.js', 'javascript', 'postgresql', 'css'], rate: 1200, years: 3, hours: 30, bio: 'I build web apps end to end — from the database schema to the last hover state. Three years of shipping for early-stage startups.', badges: [['react', 100], ['javascript', 80]] },
  { key: 'priya', name: 'Priya Nair', email: 'priya@skillbridge.dev', headline: 'Senior frontend engineer', location: 'Kochi', skills: ['react', 'typescript', 'nextjs', 'css', 'tailwind'], rate: 1800, years: 6, hours: 20, bio: 'Design-minded frontend engineer. I care about accessibility, performance budgets and components that other developers enjoy using.', badges: [['react', 100], ['css', 100], ['javascript', 80]] },
  { key: 'rahul', name: 'Rahul Verma', email: 'rahul@skillbridge.dev', headline: 'Backend engineer · APIs & databases', location: 'Noida', skills: ['node.js', 'express', 'postgresql', 'docker', 'sql'], rate: 1500, years: 5, hours: 25, bio: 'I design APIs that stay fast at scale. Postgres tuning, queues, and boring reliable infrastructure.', badges: [['node.js', 100], ['sql', 80]] },
  { key: 'sneha', name: 'Sneha Kulkarni', email: 'sneha@skillbridge.dev', headline: 'Python & data engineer', location: 'Pune', skills: ['python', 'django', 'sql', 'machine learning'], rate: 1400, years: 4, hours: 30, bio: 'Data pipelines, dashboards and the occasional ML model that actually ships.', badges: [['python', 100], ['sql', 100]] },
  { key: 'kabir', name: 'Kabir Singh', email: 'kabir@skillbridge.dev', headline: 'Mobile developer · React Native', location: 'Delhi', skills: ['react native', 'react', 'javascript', 'firebase'], rate: 1100, years: 2, hours: 35, bio: 'Cross-platform apps with a native feel. Two apps live on the Play Store.', badges: [['javascript', 60]] },
  { key: 'fatima', name: 'Fatima Sheikh', email: 'fatima@skillbridge.dev', headline: 'UI/UX designer', location: 'Mumbai', skills: ['figma', 'ui/ux', 'css', 'html'], rate: 1000, years: 3, hours: 25, bio: 'I turn messy requirements into calm, usable interfaces. Research first, pixels second.', badges: [['css', 80]] },
  { key: 'dev', name: 'Dev Patel', email: 'dev@skillbridge.dev', headline: 'Junior web developer', location: 'Ahmedabad', skills: ['javascript', 'html', 'css', 'react'], rate: 600, years: 1, hours: 40, bio: 'Recent graduate eager to learn. Comfortable with React basics and responsive layouts.', badges: [] },
  { key: 'lakshmi', name: 'Lakshmi Reddy', email: 'lakshmi@skillbridge.dev', headline: 'DevOps & cloud engineer', location: 'Bengaluru', skills: ['docker', 'kubernetes', 'aws', 'node.js'], rate: 2200, years: 8, hours: 15, bio: 'CI/CD, observability, and getting your cloud bill under control.', badges: [['node.js', 80]] },
  { key: 'rohan', name: 'Rohan Das', email: 'rohan@skillbridge.dev', headline: 'Vue & Laravel developer', location: 'Kolkata', skills: ['vue', 'php', 'mysql', 'javascript'], rate: 900, years: 4, hours: 30, bio: 'Pragmatic full-stack work on Vue frontends and PHP backends.', badges: [] },
];

const jobs = [
  { key: 'kirana', client: 'ananya', title: 'React developer for store-owner dashboard', category: 'Web Development', skills: ['react', 'node.js', 'postgresql'], min: 900, max: 1500, level: 'mid', hours: 25, description: 'We need a dashboard where kirana store owners can update stock, see orders and track daily sales. Backend is Node + Postgres; you will build the React frontend and a few API endpoints.' },
  { key: 'landing', client: 'ananya', title: 'Landing page redesign with Tailwind', category: 'Design', skills: ['css', 'tailwind', 'figma'], min: 700, max: 1200, level: 'entry', hours: 10, description: 'Our landing page looks like 2015. Looking for someone to redesign it in Figma and build it with Tailwind. Should load fast on cheap Android phones.' },
  { key: 'ledger', client: 'vikram', title: 'Backend engineer for GST invoicing API', category: 'Backend', skills: ['node.js', 'postgresql', 'docker'], min: 1300, max: 2000, level: 'senior', hours: 30, description: 'Build a REST API that generates GST-compliant invoices, stores them in Postgres and exports PDFs. Must write tests and Docker setup.' },
  { key: 'analytics', client: 'vikram', title: 'Python data pipeline for transaction analytics', category: 'Data', skills: ['python', 'sql'], min: 1000, max: 1600, level: 'mid', hours: 20, description: 'Nightly job that pulls transactions, cleans them and loads summary tables used by our dashboards.' },
  { key: 'clinic', client: 'meera', title: 'React Native app for clinic appointments', category: 'Mobile', skills: ['react native', 'javascript', 'firebase'], min: 900, max: 1400, level: 'mid', hours: 30, description: 'Patients book, reschedule and get reminders for clinic visits. Firebase backend already exists.' },
  { key: 'nextjs', client: 'meera', title: 'Next.js frontend for doctor directory', category: 'Web Development', skills: ['nextjs', 'typescript', 'css'], min: 1200, max: 1900, level: 'senior', hours: 20, description: 'SEO-friendly doctor directory with search, filters and profile pages. TypeScript required.' },
  { key: 'bugfix', client: 'ananya', title: 'Fix responsive bugs on checkout flow', category: 'Web Development', skills: ['javascript', 'css', 'html'], min: 500, max: 900, level: 'entry', hours: 8, description: 'A handful of layout bugs on mobile checkout. Good first project for someone detail-oriented.' },
  // finished work, so trust scores have real history
  { key: 'done1', client: 'vikram', title: 'Invoice PDF export service', category: 'Backend', skills: ['node.js', 'postgresql'], min: 1200, max: 1800, level: 'mid', hours: 20, status: 'completed', hired: 'rahul', description: 'Generate and store invoice PDFs from order data. Completed project.' },
  { key: 'done2', client: 'ananya', title: 'Order tracking page in React', category: 'Web Development', skills: ['react', 'css'], min: 900, max: 1400, level: 'mid', hours: 20, status: 'completed', hired: 'arjun', description: 'Customer-facing order tracking page with live status. Completed project.' },
  { key: 'done3', client: 'meera', title: 'Accessibility audit and fixes', category: 'Web Development', skills: ['react', 'css'], min: 1400, max: 2000, level: 'senior', hours: 15, status: 'completed', hired: 'priya', description: 'Audit and fix WCAG issues across the booking flow. Completed project.' },
  { key: 'done4', client: 'vikram', title: 'Sales dashboard data model', category: 'Data', skills: ['python', 'sql'], min: 1000, max: 1500, level: 'mid', hours: 20, status: 'completed', hired: 'sneha', description: 'Design the warehouse tables behind our sales dashboard. Completed project.' },
  { key: 'wip', client: 'meera', title: 'Clinic booking API hardening', category: 'Backend', skills: ['node.js', 'docker'], min: 1300, max: 2000, level: 'mid', hours: 20, status: 'in_progress', hired: 'lakshmi', description: 'Add rate limiting, logging and health checks to our booking API.' },
];

const reviews = [
  ['done1', 'vikram', 'rahul', 5, 'Rahul shipped ahead of schedule and documented everything. Would hire again.'],
  ['done1', 'rahul', 'vikram', 5, 'Clear spec and quick feedback. Great client.'],
  ['done2', 'ananya', 'arjun', 5, 'Arjun understood the problem better than we did. The tracking page is our most-used screen now.'],
  ['done2', 'arjun', 'ananya', 4, 'Good collaboration, requirements changed a bit midway but Ananya was fair about it.'],
  ['done3', 'meera', 'priya', 5, 'Thorough, kind, and taught our team a lot about accessibility.'],
  ['done4', 'vikram', 'sneha', 4, 'Solid data model. Took a few extra days but the result was worth it.'],
];

const proposals = [
  ['kirana', 'arjun', 1200, 'I have built two inventory dashboards in React with Node APIs. I can start with the orders view and have something you can click through in the first week.'],
  ['kirana', 'dev', 650, 'I am a junior developer but I learn fast and I am comfortable with React. I would love to work on this dashboard and can commit 40 hours a week.'],
  ['kirana', 'rohan', 950, 'I mostly work in Vue, but the concepts carry over and I have done several admin dashboards backed by SQL databases.'],
  ['ledger', 'rahul', 1600, 'Invoicing APIs are exactly what I did for my last client (see my review!). I will include tests and a docker-compose setup from day one.'],
  ['analytics', 'sneha', 1300, 'I have built nightly ETL jobs in Python for two fintechs. Happy to share examples of how I structure and monitor them.'],
];

// [from, to, minutesAgo, body]
const messages = [
  ['ananya', 'arjun', 300, 'Hi Arjun! Saw your proposal for the store dashboard. Do you have time for a quick chat this week?'],
  ['arjun', 'ananya', 290, 'Hi Ananya, yes definitely. Thursday afternoon works for me.'],
  ['ananya', 'arjun', 280, 'Perfect. Could you also look at the landing page job? Curious what you think.'],
  ['arjun', 'ananya', 270, 'Sure, I will take a look tonight and send some notes.'],
  ['vikram', 'rahul', 600, 'Rahul, we have a new invoicing project. Interested?'],
  ['rahul', 'vikram', 590, 'Always! Just sent a proposal.'],
  ['vikram', 'rahul', 500, 'Great, reviewing it now.'],
  ['vikram', 'rahul', 400, 'Can you start Monday?'],
  ['rahul', 'vikram', 395, 'Yes, Monday works.'],
];

const levelFor = (s) => (s === 100 ? 'Expert' : s >= 80 ? 'Advanced' : 'Verified');

export async function seedIfEmpty({ log = console.log } = {}) {
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM users');
  if (rows[0].n > 0) return false;

  const hash = await bcrypt.hash('demo1234', 10);
  const ids = {};
  const jobIds = {};
  const daysAgo = (d) => new Date(Date.now() - d * 86400e3);

  await withTransaction(async (db) => {
    for (const [i, c] of clients.entries()) {
      const { rows: r } = await db.query(
        `INSERT INTO users (name, email, password_hash, role, headline, bio, location, created_at)
         VALUES ($1, $2, $3, 'client', $4, $5, $6, $7) RETURNING id`,
        [c.name, c.email, hash, c.headline, c.bio, c.location, daysAgo(120 - i)],
      );
      ids[c.key] = r[0].id;
    }

    for (const [i, f] of freelancers.entries()) {
      const { rows: r } = await db.query(
        `INSERT INTO users (name, email, password_hash, role, headline, bio, location, skills, hourly_rate, years_experience, availability_hours, created_at)
         VALUES ($1, $2, $3, 'freelancer', $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
        [f.name, f.email, hash, f.headline, f.bio, f.location, f.skills, f.rate, f.years, f.hours, daysAgo(100 - i * 5)],
      );
      ids[f.key] = r[0].id;
      for (const [skill, score] of f.badges) {
        await db.query('INSERT INTO skill_badges (user_id, skill, score, level, earned_at) VALUES ($1, $2, $3, $4, $5)', [
          r[0].id, skill, score, levelFor(score), daysAgo(30 + i),
        ]);
      }
    }

    for (const [i, j] of jobs.entries()) {
      const { rows: r } = await db.query(
        `INSERT INTO jobs (client_id, title, description, category, skills, budget_min, budget_max, experience_level, hours_per_week, status, hired_freelancer_id, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`,
        [ids[j.client], j.title, j.description, j.category, j.skills, j.min, j.max, j.level, j.hours, j.status || 'open', j.hired ? ids[j.hired] : null, daysAgo(j.status ? 60 - i : 12 - i)],
      );
      jobIds[j.key] = r[0].id;
      if (j.hired) {
        await db.query(`INSERT INTO proposals (job_id, freelancer_id, cover_letter, bid_rate, status) VALUES ($1, $2, $3, $4, 'accepted')`, [
          r[0].id, ids[j.hired], 'Happy to take this on — I have done very similar work before.', j.max - 100,
        ]);
      }
    }

    for (const [job, from, to, rating, comment] of reviews) {
      await db.query('INSERT INTO reviews (job_id, reviewer_id, reviewee_id, rating, comment) VALUES ($1, $2, $3, $4, $5)', [
        jobIds[job], ids[from], ids[to], rating, comment,
      ]);
    }

    for (const [job, who, rate, letter] of proposals) {
      await db.query('INSERT INTO proposals (job_id, freelancer_id, cover_letter, bid_rate) VALUES ($1, $2, $3, $4)', [jobIds[job], ids[who], letter, rate]);
    }

    for (const [from, to, mins, body] of messages) {
      await db.query('INSERT INTO messages (sender_id, recipient_id, body, created_at, read_at) VALUES ($1, $2, $3, $4, $4)', [
        ids[from], ids[to], body, new Date(Date.now() - mins * 60e3),
      ]);
    }
  });

  log(`seeded demo data: ${clients.length + freelancers.length} users, ${jobs.length} jobs`);
  return true;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  migrate()
    .then(() => seedIfEmpty())
    .then(() => pool.end())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
