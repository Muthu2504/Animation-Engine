import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import {
  angleAt,
  clamp01,
  cubicPoints,
  hash01,
  measure,
  quadPoints,
  sketchify,
  slicePath,
  toPathD,
  toneColor,
  type Pt,
  type Tone,
} from './geometry';

export const manifest: ComponentManifest = {
  name: 'hand-drawn-pointer',
  group: 'relation',
  oneLine: 'Sketchy marker arrow with a scribbled note',
  useWhen: 'a casual "look here!" annotation on a chart, screenshot or picture; friendly, informal tone',
  notIf: 'naming parts of a diagram precisely → callout-label; a formal A → B link → connector',
  slots: ['from{x,y}', 'to{x,y}', 'note?'],
  options: {
    kind: ['curly', 'loop', 'squiggle'],
    side: ['left', 'right'],
    tone: ['primary', 'secondary', 'positive', 'negative', 'neutral', 'muted'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 1,
  recall: false,
};

export type PointerKind = 'curly' | 'loop' | 'squiggle';

export interface HandDrawnPointerProps extends LifecycleProps {
  /** Tail of the arrow — the note sits here. */
  from: Pt;
  /** Tip of the arrow — the thing being pointed at. */
  to: Pt;
  kind?: PointerKind;
  /** Which side of the straight line the arrow swings out to. */
  side?: 'left' | 'right';
  /** Short handwritten-feel note at the tail (2–4 words). */
  note?: string;
  /** Tilt of the note in degrees. */
  noteRotation?: number;
  tone?: Tone;
  /** Seed for the wobble (deterministic — same seed, same scribble). */
  seed?: number;
  /** Frames the stroke takes to draw (fixed). */
  drawFrames?: number;
  width?: number;
  height?: number;
}

const SW = (): number => theme.strokeWidth;
const smooth = (t: number): number => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

const pointerPoints = (from: Pt, to: Pt, kind: PointerKind, s: number): Pt[] => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const u = { x: dx / len, y: dy / len };
  const nrm = { x: -u.y * s, y: u.x * s };
  const at = (along: number, side: number): Pt => ({
    x: from.x + u.x * along + nrm.x * side,
    y: from.y + u.y * along + nrm.y * side,
  });

  if (kind === 'curly') {
    // A big lazy swoop that hooks round into the target.
    return cubicPoints(from, at(len * 0.1, len * 0.5), at(len * 0.62, len * 0.42), to, 90);
  }
  if (kind === 'loop') {
    // Gentle curve with a full loop-the-loop in the middle.
    const base = quadPoints(from, at(len * 0.5, len * 0.22), to, 140);
    const R = Math.min(theme.space(7), Math.max(theme.space(3.5), len * 0.11));
    return base.map((p, i) => {
      const phi = Math.PI * 2 * smooth((i / 140 - 0.28) / 0.42);
      return {
        x: p.x + R * (Math.sin(phi) * u.x + (1 - Math.cos(phi)) * nrm.x),
        y: p.y + R * (Math.sin(phi) * u.y + (1 - Math.cos(phi)) * nrm.y),
      };
    });
  }
  // squiggle: a few lazy waves that settle into a straight run to the tip.
  const waves = Math.max(2, Math.round(len / theme.space(15)));
  const amp = Math.min(theme.space(3), len * 0.07);
  const out: Pt[] = [];
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const env = smooth(t / 0.06) * (1 - smooth((t - 0.62) / 0.2));
    const bow = Math.sin(Math.PI * t) * len * 0.06;
    out.push(at(len * t, bow + amp * Math.sin(Math.PI * 2 * waves * (t / 0.82)) * env));
  }
  return out;
};

/**
 * Marker-pen arrow: the stroke scribbles on from the note towards the target,
 * two quick flicks make the head, and the note writes in at the tail.
 */
