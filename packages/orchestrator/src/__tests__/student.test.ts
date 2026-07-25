// Update-rule properties from the student-model doc, held as tests.

import { describe, expect, it } from 'vitest';
import {
  applyAttempt,
  expectedP,
  initialSkillState,
  kFor,
  MASTERY_MARGIN,
  S,
  TIER_D,
} from '../student.ts';

describe('expectedP', () => {
  it('is 0.5 at θ = b and steep on the S = 0.25 scale', () => {
    expect(expectedP(0.5, 0.5)).toBeCloseTo(0.5);
    expect(expectedP(0.5 + 0.33, 0.5)).toBeGreaterThan(0.9); // one tier up ≈ 0.95 (§2)
  });
  it('mastery margin ≈ 0.15 (§2: 0.602·S)', () => {
    expect(MASTERY_MARGIN).toBeCloseTo(0.602 * S, 2);
    expect(expectedP(0.5 + MASTERY_MARGIN, 0.5)).toBeCloseTo(0.8, 5);
  });
});

describe('K schedule', () => {
  it('starts fast, slows with evidence, floors at K_min', () => {
    expect(kFor(0)).toBeCloseTo(0.15);
    expect(kFor(4)).toBeCloseTo(0.075);
    expect(kFor(1000)).toBeCloseTo(0.02);
  });
});

describe('applyAttempt', () => {
  const base = { theta: 0.5, n: 4, certified_depth: null };

  it('clean correct raises θ, wrong lowers θ', () => {
    const up = applyAttempt(base, { b: 0.5, format: 'low_guess', outcome: 'correct', context: 'practice' });
    const down = applyAttempt(base, { b: 0.5, format: 'low_guess', outcome: 'wrong', context: 'practice' });
    expect(up.state.theta).toBeGreaterThan(base.theta);
    expect(down.state.theta).toBeLessThan(base.theta);
    expect(up.state.n).toBe(5);
  });

  it('hint-assisted correct on an easy-for-you item LOWERS θ (§3: scaffolding when E is high is negative evidence)', () => {
    const strong = { theta: 0.9, n: 4, certified_depth: null };
    const r = applyAttempt(strong, { b: 0.5, format: 'low_guess', outcome: 'hint_correct', context: 'practice' });
    expect(r.state.theta).toBeLessThan(strong.theta);
    expect(r.state.n).toBe(4.5); // half-weight evidence
  });

  it('MCQ guess floor: pure guesser has zero expected update (§3)', () => {
    const weak = { theta: -5, n: 0, certified_depth: null }; // E ≈ 0 → E′ ≈ 0.25
    const win = applyAttempt(weak, { b: 0.5, format: 'mcq', outcome: 'correct', context: 'practice' });
    const lose = applyAttempt(weak, { b: 0.5, format: 'mcq', outcome: 'wrong', context: 'practice' });
    const expected = 0.25 * (win.state.theta - weak.theta) + 0.75 * (lose.state.theta - weak.theta);
    expect(expected).toBeCloseTo(0, 5);
  });

  it('lesson context: s = 1 even with hints, weight 0.25, never certifies (§3 v0.2.2 precedence)', () => {
    const r = applyAttempt(base, { b: 0.25, format: 'low_guess', outcome: 'hint_correct', context: 'lesson' });
    expect(r.s_used).toBe(1);
    expect(r.state.n).toBe(4.25);
    expect(r.newly_certified).toBe(false);
    expect(r.state.certified_depth).toBeNull();
  });

  it('MCQ never certifies; numeric entry certifies once past the margin (§7)', () => {
    const strong = { theta: TIER_D.medium + MASTERY_MARGIN + 0.05, n: 6, certified_depth: null };
    const mcq = applyAttempt(strong, { b: TIER_D.medium, format: 'mcq', outcome: 'correct', context: 'practice' });
    expect(mcq.newly_certified).toBe(false);
    const num = applyAttempt(strong, { b: TIER_D.medium, format: 'low_guess', outcome: 'correct', context: 'probe' });
    expect(num.newly_certified).toBe(true);
    expect(num.state.certified_depth).toBe(TIER_D.medium);
  });

  it('placement converges: repeated clean corrects at medium certify within a handful of attempts', () => {
    let st = initialSkillState();
    let certified = false;
    for (let i = 0; i < 10 && !certified; i++) {
      const r = applyAttempt(st, { b: TIER_D.medium, format: 'low_guess', outcome: 'correct', context: 'practice' });
      st = r.state;
      certified = r.newly_certified;
    }
    expect(certified).toBe(true);
  });
});
