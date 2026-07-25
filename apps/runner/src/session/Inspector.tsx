// "Under the hood" panel: makes the invisible student model visible for demos
// and pilots. Every number here is reconstructible from the attempt log —
// the student-model doc's auditability principle, on screen.

import type { AttemptEvent, Bank } from '@mathiqo/core';
import { expectedP, kFor, TIER_D, TIERS, type SkillState } from '@mathiqo/orchestrator';

export function Inspector({
  skill,
  attempts,
  bank,
}: {
  skill: SkillState;
  attempts: AttemptEvent[];
  bank: Bank;
}) {
  const miscCounts = new Map<string, number>();
  for (const a of attempts) {
    if (a.misconception_id) miscCounts.set(a.misconception_id, (miscCounts.get(a.misconception_id) ?? 0) + 1);
  }
  const scaleMax = 1.1;
  const pct = (v: number) => `${Math.max(0, Math.min(1, v / scaleMax)) * 100}%`;

  return (
    <aside className="inspector">
      <h3>Under the hood (demo)</h3>
      <div>
        θ = <strong className="mono">{skill.theta.toFixed(3)}</strong>
        <span className="muted"> · n = {skill.n} · K = {kFor(skill.n).toFixed(3)}</span>
      </div>
      <div className="theta-bar">
        <div className="theta-fill" style={{ width: pct(skill.theta) }} />
        {TIERS.map((t) => (
          <div key={t} className="theta-mark" style={{ left: pct(TIER_D[t]) }} title={`${t} (D=${TIER_D[t]})`} />
        ))}
      </div>
      <table>
        <tbody>
          {TIERS.map((t) => (
            <tr key={t}>
              <td>{t} (D={TIER_D[t]})</td>
              <td className="mono">P(correct) {(expectedP(skill.theta, TIER_D[t]) * 100).toFixed(0)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {skill.certified_depth !== null ? (
          <span className="badge">certified @ D={skill.certified_depth}</span>
        ) : (
          <span className="muted">not yet certified (needs unassisted numeric entry with P ≥ 80%)</span>
        )}
      </p>

      {miscCounts.size > 0 && (
        <>
          <h3>Misconception evidence</h3>
          <table>
            <tbody>
              {[...miscCounts.entries()].map(([id, c]) => (
                <tr key={id}>
                  <td title={bank.misconceptions.find((m) => m.misconception_id === id)?.belief}>
                    {id.replace('MISC.FRAC.', '')}
                  </td>
                  <td className="mono">{c}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h3>Attempt log (last 8)</h3>
      <table>
        <tbody>
          {attempts.slice(-8).map((a) => (
            <tr key={a.event_id}>
              <td>{a.tier[0].toUpperCase()}</td>
              <td>{a.question_type === 'mcq_4' ? 'mcq' : 'num'}</td>
              <td>{a.context === 'lesson' ? '📖' : a.correct ? '✓' : '✗'}</td>
              <td className="muted">{a.misconception_id ? a.misconception_id.replace('MISC.FRAC.', '') : ''}</td>
              <td className="mono">{a.theta_after.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {attempts.length === 0 && <p className="muted">No attempts yet.</p>}
    </aside>
  );
}
