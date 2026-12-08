/*
 * Trust score (0–100) — a transparent reputation number.
 *
 * Star averages are easy to game: one 5★ review looks better than
 * forty 4.8★ ones. The trust score instead blends five signals and
 * shows each one, so a new freelancer can see exactly how to improve.
 *
 * Component        Max  How it's earned
 * reviews           35  Bayesian average rating (pulls small samples toward 3.5★)
 * verified skills   25  passed skill assessments, weighted by quiz score
 * track record      20  completed jobs (5 pts each, capped)
 * responsiveness    10  share of chats answered within 24 h
 * profile           10  headline, bio, 3+ skills, rate, location filled in
 */

export const PRIOR_RATING = 3.5;
export const PRIOR_WEIGHT = 3;

export function bayesianRating(ratings) {
  const n = ratings.length;
  const sum = ratings.reduce((a, b) => a + b, 0);
  return (PRIOR_WEIGHT * PRIOR_RATING + sum) / (PRIOR_WEIGHT + n);
}

export function trustScore({ ratings = [], badges = [], completedJobs = 0, replyRate = null, profile = {} }) {
  const adjusted = bayesianRating(ratings);
  const reviewPts = ((adjusted - 1) / 4) * 35;

  const badgePts = Math.min(25, badges.reduce((sum, b) => sum + (b.score / 100) * 9, 0));

  const trackPts = Math.min(20, completedJobs * 5);

  // No chat history yet → neutral half marks instead of punishing new users
  const replyPts = replyRate == null ? 5 : replyRate * 10;

  const checks = [
    Boolean(profile.headline),
    (profile.bio || '').length >= 40,
    (profile.skills || []).length >= 3,
    profile.hourly_rate != null,
    Boolean(profile.location),
  ];
  const profilePts = (checks.filter(Boolean).length / checks.length) * 10;

  const components = [
    {
      key: 'reviews',
      label: 'Client reviews',
      points: reviewPts,
      max: 35,
      detail: ratings.length
        ? `${ratings.length} review${ratings.length > 1 ? 's' : ''}, adjusted avg ${adjusted.toFixed(2)}★`
        : 'No reviews yet — starts at a neutral 3.5★',
    },
    {
      key: 'skills',
      label: 'Verified skills',
      points: badgePts,
      max: 25,
      detail: badges.length ? `${badges.length} skill badge${badges.length > 1 ? 's' : ''} earned` : 'Take a skill test to earn badges',
    },
    {
      key: 'track',
      label: 'Track record',
      points: trackPts,
      max: 20,
      detail: `${completedJobs} completed job${completedJobs === 1 ? '' : 's'}`,
    },
    {
      key: 'response',
      label: 'Responsiveness',
      points: replyPts,
      max: 10,
      detail: replyRate == null ? 'Not enough chats yet' : `Replies to ${Math.round(replyRate * 100)}% of chats within 24 h`,
    },
    {
      key: 'profile',
      label: 'Profile completeness',
      points: profilePts,
      max: 10,
      detail: `${checks.filter(Boolean).length} of ${checks.length} profile sections filled`,
    },
  ].map((c) => ({ ...c, points: Math.round(c.points * 10) / 10 }));

  const score = Math.round(components.reduce((s, c) => s + c.points, 0));
  return { score, tier: tierFor(score), components };
}

export function tierFor(score) {
  if (score >= 80) return 'Top rated';
  if (score >= 65) return 'Trusted';
  if (score >= 45) return 'Rising';
  return 'New';
}
