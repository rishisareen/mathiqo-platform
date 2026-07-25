// Plays a §6 micro-lesson: hook → concept → worked example (faded) → guided
// practice. The lesson is bank data; this component only choreographs it.
// Guided/faded attempts flow up as context: 'lesson' (low weight, never certify).

import { useEffect, useMemo, useState } from 'react';
import type { Bank, ItemInstance, Lesson, LessonSegment } from '@mathiqo/core';
import { SceneView } from '../components/MathViz.tsx';
import { ItemView, type ItemResult } from './ItemView.tsx';

const SEGMENT_TITLES: Record<LessonSegment['type'], string> = {
  hook: 'A puzzle',
  concept: 'The idea',
  worked_example: 'Watch it work',
  guided_practice: 'Your turn (with help)',
};

export function LessonPlayer({
  lesson,
  bank,
  onLessonAttempt,
  onInstanceShown,
  onDone,
}: {
  lesson: Lesson;
  bank: Bank;
  onLessonAttempt: (instance: ItemInstance, r: ItemResult) => void;
  /** Fully-worked instances record no attempt but must still enter the seen filter (§5.4). */
  onInstanceShown: (instance: ItemInstance) => void;
  onDone: () => void;
}) {
  const [segIdx, setSegIdx] = useState(0);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [stepsShown, setStepsShown] = useState(1);
  const [fadeIdx, setFadeIdx] = useState(0);
  const [guidedIdx, setGuidedIdx] = useState(0);

  // Resolve template refs against the bank pool once, in order:
  // worked-example fading takes the first instances, guided practice the next.
  const refInstances = useMemo(() => {
    const map = new Map<string, ItemInstance[]>();
    let cursor = 0;
    for (const seg of lesson.segments) {
      if (!seg.template_ref) continue;
      const pool = bank.instances.filter(
        (i) => i.template_id === seg.template_ref && i.tier === seg.tier,
      );
      const need = seg.type === 'worked_example' ? (seg.fading?.length ?? 1) : (seg.count ?? 1);
      map.set(`${segTypeKey(seg)}`, pool.slice(cursor, cursor + need));
      cursor += need;
    }
    return map;
  }, [lesson, bank]);

  const seg = lesson.segments[segIdx];
  const nextSegment = () => {
    if (segIdx + 1 >= lesson.segments.length) {
      onDone();
      return;
    }
    setSegIdx(segIdx + 1);
    setSceneIdx(0);
    setStepsShown(1);
    setFadeIdx(0);
    setGuidedIdx(0);
  };

  return (
    <div className="card">
      <div className="progress-dots">
        {lesson.segments.map((s, i) => (
          <span key={i} className={`dot ${i === segIdx ? 'active' : i < segIdx ? 'done' : ''}`} />
        ))}
      </div>
      <div className="seg-label">{SEGMENT_TITLES[seg.type]}</div>

      {(seg.type === 'hook' || seg.type === 'concept') && seg.scenes && (
        <>
          <SceneView scene={seg.scenes[sceneIdx]} />
          <div className="btn-row">
            {sceneIdx > 0 && (
              <button className="secondary" onClick={() => setSceneIdx(sceneIdx - 1)}>
                Back
              </button>
            )}
            <button
              onClick={() =>
                sceneIdx + 1 < seg.scenes!.length ? setSceneIdx(sceneIdx + 1) : nextSegment()
              }
            >
              Next
            </button>
          </div>
        </>
      )}

      {seg.type === 'worked_example' && (
        <WorkedExample
          seg={seg}
          instances={refInstances.get(segTypeKey(seg)) ?? []}
          fadeIdx={fadeIdx}
          stepsShown={stepsShown}
          setStepsShown={setStepsShown}
          onFadedAttempt={onLessonAttempt}
          onInstanceShown={onInstanceShown}
          advanceFade={() => {
            const total = seg.fading?.length ?? 1;
            if (fadeIdx + 1 < total) {
              setFadeIdx(fadeIdx + 1);
              setStepsShown(1);
            } else nextSegment();
          }}
        />
      )}

      {seg.type === 'guided_practice' && (
        <GuidedPractice
          instances={refInstances.get(segTypeKey(seg)) ?? []}
          guidedIdx={guidedIdx}
          onAttempt={(inst, r) => {
            onLessonAttempt(inst, r);
            if (guidedIdx + 1 < (seg.count ?? 1)) setGuidedIdx(guidedIdx + 1);
            else nextSegment();
          }}
        />
      )}
    </div>
  );
}

