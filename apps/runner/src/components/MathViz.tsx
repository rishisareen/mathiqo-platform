// The §2.9 component library, v1 slice: fraction bars, fraction circles,
// number line, callout. Scenes are DATA (render props) — these components are
// the fixed, hand-built vocabulary they render through.

import type { Scene } from '@mathiqo/core';
import { parseFrac } from '@mathiqo/core';

const COLORS: Record<string, string> = {
  accent: '#1a7f5a',
  blue: '#2563eb',
  orange: '#ea580c',
  gray: '#9ca3af',
};
const color = (name?: string) => COLORS[name ?? 'accent'] ?? COLORS.accent;

export interface FractionPart {
  count: number;
  color?: string;
  label?: string;
}

export function FractionBar({
  denominator,
  parts,
  caption,
}: {
  denominator: number;
  parts: FractionPart[];
  caption?: string;
}) {
  const W = 340;
  const H = 46;
  const cw = W / denominator;
  const cells: { fill: string }[] = [];
  for (const p of parts) for (let i = 0; i < p.count; i++) cells.push({ fill: color(p.color) });
  while (cells.length < denominator) cells.push({ fill: 'transparent' });
  return (
    <figure className="viz">
      <svg width={W + 2} height={H + 2} role="img" aria-label={caption ?? `bar of ${denominator} parts`}>
        {cells.slice(0, denominator).map((c, i) => (
          <rect
            key={i}
            x={1 + i * cw}
            y={1}
            width={cw}
            height={H}
            fill={c.fill}
            fillOpacity={c.fill === 'transparent' ? 0 : 0.85}
            stroke="#374151"
            strokeWidth={1}
          />
        ))}
      </svg>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function FractionCircle({
  denominator,
  parts,
  caption,
}: {
  denominator: number;
  parts: FractionPart[];
  caption?: string;
}) {
  const R = 62;
  const C = R + 4;
  const fills: string[] = [];
  for (const p of parts) for (let i = 0; i < p.count; i++) fills.push(color(p.color));
  const sector = (i: number) => {
    const a0 = (-90 + (i * 360) / denominator) * (Math.PI / 180);
    const a1 = (-90 + ((i + 1) * 360) / denominator) * (Math.PI / 180);
    const large = 360 / denominator > 180 ? 1 : 0;
    return `M ${C} ${C} L ${C + R * Math.cos(a0)} ${C + R * Math.sin(a0)} A ${R} ${R} 0 ${large} 1 ${
      C + R * Math.cos(a1)
    } ${C + R * Math.sin(a1)} Z`;
  };
  return (
    <figure className="viz">
      <svg width={C * 2} height={C * 2} role="img" aria-label={caption ?? `circle of ${denominator} parts`}>
        {Array.from({ length: denominator }, (_, i) => (
          <path
            key={i}
            d={sector(i)}
            fill={i < fills.length ? fills[i] : '#fff'}
            fillOpacity={i < fills.length ? 0.85 : 1}
            stroke="#374151"
            strokeWidth={1.2}
          />
        ))}
      </svg>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export function NumberLine({
  denominator,
  points,
}: {
  denominator: number;
  points: { value: string; label?: string; color?: string }[];
}) {
  const W = 340;
  const H = 64;
  const pad = 12;
  const y = 34;
  const x = (v: number) => pad + v * (W - 2 * pad);
  return (
    <figure className="viz">
      <svg width={W} height={H} role="img" aria-label="number line from 0 to 1">
        <line x1={pad} y1={y} x2={W - pad} y2={y} stroke="#374151" strokeWidth={2} />
        {Array.from({ length: denominator + 1 }, (_, i) => (
          <line
            key={i}
            x1={x(i / denominator)}
            y1={y - (i === 0 || i === denominator ? 10 : 6)}
            x2={x(i / denominator)}
            y2={y + (i === 0 || i === denominator ? 10 : 6)}
            stroke="#374151"
            strokeWidth={i === 0 || i === denominator ? 2 : 1}
          />
        ))}
        <text x={x(0)} y={y + 26} textAnchor="middle" className="nl-label">0</text>
        <text x={x(1)} y={y + 26} textAnchor="middle" className="nl-label">1</text>
        {points.map((p, i) => {
          const f = parseFrac(p.value);
          if (!f) return null;
          const v = f.valueOf();
          return (
            <g key={i}>
              <circle cx={x(v)} cy={y} r={6} fill={color(p.color)} />
              <text x={x(v)} y={y - 14} textAnchor="middle" className="nl-point" fill={color(p.color)}>
                {p.label ?? p.value}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

export function SceneView({ scene, language = 'en-IN' }: { scene: Scene; language?: string }) {
  const narration = scene.narration_i18n[language] ?? Object.values(scene.narration_i18n)[0] ?? '';
  const p = scene.props as Record<string, any>;
  let viz: React.ReactNode = null;
  if (scene.component === 'fraction_bars') {
    viz = (p.bars as any[]).map((b, i) => (
      <FractionBar key={i} denominator={b.denominator} parts={b.parts} caption={b.caption} />
    ));
  } else if (scene.component === 'fraction_circles') {
    viz = (p.circles as any[]).map((c, i) => (
      <FractionCircle key={i} denominator={c.denominator} parts={c.parts} caption={c.caption} />
    ));
  } else if (scene.component === 'number_line') {
    viz = <NumberLine denominator={p.denominator} points={p.points} />;
  } else if (scene.component === 'callout') {
    viz = null; // callout renders narration only, styled by tone
  }
  return (
    <div className={`scene ${scene.component === 'callout' ? `callout callout-${p.tone ?? 'info'}` : ''}`}>
      {viz && <div className="scene-viz">{viz}</div>}
      <p className="narration">{narration}</p>
    </div>
  );
}
