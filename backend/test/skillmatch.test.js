import { test } from 'node:test';
import assert from 'node:assert/strict';
import { skillMatch, scoreSkills, scoreBudget, scoreExperience, WEIGHTS } from '../src/services/skillmatch.js';
import { normalizeSkill } from '../src/services/skills.js';

const job = {
  skills: ['React', 'Node.js', 'PostgreSQL'],
  budget_min: 1000,
  budget_max: 1500,
  experience_level: 'mid',
  hours_per_week: 20,
};

const freelancer = {
  skills: ['reactjs', 'node', 'postgres'],
  hourly_rate: 1200,
  years_experience: 3,
  availability_hours: 30,
};

test('aliases are normalised', () => {
  assert.equal(normalizeSkill('ReactJS'), 'react');
  assert.equal(normalizeSkill(' Node '), 'node.js');
  assert.equal(normalizeSkill('Postgres'), 'postgresql');
});

test('weights add up to 100', () => {
  assert.equal(Object.values(WEIGHTS).reduce((a, b) => a + b, 0), 100);
});

test('verified skills earn more than claimed ones', () => {
  const claimed = scoreSkills(job.skills, freelancer.skills, []);
  const verified = scoreSkills(job.skills, freelancer.skills, ['react', 'node.js', 'postgresql']);
  assert.ok(verified.ratio > claimed.ratio);
  assert.equal(verified.ratio, 1);
  assert.equal(claimed.ratio, 0.6);
});

test('related skills give partial credit and are explained', () => {
  const r = scoreSkills(['nextjs'], ['react'], ['react']);
  assert.equal(r.missing.length, 0);
  assert.equal(r.partial[0].via, 'React');
  assert.ok(r.ratio > 0 && r.ratio < 1);
});

test('missing skills are listed', () => {
  const r = scoreSkills(['python', 'sql'], ['figma'], []);
  assert.deepEqual(r.missing, ['Python', 'SQL']);
  assert.equal(r.ratio, 0);
});

test('budget: inside range is perfect, far over is penalised', () => {
  assert.equal(scoreBudget(1200, 1000, 1500).ratio, 1);
  assert.ok(scoreBudget(2000, 1000, 1500).ratio < 0.5);
  assert.ok(scoreBudget(800, 1000, 1500).ratio > 0.8);
});

test('experience: under-qualified scores lower than overqualified', () => {
  assert.equal(scoreExperience(3, 'mid').ratio, 1);
  assert.ok(scoreExperience(1, 'senior').ratio < scoreExperience(10, 'mid').ratio);
});

test('full match breakdown sums to the score', () => {
  const m = skillMatch(job, freelancer, { verifiedSkills: ['react'], trustScore: 70 });
  const sum = m.breakdown.reduce((s, f) => s + f.points, 0);
  assert.equal(m.score, Math.round(sum));
  assert.ok(m.score > 60 && m.score <= 100);
  assert.ok(m.highlights.some((h) => h.text.includes('Verified in React')));
});

test('a perfect candidate scores 100', () => {
  const m = skillMatch(job, freelancer, { verifiedSkills: ['react', 'node.js', 'postgresql'], trustScore: 100 });
  assert.equal(m.score, 100);
  assert.equal(m.verdict, 'Excellent match');
});