function segTypeKey(seg: LessonSegment): string {
  return `${seg.type}:${seg.template_ref}:${seg.tier}`;
}

function WorkedExample({
  seg,
  instances,
  fadeIdx,
  stepsShown,
  setStepsShown,
  onFadedAttempt,
  onInstanceShown,
  advanceFade,
}: {
  seg: LessonSegment;
  instances: ItemInstance[];
  fadeIdx: number;
  stepsShown: number;
  setStepsShown: (n: number) => void;
  onFadedAttempt: (instance: ItemInstance, r: ItemResult) => void;
  onInstanceShown: (instance: ItemInstance) => void;
  advanceFade: () => void;
}) {
  const mode = seg.fading?.[fadeIdx] ?? 'full';
  const inst = instances[fadeIdx];
  useEffect(() => {
    if (inst && mode === 'full') onInstanceShown(inst);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inst?.instance_id, mode]);
  if (!inst) return <button onClick={advanceFade}>Next</button>;

  if (mode === 'full') {
    const allShown = stepsShown >= inst.solution_steps.length;
    return (
      <div>
        <p className="stem">{inst.stem}</p>
        <ol className="solution">
          {inst.solution_steps.slice(0, stepsShown).map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
        <div className="btn-row">
          {!allShown ? (
            <button onClick={() => setStepsShown(stepsShown + 1)}>Show next step</button>
          ) : (
            <button onClick={advanceFade}>Now you finish one</button>
          )}
        </div>
      </div>
    );
  }

  // hide_last_step: steps minus the last are given; the student supplies the answer.
  // Classify as numeric entry against the same instance record.
  const numericTwin: ItemInstance = { ...inst, question_type: 'numeric_entry', options: null };
  return (
    <div>
      <div className="callout callout-info">
        <p className="narration">The last step is yours — finish it off.</p>
      </div>
      <p className="stem">{inst.stem}</p>
      <ol className="solution">
        {inst.solution_steps.slice(0, inst.solution_steps.length - 1).map((s, i) => (
          <li key={i}>{s}</li>
        ))}
        <li>
          <em>…so the answer in lowest form is?</em>
        </li>
      </ol>
      <ItemViewNumericOnly instance={numericTwin} onComplete={(r) => { onFadedAttempt(inst, r); advanceFade(); }} />
    </div>
  );
}

/** Slim wrapper so the faded step reuses ItemView's numeric input + feedback. */
function ItemViewNumericOnly({
  instance,
  onComplete,
}: {
  instance: ItemInstance;
  onComplete: (r: ItemResult) => void;
}) {
  const stripped: ItemInstance = { ...instance, stem: '', solution_steps: instance.solution_steps };
  return <ItemView instance={stripped} onComplete={onComplete} />;
}

function GuidedPractice({
  instances,
  guidedIdx,
  onAttempt,
}: {
  instances: ItemInstance[];
  guidedIdx: number;
  onAttempt: (instance: ItemInstance, r: ItemResult) => void;
}) {
  const inst = instances[guidedIdx];
  if (!inst) return null;
  return (
    <ItemView
      key={inst.instance_id}
      instance={inst}
      hintsPreOpened
      prompt={`Practice ${guidedIdx + 1} of ${instances.length} — hints are open, use them freely`}
      onComplete={(r) => onAttempt(inst, r)}
    />
  );
}
