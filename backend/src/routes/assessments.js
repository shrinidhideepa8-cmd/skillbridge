import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool.js';
import { asyncRoute, validate, HttpError } from '../middleware/errors.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { ASSESSMENT, availableSkills, gradeAttempt, levelFor, pickQuestions, publicQuestion, QUESTION_BANK } from '../services/questionBank.js';
import { displaySkill, normalizeSkill } from '../services/skills.js';

const router = Router();
router.use(requireAuth, requireRole('freelancer'));

// List tests with the user's badge / cooldown status for each
router.get(
  '/',
  asyncRoute(async (req, res) => {
    const [badges, attempts] = await Promise.all([
      query('SELECT skill, score, level, earned_at FROM skill_badges WHERE user_id = $1', [req.user.id]),
      query(
        `SELECT DISTINCT ON (skill) skill, started_at, score FROM assessment_attempts
         WHERE user_id = $1 AND submitted_at IS NOT NULL ORDER BY skill, started_at DESC`,
        [req.user.id],
      ),
    ]);
    const badgeMap = new Map(badges.rows.map((b) => [b.skill, b]));
    const lastMap = new Map(attempts.rows.map((a) => [a.skill, a]));

    const tests = availableSkills().map((skill) => {
      const last = lastMap.get(skill);
      const retryAt = last ? new Date(new Date(last.started_at).getTime() + ASSESSMENT.cooldownHours * 3600e3) : null;
      return {
        skill,
        label: displaySkill(skill),
        badge: badgeMap.get(skill) || null,
        lastScore: last?.score ?? null,
        retryAt: retryAt && retryAt > new Date() ? retryAt : null,
      };
    });
    res.json({ tests, rules: ASSESSMENT });
  }),
);

router.post(
  '/:skill/start',
  asyncRoute(async (req, res) => {
    const skill = normalizeSkill(req.params.skill);
    if (!QUESTION_BANK[skill]) throw new HttpError(404, 'No test for that skill yet');

    const { rows: recent } = await query(
      `SELECT started_at FROM assessment_attempts WHERE user_id = $1 AND skill = $2 AND submitted_at IS NOT NULL
       AND started_at > now() - make_interval(hours => $3) LIMIT 1`,
      [req.user.id, skill, ASSESSMENT.cooldownHours],
    );
    if (recent[0]) throw new HttpError(429, `You can retake this test ${ASSESSMENT.cooldownHours} hours after your last attempt`);

    const questions = pickQuestions(skill);
    const { rows } = await query(
      'INSERT INTO assessment_attempts (user_id, skill, question_ids) VALUES ($1, $2, $3) RETURNING id, started_at',
      [req.user.id, skill, questions.map((q) => q.id)],
    );
    res.status(201).json({
      attemptId: rows[0].id,
      startedAt: rows[0].started_at,
      timeLimitSec: ASSESSMENT.timeLimitSec,
      questions: questions.map(publicQuestion),
    });
  }),
);

const submitSchema = z.object({ answers: z.record(z.string(), z.number().int().min(0).max(5)) });

router.post(
  '/attempts/:attemptId/submit',
  validate(submitSchema),
  asyncRoute(async (req, res) => {
    const { rows } = await query('SELECT * FROM assessment_attempts WHERE id = $1 AND user_id = $2', [
      Number(req.params.attemptId),
      req.user.id,
    ]);
    const attempt = rows[0];
    if (!attempt) throw new HttpError(404, 'Attempt not found');
    if (attempt.submitted_at) throw new HttpError(409, 'This attempt was already submitted');

    // The clock is checked on the server, so pausing the browser timer doesn't help
    const elapsed = (Date.now() - new Date(attempt.started_at).getTime()) / 1000;
    const late = elapsed > ASSESSMENT.timeLimitSec + ASSESSMENT.graceSec;
    const result = late
      ? { score: 0, correct: 0, total: attempt.question_ids.length, review: [] }
      : gradeAttempt(attempt.skill, attempt.question_ids, req.body.answers);

    await query('UPDATE assessment_attempts SET submitted_at = now(), score = $1 WHERE id = $2', [result.score, attempt.id]);

    const level = levelFor(result.score);
    let badge = null;
    if (level) {
      // keep the best score if they already have a badge
      const { rows: b } = await query(
        `INSERT INTO skill_badges (user_id, skill, score, level) VALUES ($1, $2, $3, $4)
         ON CONFLICT (user_id, skill) DO UPDATE SET score = EXCLUDED.score, level = EXCLUDED.level, earned_at = now()
           WHERE skill_badges.score < EXCLUDED.score
         RETURNING skill, score, level, earned_at`,
        [req.user.id, attempt.skill, result.score, level],
      );
      badge = b[0] || null;
      // make sure the verified skill is on their profile too
      await query(
        `UPDATE users SET skills = array_append(skills, $1) WHERE id = $2 AND NOT ($1 = ANY(skills))`,
        [attempt.skill, req.user.id],
      );
    }

    res.json({ ...result, late, passed: Boolean(level), level, badge, elapsedSec: Math.round(elapsed) });
  }),
);

export default router;
