// Session runner, item half (§5.2): renders an instance, collects the response,
// applies the assistance rules — hint ladder, auto-offer at ~1.5× expected time.
// Everything shown is a LOOKUP from the bank; nothing is composed here (§5.1).

import { useEffect, useRef, useState } from 'react';
import type { ItemInstance } from '@mathiqo/core';
import { classifyResponse, type Classification } from '@mathiqo/orchestrator';

export interface ItemResult {
  raw: string;
  classification: Classification;
  hints_used: number;
  hint_auto_offered: boolean;
  time_taken_sec: number;
}

export function ItemView({
  instance,
  prompt,
  hintsPreOpened = false,
  onComplete,
}: {
  instance: ItemInstance;
  prompt?: string;
  hintsPreOpened?: boolean;
  onComplete: (r: ItemResult) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [numeric, setNumeric] = useState('');
  const [hintsShown, setHintsShown] = useState(hintsPreOpened ? 1 : 0);
  const [nudge, setNudge] = useState(false);
  const [result, setResult] = useState<ItemResult | null>(null);
  const startRef = useRef(Date.now());
  const nudgedRef = useRef(false);

  useEffect(() => {
    const t = setTimeout(() => {
      if (!result) {
        setNudge(true);
        nudgedRef.current = true;
      }
    }, instance.estimated_time_sec * 1.5 * 1000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isMcq = instance.question_type === 'mcq_4';
  const canSubmit = isMcq ? selected !== null : numeric.trim().length > 0;

  const submit = () => {
    if (!canSubmit || result) return;
    const raw = isMcq ? selected! : numeric.trim();
    setResult({
      raw,
      classification: classifyResponse(instance, raw),
      hints_used: hintsShown,
      hint_auto_offered: nudgedRef.current,
      time_taken_sec: Math.round((Date.now() - startRef.current) / 1000),
    });
    setNudge(false);
  };

  return (
    <div>
      {prompt && <div className="seg-label">{prompt}</div>}
      <p className="stem">{instance.stem}</p>

      {isMcq ? (
        <div className="options">
          {instance.options!.map((o) => (
            <button
              key={o.key}
              className={`option ${selected === o.key ? 'selected' : ''}`}
              onClick={() => !result && setSelected(o.key)}
            >
              <span className="key">{o.key}</span>
              {o.text}
            </button>
          ))}
        </div>
      ) : (
        <input
          className="numeric"
          value={numeric}
          onChange={(e) => setNumeric(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
          placeholder="e.g. 5/6"
          disabled={!!result}
          autoFocus
        />
      )}

      {hintsShown > 0 && (
        <div className="hint-box">
          {instance.hints.slice(0, hintsShown).map((h, i) => (
            <p key={i}>💡 {h}</p>
          ))}
        </div>
      )}

      {!result && (
        <div className="btn-row">
          <button onClick={submit} disabled={!canSubmit}>
            Check
          </button>
          {hintsShown < instance.hints.length && (
            <button className={`secondary ${nudge ? 'nudge' : ''}`} onClick={() => setHintsShown(hintsShown + 1)}>
              {nudge ? 'Stuck? Try a hint' : 'Hint'}
            </button>
          )}
        </div>
      )}

      {result && (
        <div className={`feedback ${result.classification.correct ? 'good' : 'bad'}`}>
          {result.classification.correct ? (
            <p>
              <strong>Correct!</strong> {instance.answer_text} it is. 🎉
            </p>
          ) : (
            <>
              <p>
                <strong>Not quite.</strong> The answer is <strong>{instance.answer_text}</strong>.
              </p>
              <ol className="solution">
                {instance.solution_steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </>
          )}
          <div className="btn-row">
            <button onClick={() => onComplete(result)}>Continue</button>
          </div>
        </div>
      )}
    </div>
  );
}
