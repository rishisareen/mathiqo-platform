// Stage 1 content seed for the walking skeleton: one target skill node (with
// prerequisite stubs so the graph shape is real) and the misconceptions its
// templates expose. IDs and text follow mockup-stage1-class6-india.md.

import type { Misconception, SkillNode } from '@mathiqo/core';

export const SKILLS: SkillNode[] = [
  {
    skill_id: 'FRAC.ADDSUB.UNLIKE',
    name: 'Add fractions with unlike denominators',
    description:
      'Add two proper fractions a/b + c/d where b ≠ d, expressing the result in lowest form.',
    strand: 'NUMBER.FRACTIONS',
    canonical_stage: 6,
    prerequisites: ['FRAC.ADDSUB.LIKE', 'FRAC.EQUIV', 'NUM.COMMON.FM'],
    misconceptions: ['MISC.FRAC.ADD-ACROSS', 'MISC.FRAC.FIRST-DENOM', 'MISC.FRAC.NO-SIMPLIFY'],
  },
  {
    skill_id: 'FRAC.ADDSUB.LIKE',
    name: 'Add/subtract fractions with like denominators',
    description: 'Add and subtract fractions that share a denominator.',
    strand: 'NUMBER.FRACTIONS',
    canonical_stage: 5,
    prerequisites: ['FRAC.UNIT'],
    misconceptions: [],
  },
  {
    skill_id: 'FRAC.EQUIV',
    name: 'Equivalent fractions',
    description: 'Generate and recognize equivalent fractions.',
    strand: 'NUMBER.FRACTIONS',
    canonical_stage: 5,
    prerequisites: [],
    misconceptions: [],
  },
  {
    skill_id: 'NUM.COMMON.FM',
    name: 'Common factors and multiples',
    description: 'Find common factors and common multiples of two numbers.',
    strand: 'NUMBER.FACTORS',
    canonical_stage: 5,
    prerequisites: [],
    misconceptions: [],
  },
];

export const MISCONCEPTIONS: Misconception[] = [
  {
    misconception_id: 'MISC.FRAC.ADD-ACROSS',
    belief: 'To add fractions, add the tops and add the bottoms.',
    signature_error: '1/2 + 1/3 = 2/5',
    remediation_target: 'FRAC.EQUIV',
    remediation_title: 'Why adding tops and bottoms cannot work',
    remediation_scenes: [
      {
        component: 'fraction_bars',
        props: {
          bars: [
            { denominator: 2, parts: [{ count: 1, color: 'accent' }], caption: '1/2' },
            { denominator: 5, parts: [{ count: 2, color: 'orange' }], caption: '2/5 — the "add across" answer' },
          ],
        },
        narration_i18n: {
          'en-IN':
            'If 1/2 + 1/3 were 2/5, look what happens: 2/5 is SMALLER than the 1/2 you started with. Adding more can never make less!',
        },
      },
      {
        component: 'fraction_bars',
        props: {
          bars: [
            {
              denominator: 6,
              parts: [
                { count: 3, color: 'accent', label: '1/2 = 3/6' },
                { count: 2, color: 'blue', label: '1/3 = 2/6' },
              ],
              caption: '3/6 + 2/6 = 5/6',
            },
          ],
        },
        narration_i18n: {
          'en-IN':
            'The denominators tell you the SIZE of the pieces. Halves and thirds are different sizes — cut both into sixths first, then count: 3 + 2 = 5 sixths.',
        },
      },
    ],
    parent_summary_i18n: {
      'en-IN':
        'Understands fractions, but when denominators differ, tends to add the tops and bottoms separately (1/2 + 1/3 = 2/5). Practising equivalent fractions usually fixes this.',
    },
  },
  {
    misconception_id: 'MISC.FRAC.FIRST-DENOM',
    belief: 'Add the numerators and keep one of the denominators you can see.',
    signature_error: '1/2 + 1/3 = 2/2',
    remediation_target: 'FRAC.ADDSUB.LIKE',
    remediation_title: 'Why the denominators must match first',
    remediation_scenes: [
      {
        component: 'fraction_bars',
        props: {
          bars: [
            { denominator: 2, parts: [{ count: 1, color: 'accent' }], caption: '1/2 — big pieces' },
            { denominator: 3, parts: [{ count: 1, color: 'blue' }], caption: '1/3 — smaller pieces' },
          ],
        },
        narration_i18n: {
          'en-IN':
            'You can only count pieces together when they are the same size. A half and a third are different sizes — keeping one denominator pretends they are equal.',
        },
      },
    ],
    parent_summary_i18n: {
      'en-IN':
        'When adding fractions with different denominators, adds the tops but keeps one denominator unchanged. Needs a reminder of why like denominators are required before adding.',
    },
  },
  {
    misconception_id: 'MISC.FRAC.NO-SIMPLIFY',
    belief: 'The answer is complete without reducing it to lowest form.',
    signature_error: '1/6 + 1/10 = 16/60',
    remediation_target: 'FRAC.SIMPLIFY',
    remediation_title: 'Finishing the job: lowest form',
    remediation_scenes: [
      {
        component: 'callout',
        props: { tone: 'info' },
        narration_i18n: {
          'en-IN':
            '16/60 and 4/15 are the same amount — but "lowest form" means dividing top and bottom by every common factor. Check: do the top and bottom share a factor? Divide until they share none.',
        },
      },
    ],
    parent_summary_i18n: {
      'en-IN':
        'Adds fractions correctly but often leaves the answer unsimplified. Knows the method; needs the habit of checking for common factors at the end.',
    },
  },
];
