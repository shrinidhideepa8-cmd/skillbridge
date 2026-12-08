# How the scores work

Both scores are deliberately simple enough to explain on a whiteboard. Every number the UI shows comes
from the code in `backend/src/services/`.

## SkillMatch (0–100)

| Factor       | Max | Rule |
|--------------|----:|------|
| Skills       |  45 | For each required skill: badge-verified = 1.0 credit, listed on profile = 0.6, a related skill = partial credit (e.g. React for a Next.js job = 0.7 × 0.6 if only claimed). Points = 45 × credit ÷ number of required skills. |
| Budget       |  20 | Rate inside the job's range = full. Above: loses 2% of the factor per 1% over. Below: loses only 0.5% per 1% under (cheaper is less of a problem than pricier). |
| Experience   |  15 | Entry 0–2 yrs, mid 2–5, senior 5+. Inside = full; under = years ÷ minimum; over = 85% (probably overqualified, still fine). |
| Availability |  10 | Free hours ÷ hours needed, capped at 1. |
| Trust        |  10 | Trust score ÷ 10. |

Skills are normalised before comparing (`ReactJS`, `react.js` and `React` are the same skill) using the alias
table in `skills.js`.

**Worked example.** Job needs React, Node.js, PostgreSQL at ₹900–1,500/hr, mid level, 25 hrs/week.
Arjun has all three skills on his profile with a React badge, charges ₹1,200, has 3 years and 30 free hours,
trust 61.

- Skills: (1.0 + 0.6 + 0.6) ÷ 3 = 0.733 → 33.0
- Budget: inside the range → 20
- Experience: 3 yrs is mid → 15
- Availability: 30 ≥ 25 → 10
- Trust: 61 ÷ 10 → 6.1
- **Total 84** ("Excellent match" is 80+)

Why weights instead of machine learning? There is no hiring history to train on yet, and the whole point
is that a client can see *why* someone ranks first. A learned model could later tune these weights.

## Trust score (0–100)

| Component      | Max | Rule |
|----------------|----:|------|
| Reviews        |  35 | Bayesian average: (3 × 3.5 + sum of ratings) ÷ (3 + number of reviews), mapped from 1–5★ to 0–35. |
| Verified skills|  25 | 9 points per badge × quiz score %, capped at 25. |
| Track record   |  20 | 5 per completed job, capped at 20. |
| Responsiveness |  10 | Share of received messages answered within 24 h (needs 3+ messages; otherwise a neutral 5). |
| Profile        |  10 | 2 each for headline, bio ≥ 40 chars, 3+ skills, hourly rate, city. |

The Bayesian average is the key idea: it treats every freelancer as if they already had three 3.5★ reviews.
One 5★ review only lifts you to 3.9★, while twenty 4.8★ reviews get you to ~4.63★. This stops brand-new
profiles from outranking proven ones on a single lucky review.

Tiers: New < 45 ≤ Rising < 65 ≤ Trusted < 80 ≤ Top rated.

## Skill badges

5 random questions from a bank of 6 per skill, 150 seconds (+10 s grace for network lag), pass mark 60%.
Levels: 60–79 Verified, 80–99 Advanced, 100 Expert. Retakes after 12 hours keep the best score.
