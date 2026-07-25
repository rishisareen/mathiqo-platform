// The student model — student-model doc §§2–4, 7 implemented.
// Small, explicit, inspectable: every number reconstructible from the attempt log.

import type { AttemptContext, Tier } from '@mathiqo/core';

export const S = 0.25; // logistic scale on the D ∈ [0,1] axis (§2)
export const MASTERY_P = 0.8;
/** θ margin above depth d implied by E(θ,d) ≥ 0.8: 0.602·S ≈ 0.15 (§2). */
export const MASTERY_MARGIN = Math.log10(MASTERY_P / (1 - MASTERY_P)) * S;

export const K0 = 0.15;
export const N0 = 4;
export const K_MIN = 0.02;

export const TIER_D: Record<Tier, number> = { easy: 0.25, medium: 0.5, hard: 0.75 };
export const TIERS: Tier[] = ['easy', 'medium', 'hard'];

export function expectedP(theta: number, b: number): number {
  return 1 / (1 + Math.pow(10, -(theta - b) / S));
}

export function kFor(n: number): number {
  return Math.max(K_MIN, K0 / (1 + n / N0));
}

export type Outcome = 'correct' | 'hint_correct' | 'wrong';
export type ResponseFormat = 'mcq' | 'low_guess';

export interface SkillState {
  theta: number;
  n: number;
  certified_depth: number | null;
}

/** Cold-start prior: one tier below the grade's depth_expectation (§5 rule 1). */
export function initialSkillState(): SkillState {
  return { theta: TIER_D.easy, n: 0, certified_depth: null };
}

export interface UpdateInput {
  b: number;
  format: ResponseFormat;
  outcome: Outcome;
  context: AttemptContext;
}

export interface UpdateResult {
  state: SkillState;
  e_used: number;
  s_used: number;
  k_used: number;
  newly_certified: boolean;
}

export function applyAttempt(prev: SkillState, input: UpdateInput): UpdateResult {
  let e = expectedP(prev.theta, input.b);
  // MCQ guessing adjustment (§3): a pure guesser earns zero expected update.
  if (input.format === 'mcq') e = 0.25 + 0.75 * e;

  const k = kFor(prev.n);
  let s: number;
  let thetaWeight: number;
  let nWeight: number;

  if (input.context === 'lesson') {
    // §3 lesson rule with the v0.2.2 precedence fix: hint-assisted row suspended —
    // correct scores s = 1 regardless of hints; w = 0.25 already prices in scaffolding.
    s = input.outcome === 'wrong' ? 0 : 1;
    thetaWeight = 0.25;
    nWeight = 0.25;
  } else if (input.outcome === 'hint_correct') {
    s = 0.5; // full K, intermediate score; n moves at half weight (§3)
    thetaWeight = 1;
    nWeight = 0.5;
  } else {
    s = input.outcome === 'correct' ? 1 : 0;
    thetaWeight = 1;
    nWeight = 1;
  }

  const theta = prev.theta + thetaWeight * k * (s - e);
  const n = prev.n + nWeight;

  // Certification (§7): unassisted, low-guess format, outside lesson context,
  // and the post-update θ clears the margin at the served depth.
  let certified_depth = prev.certified_depth;
  let newly_certified = false;
  if (
    input.context !== 'lesson' &&
    input.format === 'low_guess' &&
    input.outcome === 'correct' &&
    expectedP(theta, input.b) >= MASTERY_P &&
    (certified_depth === null || input.b > certified_depth)
  ) {
    certified_depth = input.b;
    newly_certified = true;
  }

  return { state: { theta, n, certified_depth }, e_used: e, s_used: s, k_used: k, newly_certified };
}
