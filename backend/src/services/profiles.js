import { query } from '../db/pool.js';
import { trustScore } from './trust.js';

// Columns that are safe to send to any visitor
export const PUBLIC_USER_COLUMNS = `
  u.id, u.name, u.role, u.headline, u.bio, u.location, u.skills,
  u.hourly_rate, u.years_experience, u.availability_hours, u.created_at`;

export async function getBadges(userIds) {
  if (!userIds.length) return new Map();
  const { rows } = await query(
    'SELECT user_id, skill, score, level, earned_at FROM skill_badges WHERE user_id = ANY($1) ORDER BY score DESC',
    [userIds],
  );
  const map = new Map(userIds.map((id) => [id, []]));
  rows.forEach((r) => map.get(r.user_id).push(r));
  return map;
}

/**
 * Collect every signal the trust score needs for a batch of users in four queries
 * (instead of N×4 when listing freelancers).
 */
export async function getTrustInputs(users) {
  const ids = users.map((u) => u.id);
  if (!ids.length) return new Map();

  const [badges, ratings, completed, replies] = await Promise.all([
    getBadges(ids),
    query('SELECT reviewee_id AS id, array_agg(rating) AS ratings FROM reviews WHERE reviewee_id = ANY($1) GROUP BY reviewee_id', [ids]),
    query(
      `SELECT hired_freelancer_id AS id, count(*)::int AS n FROM jobs
       WHERE status = 'completed' AND hired_freelancer_id = ANY($1) GROUP BY hired_freelancer_id`,
      [ids],
    ),
    // For each message a user received: did they send any reply to that person within 24h?
    query(
      `SELECT m.recipient_id AS id,
              count(*)::int AS received,
              count(*) FILTER (WHERE EXISTS (
                SELECT 1 FROM messages r
                WHERE r.sender_id = m.recipient_id AND r.recipient_id = m.sender_id
                  AND r.created_at > m.created_at AND r.created_at <= m.created_at + interval '24 hours'
              ))::int AS answered
       FROM messages m WHERE m.recipient_id = ANY($1) GROUP BY m.recipient_id`,
      [ids],
    ),
  ]);

  const ratingMap = new Map(ratings.rows.map((r) => [r.id, r.ratings]));
  const completedMap = new Map(completed.rows.map((r) => [r.id, r.n]));
  const replyMap = new Map(replies.rows.map((r) => [r.id, r]));

  return new Map(
    users.map((u) => {
      const rep = replyMap.get(u.id);
      return [
        u.id,
        {
          badges: badges.get(u.id) || [],
          ratings: ratingMap.get(u.id) || [],
          completedJobs: completedMap.get(u.id) || 0,
          // need at least 3 received messages before the rate means anything
          replyRate: rep && rep.received >= 3 ? rep.answered / rep.received : null,
          profile: u,
        },
      ];
    }),
  );
}

export async function withTrust(users) {
  const inputs = await getTrustInputs(users);
  return users.map((u) => {
    const input = inputs.get(u.id);
    const trust = trustScore(input);
    const reviewCount = input.ratings.length;
    const avgRating = reviewCount ? input.ratings.reduce((a, b) => a + b, 0) / reviewCount : null;
    return {
      ...u,
      badges: input.badges,
      trust,
      reviewCount,
      avgRating: avgRating && Math.round(avgRating * 10) / 10,
      completedJobs: input.completedJobs,
    };
  });
}
