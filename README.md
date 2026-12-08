# SkillBridge

**A freelance marketplace where the match score explains itself.**

[Live app](https://skillbridge-web-ldyu.onrender.com) · [How the scores work](docs/scoring.md) · [Architecture](docs/architecture.md) · [API](docs/api.md)

![SkillBridge home page](docs/screenshots/home.png)

## Why I built this

Most freelance platforms rank people by keyword overlap and star ratings. As a client you get a list
and no idea why person #1 is above person #2. As a new freelancer you get buried, because one lucky
5★ review from someone else beats your actual skills.

I wanted to try the opposite: every ranking should come with its working shown, and skills should
be something you prove rather than type. SkillBridge started as a single-file React + Firebase demo;
this version is a rewrite with a real backend so the scoring could live on the server where it can't
be tampered with.

## What's different about it

**1. Explainable SkillMatch.** Every freelancer gets a score out of 100 for every job, split into five
fixed parts (skills 45, budget 20, experience 15, availability 10, trust 10). The UI draws it as one
stacked bar, and "Why this score?" lists each part with a plain-English reason, like *"₹1200/hr is
inside the ₹900–1500 budget"* or *"No Next.js, but knows React (partial credit)"*. Clients see
applicants ranked this way, and freelancers see their score on every job before they apply.

**2. Skill-proof badges.** Freelancers take a short timed quiz (5 random questions, 150 seconds) to
verify a skill. Questions and the timer are controlled by the server, and the answer key never reaches the
browser. A verified skill counts in full towards SkillMatch, while a merely claimed one counts 60%.

**3. Trust score with sources.** A 0–100 reputation number built from a Bayesian review average, badges,
completed jobs, how often you reply to chats within 24 hours, and profile completeness. Each component
is shown, so a new freelancer can see exactly what to do next.

**4. Real-time chat.** Socket.IO with typing indicators, online status and read receipts. Messages
are saved before they're delivered, and reply times feed into the trust score.

| Ranked applicants with breakdown | Freelancer's job feed |
|---|---|
| ![Candidates](docs/screenshots/candidates.png) | ![Jobs](docs/screenshots/jobs.png) |
| **Profile with trust score and badges** | **Live chat** |
| ![Profile](docs/screenshots/profile.png) | ![Chat](docs/screenshots/chat.png) |

## Try it

Open the [live app](https://skillbridge-web-ldyu.onrender.com) and click **I'm hiring** or **I'm a freelancer** on the home page,
or log in with:

| Role | Email | Password |
|---|---|---|
| Client | `client@skillbridge.dev` | `demo1234` |
| Freelancer | `freelancer@skillbridge.dev` | `demo1234` |

Tip: open the client in one browser and the freelancer in a private window, then message each other.

> It's on free hosting, so the API goes to sleep after 15 minutes of no traffic. The first load can
> take ~30 seconds; the site tells you when that's happening.

## Tech stack

| Part | Choice | Why |
|---|---|---|
| Frontend | React 18, Vite, React Router | Fast builds, no UI framework, hand-written CSS |
| Backend | Node.js, Express, Socket.IO | One process serves REST and WebSockets |
| Database | PostgreSQL (Neon) | Scores need joins and aggregates, which a document store made awkward |
| Validation / auth | zod, JWT, bcrypt, helmet, rate limiting | |
| Tests | `node:test` + supertest, GitHub Actions | Unit tests for the scoring, API tests against real Postgres |
| Hosting | Render (static site + web service), Neon | All free tier |

## Project structure

```
backend/    Express API, Socket.IO chat, SQL migrations, tests
frontend/   React app (Vite)
docs/       scoring explained, architecture, API reference, screenshots
render.yaml deploys both services to Render in one go
```

More detail in [docs/architecture.md](docs/architecture.md).

## Running it locally

You need Node 20+ and Postgres (or Docker).

```bash
git clone https://github.com/shrinidhideepa8-cmd/skillbridge.git
cd skillbridge

# 1. database
docker compose up -d            # or use your own Postgres

# 2. API on :4000 (creates tables and demo data on first start)
cd backend
cp .env.example .env
npm install
npm run dev

# 3. web app on :5173 (in a second terminal)
cd frontend
cp .env.example .env
npm install
npm run dev
```

Run the tests with `npm test` inside `backend/`. The API tests need `DATABASE_URL` and skip themselves without it.

## How it's deployed

- **Database:** a free Postgres database on [Neon](https://neon.tech).
- **App:** [Render](https://render.com) reads `render.yaml` and creates two services, the API (Node web service)
  and the React site (static site). The only value set by hand is `DATABASE_URL`; the JWT secret is generated.
- **Deploys:** every push to `main` redeploys both services automatically, and GitHub Actions runs the tests.

To host your own copy, fork the repo, create a Neon database, then choose **New → Blueprint** on Render,
pick your fork and paste the Neon connection string when asked for `DATABASE_URL`.

## What I'd do next

- Learn the SkillMatch weights from which candidates clients actually hire.
- Milestone payments with an escrow-style ledger.
- More question banks and question rotation so badges stay meaningful.
- Cache trust scores once there are thousands of freelancers.

## What I learned

Designing a score people can argue with is harder than designing one that's merely accurate: every
factor needs a reason a non-technical client would accept. I also learned to keep business logic in
plain functions (`services/`) away from Express, which made it testable. And moving from Firestore to
Postgres taught me where each kind of database actually fits.

---

Made by Shrinidhi S.K. Released under the [MIT License](LICENSE).
