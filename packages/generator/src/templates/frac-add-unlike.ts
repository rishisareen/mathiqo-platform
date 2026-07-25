// TPL.FRAC.ADD.UNLIKE.WORD.001 and .NUM.001 — the §2.2 worked example implemented.
// Difficulty tiers are constraint sets per §2.3; distractors carry misconception
// tags per §2.4. NCERT pedagogy variant (equivalent fractions via LCM).

import { Frac, gcd, lcm } from '@mathiqo/core';
import type { TemplateDef, Vars } from '../template.ts';

// --- shared math for the family ------------------------------------------

const answer = (v: Vars) => new Frac(v.a, v.b).add(new Frac(v.c, v.d)).simplify();

const lowestInputs = (v: Vars) => gcd(v.a, v.b) === 1 && gcd(v.c, v.d) === 1;

const base = (v: Vars) =>
  v.a < v.b &&
  v.c < v.d &&
  v.b !== v.d &&
  lowestInputs(v) &&
  // result stays a proper fraction — you can't eat more than one roti together
  v.a * v.d + v.c * v.b < v.b * v.d;

// Tier constraint sets (§2.3 table). D scalars: named bands over [0,1].
const tiers = [
  {
    tier: 'easy' as const,
    difficulty: 0.25,
    // One denominator divides the other; answer needs no simplification.
    constraints: (v: Vars) => {
      if (!(v.b % v.d === 0 || v.d % v.b === 0)) return false;
      if (v.b > 10 || v.d > 10) return false;
      const L = lcm(v.b, v.d);
      const sum = v.a * (L / v.b) + v.c * (L / v.d);
      return gcd(sum, L) === 1;
    },
  },
  {
    tier: 'medium' as const,
    difficulty: 0.5,
    // True LCM needed (coprime denominators), numbers kept small.
    constraints: (v: Vars) => gcd(v.b, v.d) === 1 && v.b * v.d <= 45 && v.b >= 2 && v.d >= 2,
  },
  {
    tier: 'hard' as const,
    difficulty: 0.75,
    // Shared factor but neither divides the other (LCM ≠ b·d), and the answer must simplify.
    constraints: (v: Vars) => {
      if (gcd(v.b, v.d) <= 1 || v.b % v.d === 0 || v.d % v.b === 0) return false;
      const L = lcm(v.b, v.d);
      const sum = v.a * (L / v.b) + v.c * (L / v.d);
      return gcd(sum, L) > 1;
    },
  },
];

// Distractors from the misconception registry (§2.2). Priorities: designed
// registry distractors first; the second-denominator variant is the fallback
// that keeps mcq_4 fillable when NO-SIMPLIFY is not constructible.
const distractors = [
  {
    id: 'add-across',
    misconception_id: 'MISC.FRAC.ADD-ACROSS',
    value: (v: Vars) => new Frac(v.a + v.c, v.b + v.d),
    priority: 1,
  },
  {
    id: 'first-denom',
    misconception_id: 'MISC.FRAC.FIRST-DENOM',
    value: (v: Vars) => new Frac(v.a + v.c, v.b),
    priority: 2,
  },
  {
    id: 'no-simplify',
    misconception_id: 'MISC.FRAC.NO-SIMPLIFY',
    unsimplified_of_answer: true,
    only_if: (v: Vars) => gcd(v.a * v.d + v.c * v.b, v.b * v.d) > 1,
    value: (v: Vars) => new Frac(v.a * v.d + v.c * v.b, v.b * v.d),
    priority: 3,
  },
  {
    id: 'second-denom',
    misconception_id: 'MISC.FRAC.FIRST-DENOM',
    value: (v: Vars) => new Frac(v.a + v.c, v.d),
    priority: 4,
  },
];

const solutionSteps = (v: Vars) => {
  const L = lcm(v.b, v.d);
  const a2 = v.a * (L / v.b);
  const c2 = v.c * (L / v.d);
  const sum = a2 + c2;
  const final = new Frac(sum, L);
  const steps = [
    `The denominators ${v.b} and ${v.d} are different, so the pieces are different sizes — we cannot add them yet. Find the LCM of ${v.b} and ${v.d}: it is ${L}.`,
    `Convert both fractions: ${v.a}/${v.b} = ${a2}/${L} and ${v.c}/${v.d} = ${c2}/${L}.`,
    `Now the pieces match. Add the numerators: ${a2}/${L} + ${c2}/${L} = ${sum}/${L}.`,
  ];
  steps.push(
    final.isLowestForm()
      ? `${sum}/${L} is already in lowest form, so the answer is ${sum}/${L}.`
      : `Reduce to lowest form: ${sum}/${L} = ${final.simplify().toString()}.`,
  );
  return steps;
};

const hintLadder = (v: Vars) => [
  'Can you add the fractions as they are? Look at the denominators.',
  'Rewrite both fractions with the same denominator first.',
  `What is the smallest number both ${v.b} and ${v.d} divide into?`,
];

const variables: Record<string, [number, number]> = {
  a: [1, 15],
  b: [2, 16],
  c: [1, 15],
  d: [2, 16],
};

// --- the two templates -----------------------------------------------------

export const TPL_FRAC_ADD_UNLIKE_WORD_001: TemplateDef = {
  template_id: 'TPL.FRAC.ADD.UNLIKE.WORD.001',
  template_version: '1',
  skill_ids: ['FRAC.ADDSUB.UNLIKE'],
  question_type: 'mcq_4',
  cognitive_level: 'application',
  estimated_time_sec: 75,
  context_tags: ['food', 'sharing'],
  localization_slots: ['name1', 'name2', 'food'],
  variables,
  base_constraints: base,
  tiers,
  answer,
  distractors,
  stem: (v, d) =>
    `${d.name1} ate ${v.a}/${v.b} of a ${d.food} and ${d.name2} ate ${v.c}/${v.d} of the same ${d.food}. ` +
    `What fraction of the ${d.food} did they eat altogether? Give your answer in lowest form.`,
  solution_steps: solutionSteps,
  hints: hintLadder,
};

export const TPL_FRAC_ADD_UNLIKE_NUM_001: TemplateDef = {
  template_id: 'TPL.FRAC.ADD.UNLIKE.NUM.001',
  template_version: '1',
  skill_ids: ['FRAC.ADDSUB.UNLIKE'],
  question_type: 'numeric_entry',
  cognitive_level: 'procedural',
  estimated_time_sec: 60,
  context_tags: [],
  localization_slots: [],
  variables,
  base_constraints: base,
  tiers,
  answer,
  distractors,
  stem: (v) => `What is ${v.a}/${v.b} + ${v.c}/${v.d}? Write your answer in lowest form, like 5/6.`,
  solution_steps: solutionSteps,
  hints: hintLadder,
};

export const ALL_TEMPLATES = [TPL_FRAC_ADD_UNLIKE_WORD_001, TPL_FRAC_ADD_UNLIKE_NUM_001];
