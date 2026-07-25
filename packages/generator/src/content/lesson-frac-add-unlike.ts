// LSN.FRAC.ADD.UNLIKE.NCERT.v1 — the §6 micro-lesson, hand-authored.
// Four segments: hook → concept → worked example → guided practice.
// Segments 3–4 are references into the template pool (§6.1: reused, not authored).
// A lesson is data: component scenes + narration, played by the runner (§6.2).

import type { Lesson } from '@mathiqo/core';

export const LESSON_FRAC_ADD_UNLIKE: Lesson = {
  lesson_id: 'LSN.FRAC.ADD.UNLIKE.NCERT.v1',
  skill_id: 'FRAC.ADDSUB.UNLIKE',
  pedagogy_variant: 'NCERT',
  review_status: 'draft',
  segments: [
    {
      type: 'hook',
      scenes: [
        {
          component: 'fraction_circles',
          props: {
            circles: [
              {
                denominator: 7,
                parts: [
                  { count: 2, color: 'accent', label: 'Ravi: 2/7' },
                  { count: 3, color: 'blue', label: 'Priya: 3/7' },
                ],
                caption: '2/7 + 3/7 = 5/7',
              },
            ],
          },
          narration_i18n: {
            'en-IN':
              'You already know this one. Ravi ate 2/7 of a roti and Priya ate 3/7. Same-size pieces — just count them together: 5/7. Easy.',
          },
        },
        {
          component: 'fraction_bars',
          props: {
            bars: [
              { denominator: 2, parts: [{ count: 1, color: 'accent' }], caption: '1/2' },
              { denominator: 3, parts: [{ count: 1, color: 'blue' }], caption: '1/3' },
            ],
          },
          narration_i18n: {
            'en-IN':
              'Now try this: 1/2 + 1/3. Look carefully at the pieces… a half and a third are NOT the same size. Can you still just count them together?',
          },
        },
        {
          component: 'fraction_bars',
          props: {
            bars: [
              { denominator: 2, parts: [{ count: 1, color: 'accent' }], caption: 'just the 1/2' },
              { denominator: 5, parts: [{ count: 2, color: 'orange' }], caption: '2/5 — smaller!' },
            ],
          },
          narration_i18n: {
            'en-IN':
              'Maybe add tops and bottoms? 1+1 = 2 and 2+3 = 5, so 2/5? But wait — 2/5 is SMALLER than the 1/2 we started with. Eating more roti cannot leave you with less. Something is wrong with that method.',
          },
        },
      ],
    },
    {
      type: 'concept',
      watch_out: ['MISC.FRAC.ADD-ACROSS'],
      scenes: [
        {
          component: 'fraction_bars',
          props: {
            bars: [
              { denominator: 2, parts: [{ count: 1, color: 'accent' }], caption: '1/2' },
              { denominator: 6, parts: [{ count: 3, color: 'accent' }], caption: '1/2 = 3/6' },
            ],
          },
          narration_i18n: {
            'en-IN':
              'Here is the trick: cut every piece into SIXTHS. A half is exactly 3 sixths — same amount, smaller pieces.',
          },
        },
        {
          component: 'fraction_bars',
          props: {
            bars: [
              { denominator: 3, parts: [{ count: 1, color: 'blue' }], caption: '1/3' },
              { denominator: 6, parts: [{ count: 2, color: 'blue' }], caption: '1/3 = 2/6' },
            ],
          },
          narration_i18n: {
            'en-IN': 'And a third is exactly 2 sixths. Why sixths? Because 6 is the smallest number that both 2 and 3 divide into — the LCM.',
          },
        },
        {
          component: 'fraction_bars',
          props: {
            bars: [
              {
                denominator: 6,
                parts: [
                  { count: 3, color: 'accent', label: '3/6' },
                  { count: 2, color: 'blue', label: '2/6' },
                ],
                caption: '3/6 + 2/6 = 5/6',
              },
            ],
          },
          narration_i18n: {
            'en-IN': 'Now every piece is the same size, so we can finally count: 3 sixths + 2 sixths = 5 sixths.',
          },
        },
        {
          component: 'number_line',
          props: { denominator: 6, points: [{ value: '5/6', label: '5/6', color: 'accent' }] },
          narration_i18n: {
            'en-IN': 'On the number line, 5/6 sits just below 1 — which makes sense: half a roti plus a third of a roti is almost the whole roti.',
          },
        },
        {
          component: 'callout',
          props: { tone: 'warning' },
          narration_i18n: {
            'en-IN':
              'Watch out: the most common trap is adding tops and bottoms (getting 2/5). Remember the roti — adding more can never make less. Make the pieces the same size FIRST.',
          },
        },
      ],
    },
    {
      type: 'worked_example',
      template_ref: 'TPL.FRAC.ADD.UNLIKE.WORD.001',
      tier: 'easy',
      fading: ['full', 'hide_last_step'],
    },
    {
      type: 'guided_practice',
      template_ref: 'TPL.FRAC.ADD.UNLIKE.WORD.001',
      tier: 'easy',
      count: 2,
      hints: 'pre_opened',
    },
  ],
};
