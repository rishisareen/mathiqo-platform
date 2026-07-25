// Stage 3 — Verification (code, 100% of items). For these small integer domains
// the check is EXHAUSTIVE, not statistical (§3 Stage 3): one enumeration pass
// proves satisfiability, verifies every answer key against an independent
// recomputation, and measures the exact drop rate per tier.

import { Frac, type Tier } from '@mathiqo/core';
import { buildTier, enumerateDomain, type DropReason, type TemplateDef } from './template.ts';

export interface TierReport {
  tier: Tier;
  difficulty: number;
  satisfying: number;
  valid: number;
  drops: Record<DropReason, number>;
  drop_rate: number;
  answer_mismatches: number;
  flagged: boolean;
  flag_reasons: string[];
}

export interface TemplateReport {
  template_id: string;
  tiers: TierReport[];
  flagged: boolean;
}

/** Independent recomputation of the family's answer — deliberately NOT def.answer. */
function independentAnswer(v: Record<string, number>): Frac {
  // cross-multiplication method, vs. the template's LCM method
  return new Frac(v.a * v.d + v.c * v.b, v.b * v.d).simplify();
}

const DROP_RATE_FLAG = 0.3; // §3 Stage 3: heavy dropping silently skews the pool

export function verifyTemplate(def: TemplateDef): TemplateReport {
  const domain = enumerateDomain(def);
  const tiers: TierReport[] = def.tiers.map((spec) => {
    const build = buildTier(def, spec, domain);
    let answer_mismatches = 0;
    for (const cand of build.valid) {
      if (!cand.answer.sameForm(independentAnswer(cand.vars))) answer_mismatches++;
      // every option value must be re-derivable: options3 already carry Fracs,
      // but re-assert distinctness as a belt-and-braces invariant
      const texts = new Set([cand.answer.toString(), ...cand.options3.map((o) => o.frac.toString())]);
      if (def.question_type === 'mcq_4' && texts.size !== 4) answer_mismatches++;
    }
    const dropped = Object.values(build.drops).reduce((a, b) => a + b, 0);
    const drop_rate = build.satisfying === 0 ? 1 : dropped / build.satisfying;
    const flag_reasons: string[] = [];
    if (build.satisfying === 0) flag_reasons.push('constraints unsatisfiable');
    if (drop_rate > DROP_RATE_FLAG) flag_reasons.push(`drop rate ${(drop_rate * 100).toFixed(1)}% > 30%`);
    if (answer_mismatches > 0) flag_reasons.push(`${answer_mismatches} answer-key mismatches`);
    if (build.valid.length < 10) flag_reasons.push(`pool only ${build.valid.length} variants`);
    return {
      tier: spec.tier,
      difficulty: spec.difficulty,
      satisfying: build.satisfying,
      valid: build.valid.length,
      drops: build.drops,
      drop_rate,
      answer_mismatches,
      flagged: flag_reasons.length > 0,
      flag_reasons,
    };
  });
  return { template_id: def.template_id, tiers, flagged: tiers.some((t) => t.flagged) };
}

export function formatReport(r: TemplateReport): string {
  const lines = [`${r.template_id} ${r.flagged ? '⚠ FLAGGED' : '✓'}`];
  for (const t of r.tiers) {
    lines.push(
      `  ${t.tier.padEnd(6)} D=${t.difficulty}  satisfying=${t.satisfying}  valid=${t.valid}  ` +
        `dropRate=${(t.drop_rate * 100).toFixed(1)}%  mismatches=${t.answer_mismatches}` +
        (t.flag_reasons.length ? `  [${t.flag_reasons.join('; ')}]` : ''),
    );
  }
  return lines.join('\n');
}
