// Selection policy + diagnosis — the adaptive engine half of the Orchestrator
// (§5.2). Pure functions over (bank, state): testable headlessly, no UI.

import {
  parseFrac,
  type Bank,
  type ItemInstance,
  type QuestionType,
  type Tier,
} from '@mathiqo/core';
import { expectedP, TIER_D, TIERS, type SkillState } from './student.ts';

export interface AttemptSummary {
  instance_id: string;
  tier: Tier;
  context: string;
  correct: boolean;
  misconception_id: string | null;
  hints_used: number;
}

/** Target success band: serve the tier whose expected success is closest to ~72%. */
export function pickTier(theta: number): Tier {
  let best: Tier = 'easy';
  let bestDist = Infinity;
  for (const t of TIERS) {
    const dist = Math.abs(expectedP(theta, TIER_D[t]) - 0.72);
    if (dist < bestDist) {
      bestDist = dist;
      best = t;
    }
  }
  return best;
}

export interface Classification {
  correct: boolean;
  misconception_id: string | null;
  matched_unsimplified: boolean;
}

/**
 * Classify a response against the served instance. Wrong responses are tagged
 * wherever they can be attributed to a known misconception (§2.7) — for numeric
 * entry that is why the distractor set is stored with every instance (§5.1).
 */
export function classifyResponse(instance: ItemInstance, raw: string): Classification {
  if (instance.question_type === 'mcq_4' && instance.options) {
    const opt = instance.options.find((o) => o.key === raw);
    if (!opt) return { correct: false, misconception_id: null, matched_unsimplified: false };
    return {
      correct: opt.correct,
      misconception_id: opt.misconception_id,
      matched_unsimplified: !!opt.unsimplified,
    };
  }
  // numeric entry
  const parsed = parseFrac(raw);
  const answer = parseFrac(instance.answer_text);
  if (parsed && answer) {
    if (parsed.sameForm(answer)) return { correct: true, misconception_id: null, matched_unsimplified: false };
    if (parsed.eqValue(answer)) {
      // right value, not lowest form — the NO-SIMPLIFY tag generalized beyond MCQ
      return { correct: false, misconception_id: 'MISC.FRAC.NO-SIMPLIFY', matched_unsimplified: true };
    }
    const hit = instance.distractor_set.find((d) => {
      const df = parseFrac(d.text);
      return df !== null && (df.sameForm(parsed) || df.eqValue(parsed));
    });
    if (hit) return { correct: false, misconception_id: hit.misconception_id, matched_unsimplified: false };
  }
  return { correct: false, misconception_id: null, matched_unsimplified: false };
}

/**
 * Slip vs. pattern (student-model §4): remediation triggers when the same
 * misconception fires ≥ 2 times within the last 5 attempts on the skill.
 */
export function misconceptionPattern(recent: AttemptSummary[]): string | null {
  const window = recent.slice(-5);
  const counts = new Map<string, number>();
  for (const a of window) {
    if (a.misconception_id) counts.set(a.misconception_id, (counts.get(a.misconception_id) ?? 0) + 1);
  }
  for (const [id, c] of counts) if (c >= 2) return id;
  return null;
}

/** §6.4 rescue: 3 consecutive failed practice attempts → offer the lesson. */
export function needsRescue(recent: AttemptSummary[]): boolean {
  const practice = recent.filter((a) => a.context === 'practice' || a.context === 'probe');
  if (practice.length < 3) return false;
  return practice.slice(-3).every((a) => !a.correct);
}

export interface ServeDecision {
  instance: ItemInstance;
  reason: string;
  pool_exhausted: boolean;
}

function instancesFor(bank: Bank, type: QuestionType, tier: Tier): ItemInstance[] {
  return bank.instances.filter((i) => i.question_type === type && i.tier === tier);
}

/** Pick an unseen instance; falls back to repeats only when the pool is exhausted (§5.4). */
export function pickInstance(
  bank: Bank,
  type: QuestionType,
  tier: Tier,
  seen: string[],
): { instance: ItemInstance; pool_exhausted: boolean } | null {
  const pool = instancesFor(bank, type, tier);
  if (pool.length === 0) return null;
  const unseen = pool.filter((i) => !seen.includes(i.instance_id));
  if (unseen.length > 0) return { instance: unseen[0], pool_exhausted: false };
  const leastRecent = pool.slice().sort(
    (a, b) => seen.lastIndexOf(a.instance_id) - seen.lastIndexOf(b.instance_id),
  )[0];
  return { instance: leastRecent, pool_exhausted: true };
}

/**
 * What next? (practice loop)
 * - untagged failure on the last attempt at tier > easy → depth-step-down probe (§2.5)
 * - E(θ, tier) ≥ 0.8 and not yet certified there → numeric-entry certification probe (§2.3/§7)
 * - otherwise MCQ at the target-success tier (diagnosis workhorse, §2.7)
 */
export function serveNext(
  bank: Bank,
  state: SkillState,
  recent: AttemptSummary[],
  seen: string[],
): ServeDecision | null {
  const last = recent[recent.length - 1];
  if (
    last &&
    !last.correct &&
    last.misconception_id === null &&
    last.tier !== 'easy' &&
    (last.context === 'practice' || last.context === 'probe')
  ) {
    const lower: Tier = last.tier === 'hard' ? 'medium' : 'easy';
    const pick = pickInstance(bank, 'numeric_entry', lower, seen);
    if (pick) return { ...pick, reason: `step-down probe after untagged failure at ${last.tier}` };
  }

  const tier = pickTier(state.theta);
  const d = TIER_D[tier];
  const certifiedHere = state.certified_depth !== null && state.certified_depth >= d;
  if (!certifiedHere && expectedP(state.theta, d) >= 0.8) {
    const pick = pickInstance(bank, 'numeric_entry', tier, seen);
    if (pick) return { ...pick, reason: `certification probe at ${tier} (E ≥ 0.8, low-guess format)` };
  }

  const pick = pickInstance(bank, 'mcq_4', tier, seen);
  if (pick) return { ...pick, reason: `practice MCQ at ${tier} (target ~72% success)` };
  const fallback = pickInstance(bank, 'numeric_entry', tier, seen);
  return fallback ? { ...fallback, reason: `practice numeric at ${tier}` } : null;
}
