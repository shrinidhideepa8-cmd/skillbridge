import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bayesianRating, trustScore } from '../src/services/trust.js';
import { gradeAttempt, levelFor, pickQuestions, QUESTION_BANK } from '../src/services/questionBank.js';

test('one 5★ review does not beat many 4.8★ reviews', () => {
  const single = bayesianRating([5]);
  const many = bayesianRating(Array(20).fill(4.8));
  assert.ok(many > single);
});

test('brand-new profile gets a fair, non-zero score', () => {
  const t = trustScore({});
  assert.ok(t.score > 20 && t.score < 45);
  assert.equal(t.tier, 'New');
  assert.equal(t.components.length, 5);
});

test('a strong profile reaches Top rated', () => {
  const t = trustScore({
    ratings: [5, 5, 5, 5, 5, 5],
    badges: [{ score: 100 }, { score: 100 }, { score: 80 }],
    completedJobs: 4,
    replyRate: 1,
    profile: { headline: 'x', bio: 'y'.repeat(50), skills: ['a', 'b', 'c'], hourly_rate: 1000, location: 'Pune' },
  });
  assert.ok(t.score >= 80, `got ${t.score}`);
  assert.equal(t.tier, 'Top rated');
});

test('components never exceed their max', () => {
  const t = trustScore({ badges: Array(10).fill({ score: 100 }), completedJobs: 50, replyRate: 1 });
  for (const c of t.components) assert.ok(c.points <= c.max, c.key);
});

test('quiz grading and badge levels', () => {
  const qs = QUESTION_BANK.react.slice(0, 5);
  const allRight = Object.fromEntries(qs.map((q) => [q.id, q.answer]));
  assert.equal(gradeAttempt('react', qs.map((q) => q.id), allRight).score, 100);
  assert.equal(gradeAttempt('react', qs.map((q) => q.id), {}).score, 0);
  assert.equal(levelFor(100), 'Expert');
  assert.equal(levelFor(80), 'Advanced');
  assert.equal(levelFor(60), 'Verified');
  assert.equal(levelFor(40), null);
});

test('questions are picked without duplicates', () => {
  const picked = pickQuestions('python');
  assert.equal(new Set(picked.map((q) => q.id)).size, picked.length);
});
