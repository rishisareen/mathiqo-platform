// Stage 3 as a test suite: the bank is only trustworthy if these pass.

import { describe, expect, it } from 'vitest';
import { Frac, parseFrac } from '@mathiqo/core';
import { ALL_TEMPLATES } from '../templates/frac-add-unlike.ts';
import { verifyTemplate } from '../verify.ts';
import { buildBank } from '../bank.ts';

describe('template verification (exhaustive)', () => {
  for (const def of ALL_TEMPLATES) {
    it(`${def.template_id}: every tier satisfiable, zero answer mismatches, drop rate < 30%`, () => {
      const report = verifyTemplate(def);
      for (const t of report.tiers) {
        expect(t.satisfying, `${t.tier} satisfiable`).toBeGreaterThan(0);
        expect(t.answer_mismatches, `${t.tier} answer keys`).toBe(0);
        expect(t.drop_rate, `${t.tier} drop rate`).toBeLessThan(0.3);
        expect(t.valid, `${t.tier} pool floor`).toBeGreaterThanOrEqual(10);
      }
      expect(report.flagged).toBe(false);
    });
  }
});

describe('built bank invariants', () => {
  const { bank } = buildBank('2026-07-25T00:00:00.000Z');

  it('has instances for both templates across all three tiers', () => {
    for (const tpl of bank.templates) {
      expect(tpl.tiers.map((t) => t.tier)).toEqual(['easy', 'medium', 'hard']);
      for (const t of tpl.tiers) expect(t.pool_size).toBeGreaterThanOrEqual(8);
    }
    expect(bank.templates.length).toBe(2);
  });

  it('every instance: answer is lowest form, matches independent recomputation', () => {
    for (const inst of bank.instances) {
      const { a, b, c, d } = inst.variables;
      const recomputed = new Frac(a * d + c * b, b * d).simplify();
      expect(inst.answer_text).toBe(recomputed.toString());
      expect(parseFrac(inst.answer_text)!.isLowestForm()).toBe(true);
    }
  });

  it('every MCQ instance: 4 options, exactly one correct, all texts distinct, values distinct except tagged unsimplified', () => {
    for (const inst of bank.instances.filter((i) => i.question_type === 'mcq_4')) {
      const opts = inst.options!;
      expect(opts.length).toBe(4);
      expect(opts.filter((o) => o.correct).length).toBe(1);
      expect(new Set(opts.map((o) => o.text)).size).toBe(4);
      const answer = parseFrac(inst.answer_text)!;
      for (const o of opts.filter((x) => !x.correct)) {
        const f = parseFrac(o.text)!;
        if (f.eqValue(answer)) {
          expect(o.unsimplified, `${inst.instance_id} option ${o.text} equals answer but not tagged`).toBe(true);
          expect(o.misconception_id).toBe('MISC.FRAC.NO-SIMPLIFY');
        }
        expect(o.misconception_id, 'every wrong option carries a tag').toBeTruthy();
      }
    }
  });

  it('every instance stores its distractor set (§5.1 bank requirement)', () => {
    for (const inst of bank.instances) {
      expect(inst.distractor_set.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('lesson template refs resolve at the stated tier (§6.3 Stage 3 lesson check)', () => {
    for (const lesson of bank.lessons) {
      for (const seg of lesson.segments) {
        if (seg.template_ref) {
          const matches = bank.instances.filter(
            (i) => i.template_id === seg.template_ref && i.tier === seg.tier,
          );
          expect(matches.length, `${lesson.lesson_id} → ${seg.template_ref}@${seg.tier}`).toBeGreaterThan(0);
        }
        for (const tag of seg.watch_out ?? []) {
          expect(bank.misconceptions.some((m) => m.misconception_id === tag)).toBe(true);
        }
      }
    }
  });

  it('misconception tags on options exist in the registry', () => {
    const known = new Set(bank.misconceptions.map((m) => m.misconception_id));
    for (const inst of bank.instances) {
      for (const rec of inst.distractor_set) expect(known.has(rec.misconception_id)).toBe(true);
    }
  });

  it('bank build is deterministic', () => {
    const again = buildBank('2026-07-25T00:00:00.000Z');
    expect(JSON.stringify(again.bank)).toBe(JSON.stringify(bank));
  });
});
