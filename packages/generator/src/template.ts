// The template engine: templates are programs (core design §2).
// v1 skeleton note: templates are authored as TypeScript modules implementing
// TemplateDef, not as JSON with an expression language. Hand-authoring in TS is
// how we validate the schema shape first; a data-only authoring format (needed
// for Stage 2 AI drafting) comes after these serve as gold exemplars.

import {
  Frac,
  hashString,
  mulberry32,
  seededShuffle,
  seededPick,
  type ItemInstance,
  type McqOption,
  type DistractorRecord,
  type QuestionType,
  type Tier,
} from '@mathiqo/core';

export type Vars = Record<string, number>;

export interface Dressing {
  name1: string;
  name2: string;
  food: string;
}

export interface DistractorDef {
  /** Stable id inside the template, for reporting. */
  id: string;
  misconception_id: string;
  /**
   * The NO-SIMPLIFY case: same VALUE as the answer, different form.
   * Exempt from value-collision dropping; text-collision still drops (§3 Stage 3).
   */
  unsimplified_of_answer?: boolean;
  only_if?: (v: Vars) => boolean;
  value: (v: Vars) => Frac;
  /** Lower number = designed/registry distractor, picked first. */
  priority: number;
}

export interface TierSpec {
  tier: Tier;
  /** Difficulty scalar D ∈ [0,1] — the tier is a named band over it (§2.3). */
  difficulty: number;
  constraints: (v: Vars) => boolean;
}

export interface TemplateDef {
  template_id: string;
  template_version: string;
  skill_ids: string[];
  question_type: QuestionType;
  cognitive_level: string;
  estimated_time_sec: number;
  context_tags: string[];
  localization_slots: string[];
  variables: Record<string, [number, number]>;
  base_constraints: (v: Vars) => boolean;
  tiers: TierSpec[];
  /** Must return the answer in the accepted form (lowest form for this skill). */
  answer: (v: Vars) => Frac;
  distractors: DistractorDef[];
  stem: (v: Vars, d: Dressing) => string;
  solution_steps: (v: Vars) => string[];
  hints: (v: Vars) => string[];
}

export interface LocalePack {
  locale: string;
  language: string;
  names: string[];
  foods: string[];
}

export const LOCALE_IN: LocalePack = {
  locale: 'IN',
  language: 'en-IN',
  names: ['Ravi', 'Priya', 'Arjun', 'Meera', 'Sana', 'Kabir', 'Anaya', 'Vikram'],
  foods: ['roti', 'paratha', 'watermelon', 'chocolate bar', 'cake'],
};

/** Enumerate the full variable domain (small integer ranges — §3 Stage 3 exhaustive check). */
export function enumerateDomain(def: TemplateDef): Vars[] {
  const entries = Object.entries(def.variables);
  const out: Vars[] = [];
  const walk = (i: number, acc: Vars) => {
    if (i === entries.length) {
      out.push({ ...acc });
      return;
    }
    const [name, [lo, hi]] = entries[i];
    for (let x = lo; x <= hi; x++) {
      acc[name] = x;
      walk(i + 1, acc);
    }
  };
  walk(0, {});
  return out;
}

export type DropReason =
  | 'answer_not_lowest_form'
  | 'distractor_text_collision'
  | 'insufficient_distractors';

export interface Candidate {
  vars: Vars;
  answer: Frac;
  options3: { frac: Frac; def: DistractorDef }[];
  distractorSet: DistractorRecord[];
}

export interface CandidateResult {
  ok: boolean;
  reason?: DropReason;
  candidate?: Candidate;
}

/**
 * Build one candidate variant from a satisfying assignment.
 * Enforces the Stage 3 option rules: option texts all distinct, option values all
 * distinct except the designed unsimplified-of-answer pair.
 */
