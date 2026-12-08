# API reference

Base URL: `/api`. Send `Authorization: Bearer <token>` for routes marked 🔒.
Errors always look like `{ "error": "message" }`.

## Auth

| Method | Path | Body | Notes |
|---|---|---|---|
| POST | `/auth/register` | `{ name, email, password, role }` | role is `client` or `freelancer`. Returns `{ token, user }` |
| POST | `/auth/login` | `{ email, password }` | Returns `{ token, user }` |
| GET 🔒 | `/auth/me` | | |
| PATCH 🔒 | `/auth/me` | any of `name, headline, bio, location, skills, hourly_rate, years_experience, availability_hours` | |

## Jobs

| Method | Path | Notes |
|---|---|---|
| GET | `/jobs?q=&category=&skill=&status=open&sort=newest\|match\|budget` | Freelancers get a `match` object on every job |
| GET | `/jobs/categories` | Open-job counts per category |
| GET 🔒 | `/jobs/mine` | Client: jobs I posted. Freelancer: jobs I applied to |
| GET | `/jobs/:id` | Freelancer: adds `match` and `myProposal`. Owner: adds `proposals`, ranked by match |
| GET 🔒 | `/jobs/:id/matches` | Owner only. Top 10 freelancers on the platform with explanations |
| POST 🔒 | `/jobs` | Client only |
| POST 🔒 | `/jobs/:id/proposals` | Freelancer. `{ cover_letter, bid_rate }` |
| POST 🔒 | `/jobs/:id/proposals/:pid/accept` | Owner. Hires; declines the rest; job → in_progress |
| POST 🔒 | `/jobs/:id/proposals/:pid/decline` | Owner |
| POST 🔒 | `/jobs/:id/complete` | Owner. job → completed |
| POST 🔒 | `/jobs/:id/reviews` | Client or hired freelancer, after completion. `{ rating, comment }` |

A `match` object:

```json
{
  "score": 84,
  "verdict": "Excellent match",
  "breakdown": [{ "key": "skills", "weight": 45, "points": 33, "note": "3 of 3 required skills, 1 verified" }, "…"],
  "matched": [{ "skill": "React", "verified": true }],
  "partial": [{ "skill": "Next.js", "via": "React", "credit": 0.7 }],
  "missing": ["Docker"],
  "highlights": [{ "type": "good", "text": "Verified in React" }]
}
```

## Freelancers

| Method | Path | Notes |
|---|---|---|
| GET | `/freelancers?q=&skill=&verified=true&sort=trust\|rate_low\|rate_high\|newest` | Each includes `badges` and `trust` |
| GET | `/freelancers/:id` | `{ profile, reviews }` |

## Skill tests 🔒 (freelancers)

| Method | Path | Notes |
|---|---|---|
| GET | `/assessments` | Each skill with badge, last score, retry time |
| POST | `/assessments/:skill/start` | Returns 5 questions without answers + `attemptId` |
| POST | `/assessments/attempts/:id/submit` | `{ answers: { questionId: optionIndex } }` |

## Chat 🔒

| Method | Path |
|---|---|
| GET | `/chat/conversations` |
| GET | `/chat/:userId/messages` (also marks them read) |

Socket.IO (connect with `auth: { token }`):

| Event | Direction | Payload |
|---|---|---|
| `message:send` | client → server | `{ to, body }`, ack `{ message }` or `{ error }` |
| `message:new` | server → both users | message row |
| `typing` | both ways | `{ to }` / `{ from }` |
| `message:read` / `message:seen` | client → server / server → sender | `{ from }` / `{ by }` |
| `presence` | server → all | `{ userId, online }` |
| `presence:check` | client → server | array of ids, ack with the online ones |

## Other

`GET /health` (used by Render), `GET /stats` (homepage numbers).
