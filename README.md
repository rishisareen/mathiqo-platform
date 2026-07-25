# Mathiqo Platform

Offline maths teaching-content generator + adaptive practice runtime. The goal: **teach** kids maths step by step, not only quiz them.

This repo implements the walking skeleton of the design described in the *Mathiqo Question Bank — Core Design* and *Mathiqo — Student Model* documents: one skill (`FRAC.ADDSUB.UNLIKE`, add fractions with unlike denominators, Class 6 NCERT), taught and practised end to end with everything hand-authored.

## Architecture

Two systems, one narrow contract (core design §5): the **Generator** runs offline and produces a verified, versioned bank; the **Orchestrator** runs at serve time and only *selects* — it never constructs mathematics (§5.1 boundary rule).

```
packages/
  core/          Shared contract types (bank, item, attempt event) + exact fraction
                 arithmetic + seeded PRNG. No dependencies.
  generator/     GENERATOR (offline): templates-as-programs, tier constraint sets,
                 misconception-tagged distractors, exhaustive Stage-3 verification,
                 bank builder. Content: skill nodes, misconception registry, the
                 LSN.FRAC.ADD.UNLIKE.NCERT.v1 lesson script.
  orchestrator/  ORCHESTRATOR (headless): student model (θ update rule, S=0.25,
                 mastery margin, certification) + selection policy (tier targeting,
                 step-down probes, misconception patterns, rescue trigger).
                 Pure functions — testable without a UI (§5.2).
apps/
  runner/        React app: §2.9 component library (fraction bars/circles, number
                 line), lesson player (hook → concept → worked example → guided
                 practice), practice session, remediation interstitials, and an
                 "under the hood" inspector showing the live student model.
```

## Quickstart

```bash
npm install
npm test          # 34 tests: fraction math, Stage-3 verification, update rule, policy
npm run build:bank  # Generator: verify templates exhaustively, emit versioned bank JSON
npm run dev       # Orchestrator/runner at http://localhost:5173
```

The committed `apps/runner/src/bank/bank.json` is the current bank artifact (deterministic build — §5.3 atomic versioned artifact, in git for now).

## What's implemented (mapped to the design docs)

- **Templates as programs** (§2.1–2.2): `TPL.FRAC.ADD.UNLIKE.WORD.001` (MCQ word problem) and `.NUM.001` (numeric entry), authored as TypeScript modules.
- **Difficulty via constraint sets** (§2.3): easy/medium/hard as named bands over D ∈ [0,1].
- **Misconception registry** (§2.4): ADD-ACROSS, FIRST-DENOM, NO-SIMPLIFY with remediation scenes and parent summaries; distractors carry tags; numeric wrong answers are matched against the stored distractor set (§2.7, §5.1).
- **Stage 3 verification, exhaustive** (§3): every valid variable assignment enumerated; answer keys verified against an independent recomputation; collision/drop rates measured exactly; >30% drop rate or empty pool flags the template out of the bank.
- **Student model** (student-model doc §§2–4, 7): Elo-style update with S = 0.25, MCQ guess floor, hint-assisted half-credit, lesson-context low weight with the v0.2.2 precedence fix, certification only via unassisted low-guess formats past the 0.8 margin.
- **Teaching layer** (§6): 4-segment micro-lesson as choreographed component scenes; faded worked example derived from `solution_steps`; guided practice with pre-opened hints; try-one-cold skip; 3-fail rescue trigger; misconception micro-explainers.
- **Attempt events** (student-model §9): full provenance per attempt (bank/template/graph versions, θ before/after), persisted in localStorage.

## Deliberately out of scope (for now)

AI template drafting (Stage 2), second country/locale, Hindi + TTS audio, placement walks across a real graph, review scheduling/forgetting, prerequisite backward walks (needs >1 skill), timeouts/abandonment guard, a real backend. The schemas carry the fields (`_i18n` keys, `context`, `graph_version`) so none of these require breaking changes.

## Next steps

1. Put it in front of 2–3 kids (Class 5–6) and watch: can a child who fails the cold check do the skill after the lesson?
2. Author templates for the 2–3 prerequisite skills so the §2.5 backward walk becomes real.
3. Extract a data-only template format + expression checker, then use the hand-authored templates as gold exemplars for AI drafting (Stage 2).
