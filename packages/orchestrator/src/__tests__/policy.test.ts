import { describe, expect, it } from 'vitest';
import type { ItemInstance } from '@mathiqo/core';
import { classifyResponse, misconceptionPattern, needsRescue, pickTier, type AttemptSummary } from '../policy.ts';
import { TIER_D, MASTERY_MARGIN } from '../student.ts';

const numericInstance: ItemInstance = {
  instance_id: 'T#medium#0',
  template_id: 'T',
  template_version: '1',
  skill_ids: ['FRAC.ADDSUB.UNLIKE'],
  question_type: 'numeric_entry',
  tier: 'medium',
  difficulty: 0.5,
  stem: 'What is 1/2 + 1/3?',
  options: null,
  distractor_set: [
    { text: '2/5', misconception_id: 'MISC.FRAC.ADD-ACROSS' },
    { text: '2/2', misconception_id: 'MISC.FRAC.FIRST-DENOM' },
  ],
  answer_text: '5/6',
  solution_steps: [],
  hints: [],
  estimated_time_sec: 60,
  variables: { a: 1, b: 2, c: 1, d: 3 },
  language: 'en-IN',
  locale: 'IN',
};

describe('classifyResponse (numeric entry)', () => {
  it('accepts the lowest-form answer', () => {
    expect(classifyResponse(numericInstance, '5/6').correct).toBe(true);
  });
  it('tags right-value-wrong-form as NO-SIMPLIFY (§2.7 tagging beyond MCQ)', () => {
    const r = classifyResponse(numericInstance, '10/12');
    expect(r.correct).toBe(false);
    expect(r.misconception_id).toBe('MISC.FRAC.NO-SIMPLIFY');
  });
  it('tags a wrong answer matching a stored distractor', () => {
    const r = classifyResponse(numericInstance, '2/5');
    expect(r.misconception_id).toBe('MISC.FRAC.ADD-ACROSS');
  });
  it('leaves unrecognized wrong answers untagged (diagnostic noise → step-down path)', () => {
    const r = classifyResponse(numericInstance, '7/9');
    expect(r.correct).toBe(false);
    expect(r.misconception_id).toBeNull();
  });
});

describe('pickTier', () => {
  it('is monotone in θ', () => {
    expect(pickTier(0.1)).toBe('easy');
    expect(pickTier(TIER_D.medium + MASTERY_MARGIN)).toBe('medium');
    expect(pickTier(1.1)).toBe('hard');
  });
});

const att = (over: Partial<AttemptSummary>): AttemptSummary => ({
  instance_id: 'x',
  tier: 'medium',
  context: 'practice',
  correct: true,
  misconception_id: null,
  hints_used: 0,
  ...over,
});

describe('misconceptionPattern', () => {
  it('needs 2 of the same tag within the last 5 attempts (slip ≠ pattern)', () => {
    const one = [att({ correct: false, misconception_id: 'MISC.FRAC.ADD-ACROSS' }), att({})];
    expect(misconceptionPattern(one)).toBeNull();
    const two = [
      att({ correct: false, misconception_id: 'MISC.FRAC.ADD-ACROSS' }),
      att({}),
      att({ correct: false, misconception_id: 'MISC.FRAC.ADD-ACROSS' }),
    ];
    expect(misconceptionPattern(two)).toBe('MISC.FRAC.ADD-ACROSS');
  });
  it('forgets outside the 5-attempt window', () => {
    const spread = [
      att({ correct: false, misconception_id: 'MISC.FRAC.ADD-ACROSS' }),
      att({}), att({}), att({}), att({}),
      att({ correct: false, misconception_id: 'MISC.FRAC.ADD-ACROSS' }),
    ];
    expect(misconceptionPattern(spread)).toBeNull();
  });
});

describe('needsRescue', () => {
  it('fires on 3 consecutive failed practice attempts (§6.4)', () => {
    const fails = [att({ correct: false }), att({ correct: false }), att({ correct: false })];
    expect(needsRescue(fails)).toBe(true);
    expect(needsRescue([att({}), ...fails.slice(0, 2)])).toBe(false);
  });
  it('ignores lesson-context attempts', () => {
    const mixed = [
      att({ correct: false }),
      att({ correct: false, context: 'lesson' }),
      att({ correct: false }),
      att({ correct: false }),
    ];
    expect(needsRescue(mixed)).toBe(true);
  });
});
