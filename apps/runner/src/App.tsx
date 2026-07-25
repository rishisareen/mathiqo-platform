// The Orchestrator's runtime shell: mode flow (cold check → lesson → practice →
// remediation) with all decisions delegated to @mathiqo/orchestrator policy
// functions. State persists to localStorage; every update flows through the
// attempt log, so the Inspector can always explain "why does the app think that".

import { useEffect, useMemo, useState } from 'react';
import type { AttemptContext, AttemptEvent, Bank, ItemInstance } from '@mathiqo/core';
import {
  applyAttempt,
  initialSkillState,
  misconceptionPattern,
  needsRescue,
  pickInstance,
  serveNext,
  type AttemptSummary,
  type SkillState,
} from '@mathiqo/orchestrator';
import bankJson from './bank/bank.json';
import { ItemView, type ItemResult } from './session/ItemView.tsx';
import { LessonPlayer } from './session/LessonPlayer.tsx';
import { Inspector } from './session/Inspector.tsx';
import { SceneView } from './components/MathViz.tsx';

const bank = bankJson as unknown as Bank;
const SKILL = bank.skills[0];
const LESSON = bank.lessons[0];
const STORAGE_KEY = 'mathiqo.student.v1';
const SESSION_ID = crypto.randomUUID();

interface Student {
  skill: SkillState;
  seen: string[];
  attempts: AttemptEvent[];
  lesson_viewed: boolean;
  cold_done: boolean;
  last_teach_at: number;
  last_remediation_at: number;
}

const freshStudent = (): Student => ({
  skill: initialSkillState(),
  seen: [],
  attempts: [],
  lesson_viewed: false,
  cold_done: false,
  last_teach_at: 0,
  last_remediation_at: 0,
});

function loadStudent(): Student {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Student;
  } catch {
    /* fall through to fresh */
  }
  return freshStudent();
}

type Mode = 'home' | 'cold' | 'lesson' | 'practice' | 'remediate';

const summarize = (a: AttemptEvent): AttemptSummary => ({
  instance_id: a.item_instance_id,
  tier: a.tier,
  context: a.context,
  correct: a.correct,
  misconception_id: a.misconception_id,
  hints_used: a.hints_used,
});