export const HandDrawnPointer: React.FC<HandDrawnPointerProps> = ({
  from,
  to,
  kind = 'curly',
  side = 'left',
  note,
  noteRotation = -4,
  tone = 'secondary',
  seed = 4,
  drawFrames = 22,
  width,
  height,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: vw, height: vh } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (frame < startFrame) return null;

  const color = toneColor(tone);
  const base = pointerPoints(from, to, kind, side === 'left' ? -1 : 1);
  const main = measure(sketchify(base, seed, 2.6, 64));
  const echo = measure(sketchify(base, seed + 101, 2.2, 52));

  // The note writes first, then the arrow leaves it.
  const noteFrames = note ? 12 : 0;
  const lineAt = startFrame + (note ? 6 : 0);
  const draw = easeAt(frame, lineAt, drawFrames);
  const lineEnd = lineAt + drawFrames;

  // Head: two flicks back from the tip, slightly uneven like a real pen stroke.
  const tipAngle = angleAt(main, main.length, 14);
  const flick = (k: 0 | 1): { d: string; p: number } => {
    const spread = ((k === 0 ? 1 : -1) * (28 + (hash01(k, seed) - 0.5) * 12) * Math.PI) / 180;
    const length = SW() * (7 + hash01(k + 5, seed) * 2);
    const a = tipAngle + Math.PI + spread;
    const p = easeAt(frame, lineEnd - 2 + k * 4, 5);
    // Each flick is drawn towards the tip... the first, then away from it.
    const far = { x: to.x + Math.cos(a) * length, y: to.y + Math.sin(a) * length };
    const bulge = { x: (far.x + to.x) / 2 + Math.cos(a + Math.PI / 2) * SW() * 0.6, y: (far.y + to.y) / 2 + Math.sin(a + Math.PI / 2) * SW() * 0.6 };
    const pts = k === 0 ? quadPoints(far, bulge, to, 10) : quadPoints(to, bulge, far, 10);
    const m = measure(pts);
    return { d: toPathD(slicePath(m, 0, m.length * p)), p };
  };
  const flicks = [flick(0), flick(1)];

  // Note: pushed away from the tail, opposite to where the stroke heads off.
  const a0 = angleAt(main, 0, 24);
  const away = { x: -Math.cos(a0), y: -Math.sin(a0) };
  const noteGap = theme.space(2.5);
  const write = linearAt(frame, startFrame, noteFrames);

  const W = width ?? vw;
  const H = height ?? vh;
  const stroke = { fill: 'none', stroke: color, strokeWidth: SW(), strokeLinecap: theme.lineCap, strokeLinejoin: theme.lineJoin } as const;

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, pointerEvents: 'none', opacity: 1 - exit }}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', overflow: 'visible' }}>
        {draw > 0 && (
          <>
            <path d={toPathD(slicePath(echo, 0, echo.length * draw))} {...stroke} opacity={0.35} />
            <path d={toPathD(slicePath(main, 0, main.length * draw))} {...stroke} />
          </>
        )}
        {flicks.map((f, i) => (f.p > 0 ? <path key={i} d={f.d} {...stroke} /> : null))}
      </svg>
      {note && (
        <div
          style={{
            position: 'absolute',
            left: from.x + away.x * noteGap,
            top: from.y + away.y * noteGap,
            transform: `translate(calc(-50% + ${(away.x * 50).toFixed(2)}%), calc(-50% + ${(away.y * 50).toFixed(2)}%)) rotate(${noteRotation}deg)`,
            // Wipe left → right, like handwriting.
            // Negative right inset when fully written so italic overhang ("!") is never clipped.
            clipPath: `inset(-20% ${((1 - write) * 115 - 15).toFixed(2)}% -20% -5%)`,
            color,
            fontFamily: theme.fonts.body,
            fontStyle: 'italic',
            fontSize: theme.fontSizes.body,
            fontWeight: theme.fontWeights.semibold,
            lineHeight: theme.lineHeights.tight,
            letterSpacing: theme.letterSpacing.tight,
            whiteSpace: 'nowrap',
          }}
        >
          {note}
        </div>
      )}
    </div>
  );
};

export default HandDrawnPointer;
