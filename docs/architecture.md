# Architecture

```mermaid
flowchart LR
  B[Browser<br/>React + Vite] -- REST /api --> A[Express API]
  B <-- Socket.IO --> A
  A -- SQL --> D[(PostgreSQL)]
  subgraph Render
    S[Static site<br/>frontend/dist]
    A
  end
  subgraph Neon
    D
  end
  S -. serves .-> B
```

## Folders

```
skillbridge/
├── backend/
│   ├── src/
│   │   ├── app.js              Express app (routes, middleware), no network listen — easy to test
│   │   ├── index.js            boots: migrate → seed demo data → HTTP + Socket.IO
│   │   ├── config.js           environment variables in one place
│   │   ├── db/
│   │   │   ├── migrations/     plain .sql files, applied once in name order
│   │   │   ├── migrate.js      ~40-line migration runner
│   │   │   └── seed.js         demo users, jobs, reviews, chats
│   │   ├── middleware/         auth (JWT), validation (zod), error handling
│   │   ├── routes/             auth, jobs, freelancers, assessments, chat
│   │   ├── services/           the interesting logic — pure functions, no Express
│   │   │   ├── skillmatch.js   explainable match score
│   │   │   ├── trust.js        trust score
│   │   │   ├── skills.js       skill aliases + related skills
│   │   │   ├── questionBank.js skill-test questions + grading
│   │   │   └── profiles.js     batches the DB reads the scores need
│   │   └── sockets/chat.js     real-time chat
│   └── test/                   node:test unit + API tests
├── frontend/
│   └── src/
│       ├── pages/              one file per screen
│       ├── components/         Ledger bar, TrustMeter, Layout, small UI bits
│       ├── context/            logged-in user
│       └── lib/                fetch wrapper, socket, formatting
├── docs/
└── render.yaml                 deploys both services
```

## Decisions worth explaining

**Scores are computed on read, not stored.** SkillMatch and the trust score are pure functions over data
that already exists (skills, badges, reviews, messages). Computing them per request means they can never go
stale, and changing a weight is a one-line code change with no data migration. With a few hundred users
this is cheap; `profiles.js` gathers everything for a whole list of freelancers in four queries rather than
four per person. If the platform grew, the trust score would be the first thing to cache.

**Business logic lives in `services/` with no Express or database imports** (except `profiles.js`, which
is the data-loading layer). That is what makes `skillmatch.js` and `trust.js` testable with plain inputs.

**Skill tests can't be cheated from the browser.** The server picks the questions, stores which ones were
asked in `assessment_attempts`, never sends the answer key, and checks the elapsed time itself on submit.
A 12-hour cooldown stops brute-forcing by retrying.

**Chat stores first, then emits.** A message is inserted in Postgres and only then pushed to the
recipient's Socket.IO room (`user:<id>`), so offline users still get it next time they open the inbox.
Messages are also the input for the "responsiveness" part of the trust score.

**Postgres over Firestore.** The first version of this project used Firebase. Matching and trust need
joins and aggregates (reviews per user, replies within 24 hours), which are one SQL query each but awkward
in a document store.

## Free-tier hosting notes

- Render's free web service sleeps after 15 minutes without traffic; the first request takes ~30–50 s.
  The frontend pings `/api/health` on load and shows a "waking up" note if it's slow.
- The static frontend is on Render's CDN and never sleeps.
- Neon's free Postgres doesn't expire (Render's free database is deleted after 30 days).