export function buildCandidate(def: TemplateDef, vars: Vars): CandidateResult {
  const answer = def.answer(vars);
  if (!answer.isLowestForm()) return { ok: false, reason: 'answer_not_lowest_form' };

  const chosen: { frac: Frac; def: DistractorDef }[] = [];
  const distractorSet: DistractorRecord[] = [];
  const defs = [...def.distractors].sort((a, b) => a.priority - b.priority);

  for (const dd of defs) {
    if (dd.only_if && !dd.only_if(vars)) continue;
    const frac = dd.value(vars);
    const text = frac.toString();
    if (text === answer.toString()) {
      // A distractor whose FORM equals the answer means the misconception is
      // invisible on this assignment — the variant is ambiguous evidence.
      return { ok: false, reason: 'distractor_text_collision' };
    }
    if (!dd.unsimplified_of_answer && frac.eqValue(answer)) continue; // silently equivalent → unusable here
    if (chosen.some((c) => c.frac.toString() === text || (!dd.unsimplified_of_answer && !c.def.unsimplified_of_answer && c.frac.eqValue(frac)))) {
      continue; // duplicate of an already-chosen distractor
    }
    distractorSet.push({
      text,
      misconception_id: dd.misconception_id,
      ...(dd.unsimplified_of_answer ? { unsimplified: true } : {}),
    });
    if (chosen.length < 3) chosen.push({ frac, def: dd });
  }

  if (def.question_type === 'mcq_4' && chosen.length < 3) {
    return { ok: false, reason: 'insufficient_distractors' };
  }
  return { ok: true, candidate: { vars, answer, options3: chosen, distractorSet } };
}

export interface TierBuild {
  tier: Tier;
  difficulty: number;
  satisfying: number;
  valid: Candidate[];
  drops: Record<DropReason, number>;
}

export function buildTier(def: TemplateDef, spec: TierSpec, domain?: Vars[]): TierBuild {
  const combos = domain ?? enumerateDomain(def);
  const drops: Record<DropReason, number> = {
    answer_not_lowest_form: 0,
    distractor_text_collision: 0,
    insufficient_distractors: 0,
  };
  let satisfying = 0;
  const valid: Candidate[] = [];
  for (const vars of combos) {
    if (!def.base_constraints(vars) || !spec.constraints(vars)) continue;
    satisfying++;
    const res = buildCandidate(def, vars);
    if (res.ok && res.candidate) valid.push(res.candidate);
    else if (res.reason) drops[res.reason]++;
  }
  return { tier: spec.tier, difficulty: spec.difficulty, satisfying, valid, drops };
}

const OPTION_KEYS = ['A', 'B', 'C', 'D'];

/** Materialize a capped, dressed instance pool for one tier (§5.1: pools are capped, not complete). */
export function materialize(
  def: TemplateDef,
  build: TierBuild,
  pack: LocalePack,
  cap: number,
): ItemInstance[] {
  const picked = seededShuffle(build.valid, `${def.template_id}:${build.tier}:${def.template_version}`).slice(0, cap);
  return picked.map((cand, i) => {
    const instance_id = `${def.template_id}#${build.tier}#${i}`;
    const rand = mulberry32(hashString(instance_id));
    const name1 = seededPick(pack.names, rand);
    let name2 = seededPick(pack.names, rand);
    while (name2 === name1) name2 = seededPick(pack.names, rand);
    const dressing: Dressing = { name1, name2, food: seededPick(pack.foods, rand) };

    let options: McqOption[] | null = null;
    if (def.question_type === 'mcq_4') {
      const raw = [
        { text: cand.answer.toString(), correct: true, misconception_id: null as string | null },
        ...cand.options3.map((o) => ({
          text: o.frac.toString(),
          correct: false,
          misconception_id: o.def.misconception_id as string | null,
          ...(o.def.unsimplified_of_answer ? { unsimplified: true } : {}),
        })),
      ];
      options = seededShuffle(raw, `${instance_id}:opts`).map((o, k) => ({ key: OPTION_KEYS[k], ...o }));
    }

    return {
      instance_id,
      template_id: def.template_id,
      template_version: def.template_version,
      skill_ids: def.skill_ids,
      question_type: def.question_type,
      tier: build.tier,
      difficulty: build.difficulty,
      stem: def.stem(cand.vars, dressing),
      options,
      distractor_set: cand.distractorSet,
      answer_text: cand.answer.toString(),
      solution_steps: def.solution_steps(cand.vars),
      hints: def.hints(cand.vars),
      estimated_time_sec: def.estimated_time_sec,
      variables: cand.vars,
      language: pack.language,
      locale: pack.locale,
    };
  });
}
