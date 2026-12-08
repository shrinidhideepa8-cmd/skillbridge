import { normalizeSkill, normalizeSkills, relatedCredit, displaySkill } from './skills.js';

/*
 * SkillMatch — an explainable job ↔ freelancer score (0–100).
 *
 * Most marketplaces rank by keyword overlap and never tell you why.
 * Here every point is accounted for, so the UI can show a breakdown
 * like "+38 skills (React verified, Node.js claimed), −6 over budget".
 *
 * Factor          Weight  Idea
 * skills            45    each required skill: verified badge = 1.0, claimed = 0.6,
 *                         closely related skill = partial credit
 * budget            20    hourly rate inside the job's range = full marks
 * experience        15    years vs the level the client asked for
 * availability      10    weekly hours vs what the job needs
 * trust             10    the freelancer's trust score, scaled
 */

export const WEIGHTS = { skills: 45, budget: 20, experience: 15, availability: 10, trust: 10 };

const VERIFIED_CREDIT = 1;
const CLAIMED_CREDIT = 0.6;
const EXPERIENCE_RANGES = { entry: [0, 2], mid: [2, 5], senior: [5, Infinity] };

const round1 = (n) => Math.round(n * 10) / 10;
const clamp01 = (n) => Math.max(0, Math.min(1, n));

export function scoreSkills(jobSkills, freelancerSkills, verifiedSkills = []) {
  const required = normalizeSkills(jobSkills);
  const claimed = new Set(normalizeSkills(freelancerSkills));
  const verified = new Set(normalizeSkills(verifiedSkills));
  const have = new Set([...claimed, ...verified]);

  if (required.length === 0) {
    return { ratio: 1, matched: [], partial: [], missing: [] };
  }

  const matched = [];
  const partial = [];
  const missing = [];
  let credit = 0;

  for (const skill of required) {
    if (verified.has(skill)) {
      credit += VERIFIED_CREDIT;
      matched.push({ skill: displaySkill(skill), verified: true });
      continue;
    }
    if (claimed.has(skill)) {
      credit += CLAIMED_CREDIT;
      matched.push({ skill: displaySkill(skill), verified: false });
      continue;
    }
    // best related skill they have, discounted further if it's only claimed
    let best = 0;
    let via = null;
    for (const h of have) {
      const c = relatedCredit(skill, h) * (verified.has(h) ? 1 : CLAIMED_CREDIT);
      if (c > best) {
        best = c;
        via = h;
      }
    }
    if (best > 0) {
      credit += best;
      partial.push({ skill: displaySkill(skill), via: displaySkill(via), credit: round1(best) });
    } else {
      missing.push(displaySkill(skill));
    }
  }

  return { ratio: credit / required.length, matched, partial, missing };
}

export function scoreBudget(rate, min, max) {
  if (rate == null) return { ratio: 0.5, note: 'No hourly rate set' };
  if (rate >= min && rate <= max) return { ratio: 1, note: `₹${rate}/hr is inside the ₹${min}–${max} budget` };
  if (rate < min) {
    // cheaper than expected is fine, but a very low rate can signal a mismatch
    const gap = (min - rate) / min;
    return { ratio: clamp01(1 - gap * 0.5), note: `₹${rate}/hr is below the budget range` };
  }
  const over = (rate - max) / max;
  return { ratio: clamp01(1 - over * 2), note: `₹${rate}/hr is ${Math.round(over * 100)}% above the budget` };
}

export function scoreExperience(years, level) {
  const [lo, hi] = EXPERIENCE_RANGES[level] || EXPERIENCE_RANGES.mid;
  if (years >= lo && years <= hi) return { ratio: 1, note: `${years} yrs fits a ${level}-level role` };
  if (years < lo) return { ratio: clamp01(years / lo), note: `${years} yrs is under the ${lo}+ yrs expected` };
  return { ratio: 0.85, note: `${years} yrs — likely overqualified for ${level} level` };
}

export function scoreAvailability(hoursFree, hoursNeeded) {
  if (!hoursNeeded) return { ratio: 1, note: 'No weekly commitment given' };
  const ratio = clamp01(hoursFree / hoursNeeded);
  return {
    ratio,
    note: ratio >= 1 ? `${hoursFree} hrs/week free, job needs ${hoursNeeded}` : `Only ${hoursFree} of ${hoursNeeded} hrs/week available`,
  };
}

export function skillMatch(job, freelancer, { verifiedSkills = [], trustScore = 50 } = {}) {
  const skills = scoreSkills(job.skills, freelancer.skills, verifiedSkills);
  const budget = scoreBudget(freelancer.hourly_rate, job.budget_min, job.budget_max);
  const experience = scoreExperience(freelancer.years_experience ?? 0, job.experience_level);
  const availability = scoreAvailability(freelancer.availability_hours ?? 0, job.hours_per_week);
  const trust = { ratio: clamp01(trustScore / 100), note: `Trust score ${trustScore}/100` };

  const factors = { skills, budget, experience, availability, trust };
  const breakdown = Object.entries(WEIGHTS).map(([key, weight]) => ({
    key,
    weight,
    points: round1(factors[key].ratio * weight),
    note: key === 'skills' ? describeSkills(skills) : factors[key].note,
  }));

  const score = Math.round(breakdown.reduce((sum, f) => sum + f.points, 0));

  return {
    score,
    verdict: verdictFor(score),
    breakdown,
    matched: skills.matched,
    partial: skills.partial,
    missing: skills.missing,
    highlights: buildHighlights(skills, breakdown),
  };
}

function describeSkills({ matched, partial, missing }) {
  const v = matched.filter((m) => m.verified).length;
  const parts = [`${matched.length} of ${matched.length + partial.length + missing.length} required skills`];
  if (v) parts.push(`${v} verified`);
  if (partial.length) parts.push(`${partial.length} related`);
  return parts.join(', ');
}

export function verdictFor(score) {
  if (score >= 80) return 'Excellent match';
  if (score >= 65) return 'Strong match';
  if (score >= 50) return 'Possible match';
  return 'Weak match';
}

// Short human sentences for the UI ("Why this match?")
function buildHighlights(skills, breakdown) {
  const out = [];
  const verified = skills.matched.filter((m) => m.verified).map((m) => m.skill);
  if (verified.length) out.push({ type: 'good', text: `Verified in ${verified.join(', ')}` });
  for (const p of skills.partial) {
    out.push({ type: 'info', text: `No ${p.skill}, but knows ${p.via} (partial credit)` });
  }
  if (skills.missing.length) out.push({ type: 'bad', text: `Missing ${skills.missing.join(', ')}` });
  for (const f of breakdown) {
    if (f.key === 'skills') continue;
    const r = f.points / f.weight;
    if (r < 0.6) out.push({ type: 'bad', text: f.note });
    else if (r === 1 && (f.key === 'budget' || f.key === 'availability')) out.push({ type: 'good', text: f.note });
  }
  return out.slice(0, 5);
}

export function rankFreelancers(job, candidates) {
  return candidates
    .map((c) => ({ freelancer: c.freelancer, match: skillMatch(job, c.freelancer, c) }))
    .sort((a, b) => b.match.score - a.match.score);
}

export { normalizeSkill };
