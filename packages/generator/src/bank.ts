// Stage 5 — the bank build: an atomic, versioned artifact (§5.3). The runner
// (Orchestrator) only ever SELECTS from it; nothing here runs at serve time.

import type { Bank, ItemInstance, TemplateSummary } from '@mathiqo/core';
import { buildTier, materialize, LOCALE_IN, type TemplateDef } from './template.ts';
import { verifyTemplate, type TemplateReport } from './verify.ts';
import { ALL_TEMPLATES } from './templates/frac-add-unlike.ts';
import { SKILLS, MISCONCEPTIONS } from './content/registry.ts';
import { LESSON_FRAC_ADD_UNLIKE } from './content/lesson-frac-add-unlike.ts';

export const POOL_CAP = 40; // §5.1: pools are capped, not complete

export interface BankBuildResult {
  bank: Bank;
  reports: TemplateReport[];
}

export function buildBank(builtAt: string): BankBuildResult {
  const reports: TemplateReport[] = [];
  const instances: ItemInstance[] = [];
  const templates: TemplateSummary[] = [];

  for (const def of ALL_TEMPLATES as TemplateDef[]) {
    const report = verifyTemplate(def);
    reports.push(report);
    if (report.flagged) {
      // The trust gate: a flagged template never reaches the bank (§3 Stage 3).
      continue;
    }
    const summary: TemplateSummary = {
      template_id: def.template_id,
      template_version: def.template_version,
      skill_ids: def.skill_ids,
      question_type: def.question_type,
      tiers: [],
    };
    for (const spec of def.tiers) {
      const build = buildTier(def, spec);
      const pool = materialize(def, build, LOCALE_IN, POOL_CAP);
      instances.push(...pool);
      summary.tiers.push({
        tier: spec.tier,
        difficulty: spec.difficulty,
        combos_valid: build.valid.length,
        pool_size: pool.length,
      });
    }
    templates.push(summary);
  }

  const bank: Bank = {
    bank_version: '0.1.0',
    graph_version: 'g1',
    built_at: builtAt,
    skills: SKILLS,
    misconceptions: MISCONCEPTIONS,
    templates,
    instances,
    lessons: [LESSON_FRAC_ADD_UNLIKE],
  };
  return { bank, reports };
}