export function App() {
  const [student, setStudent] = useState<Student>(loadStudent);
  const [mode, setMode] = useState<Mode>('home');
  const [remediating, setRemediating] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(student));
  }, [student]);

  /** Record an attempt: build the §9 event, run the update rule, advance flow. */
  const record = (
    instance: ItemInstance,
    r: ItemResult,
    context: AttemptContext,
    afterUpdate?: (next: Student, newlyCertified: boolean) => void,
  ) => {
    setStudent((prev) => {
      const outcome = r.classification.correct
        ? r.hints_used > 0
          ? 'hint_correct'
          : 'correct'
        : 'wrong';
      const upd = applyAttempt(prev.skill, {
        b: instance.difficulty,
        format: instance.question_type === 'mcq_4' ? 'mcq' : 'low_guess',
        outcome,
        context,
      });
      const event: AttemptEvent = {
        event_id: crypto.randomUUID(),
        session_id: SESSION_ID,
        timestamp: new Date().toISOString(),
        item_instance_id: instance.instance_id,
        template_id: instance.template_id,
        template_version: instance.template_version,
        bank_version: bank.bank_version,
        graph_version: bank.graph_version,
        skill_ids: instance.skill_ids,
        question_type: instance.question_type,
        tier: instance.tier,
        b: instance.difficulty,
        context,
        response_raw: r.raw,
        correct: r.classification.correct,
        misconception_id: r.classification.misconception_id,
        hints_used: r.hints_used,
        hint_auto_offered: r.hint_auto_offered,
        time_taken_sec: r.time_taken_sec,
        theta_before: prev.skill.theta,
        theta_after: upd.state.theta,
        n_before: prev.skill.n,
      };
      const next: Student = {
        ...prev,
        skill: upd.state,
        seen: [...prev.seen, instance.instance_id],
        attempts: [...prev.attempts, event],
      };
      if (upd.newly_certified) {
        setToast(`🏅 Skill certified at depth ${upd.state.certified_depth} — reliably solid here!`);
      }
      afterUpdate?.(next, upd.newly_certified);
      return next;
    });
  };

  // --- flow decisions after each practice attempt (§2.5, §6.4) ---
  const afterPractice = (next: Student) => {
    const sinceRemediation = next.attempts.slice(next.last_remediation_at).map(summarize);
    const pattern = misconceptionPattern(sinceRemediation);
    if (pattern) {
      setRemediating(pattern);
      setMode('remediate');
      setStudent((s) => ({ ...s, last_remediation_at: s.attempts.length }));
      return;
    }
    const sinceTeach = next.attempts.slice(next.last_teach_at).map(summarize);
    if (needsRescue(sinceTeach)) {
      setToast('Let’s look at this together — a short lesson first.');
      setStudent((s) => ({ ...s, last_teach_at: s.attempts.length }));
      setMode('lesson');
    }
  };

  const start = () => {
    setToast(null);
    if (!student.cold_done) setMode('cold');
    else setMode('practice');
  };

  // --- views ---

  const recentSummaries = useMemo(
    () => student.attempts.slice(student.last_teach_at).map(summarize),
    [student.attempts, student.last_teach_at],
  );

  const currentDecision = useMemo(
    () => serveNext(bank, student.skill, recentSummaries, student.seen),
    // re-serve only when the attempt count changes, not on unrelated state
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [student.attempts.length, mode],
  );

  const coldPick = useMemo(
    () => pickInstance(bank, 'numeric_entry', 'medium', student.seen),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mode],
  );

  const remediation = remediating
    ? bank.misconceptions.find((m) => m.misconception_id === remediating)
    : null;

  return (
    <div className="layout">
      <div className="main-col">
        <div className="card" style={{ paddingBottom: 16 }}>
          <h1>Mathiqo</h1>
          <p className="subtitle">
            {SKILL.name} · Class 6 · NCERT — bank v{bank.bank_version}
          </p>
        </div>

        {toast && <div className="toast">{toast}</div>}

        {mode === 'home' && (
          <div className="card">
            <h2>{SKILL.name}</h2>
            <p>{SKILL.description}</p>
            <p className="muted">
              {student.skill.certified_depth !== null
                ? `Certified at depth ${student.skill.certified_depth} ✅`
                : student.attempts.length > 0
                  ? `${student.attempts.length} attempts so far — keep going!`
                  : 'New skill — we’ll start with one quick question to see what you already know.'}
            </p>
            <div className="btn-row">
              <button onClick={start}>Start</button>
              <button
                className="secondary"
                onClick={() => {
                  // §6.4: "teach me this" — the lesson may always be watched.
                  setToast(null);
                  setStudent((s) => ({ ...s, last_teach_at: s.attempts.length }));
                  setMode('lesson');
                }}
              >
                Teach me this
              </button>
              <button
                className="ghost"
                onClick={() => {
                  localStorage.removeItem(STORAGE_KEY);
                  setStudent(freshStudent());
                  setToast(null);
                  setMode('home');
                }}
              >
                Reset student
              </button>
            </div>
          </div>
        )}

        {mode === 'cold' && coldPick && (
          <div className="card">
            <ItemView
              key={coldPick.instance.instance_id}
              instance={coldPick.instance}
              prompt="Quick check — try this one cold. Pass it and we skip the lesson."
              onComplete={(r) =>
                record(coldPick.instance, r, 'probe', (next, _cert) => {
                  setStudent((s) => ({ ...s, cold_done: true }));
                  if (r.classification.correct) {
                    setToast('You already know this — straight to practice! 🚀');
                    setMode('practice');
                  } else {
                    setToast(null);
                    setStudent((s) => ({ ...s, last_teach_at: next.attempts.length }));
                    setMode('lesson');
                  }
                })
              }
            />
          </div>
        )}

        {mode === 'lesson' && (
          <LessonPlayer
            lesson={LESSON}
            bank={bank}
            onLessonAttempt={(inst, r) => record(inst, r, 'lesson')}
            onInstanceShown={(inst) =>
              setStudent((s) =>
                s.seen.includes(inst.instance_id) ? s : { ...s, seen: [...s.seen, inst.instance_id] },
              )
            }
            onDone={() => {
              setStudent((s) => ({ ...s, lesson_viewed: true, last_teach_at: s.attempts.length }));
              setToast('Lesson done — now the real thing. You’ve got this.');
              setMode('practice');
            }}
          />
        )}

        {mode === 'practice' && currentDecision && (
          <div className="card">
            <ItemView
              key={currentDecision.instance.instance_id}
              instance={currentDecision.instance}
              onComplete={(r) =>
                record(
                  currentDecision.instance,
                  r,
                  currentDecision.reason.startsWith('certification') || currentDecision.reason.startsWith('step-down')
                    ? 'probe'
                    : 'practice',
                  afterPractice,
                )
              }
            />
            <p className="muted" style={{ marginTop: 12, marginBottom: 0 }}>
              <em>why this item: {currentDecision.reason}{currentDecision.pool_exhausted ? ' · pool exhausted — repeating' : ''}</em>
            </p>
          </div>
        )}

        {mode === 'remediate' && remediation && (
          <div className="card">
            <div className="seg-label">Let’s fix one idea</div>
            <h2>{remediation.remediation_title}</h2>
            {remediation.remediation_scenes.map((scene, i) => (
              <SceneView key={i} scene={scene} />
            ))}
            <div className="btn-row">
              <button
                onClick={() => {
                  setRemediating(null);
                  setMode('practice');
                }}
              >
                Got it — back to practice
              </button>
            </div>
          </div>
        )}

        {(mode === 'practice' || mode === 'cold') && (
          <button className="ghost" onClick={() => setMode('home')}>
            ← Home
          </button>
        )}
      </div>

      <Inspector skill={student.skill} attempts={student.attempts} bank={bank} />
    </div>
  );
}
