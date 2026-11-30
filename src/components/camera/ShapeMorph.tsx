import React, { useId, useMemo } from 'react';
import { interpolateColors, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { toneColor, type CameraTone } from './cameraKit';

export const manifest: ComponentManifest = {
  name: 'shape-morph',
  group: 'camera',
  oneLine: 'One shape smoothly morphs into the next (circle → square → star → heart …) with a colour crossfade',
  useWhen: 'abstract "this becomes that" moments, stages of a transformation, or a playful bridge between ideas; each step can carry a short label',
  notIf: 'changing between real icons → icon-morph; changing whole scenes → scene-transition',
  slots: ['steps[{shape, at, color?, label?}]'],
  options: {
    shape: ['circle', 'square', 'triangle', 'star', 'blob', 'heart', 'hexagon', 'diamond', 'drop', 'bolt', 'cloud', 'plus', 'arrow'],
    color: ['primary', 'secondary', 'positive', 'negative', 'text'],
    fill: ['solid', 'outline', 'duotone'],
    spin: ['true', 'false'],
  },
  stagings: ['hero-fullbleed', 'big-type', 'build-up'],
  cost: 1,
  recall: true,
};

export type MorphShape =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'star'
  | 'blob'
  | 'heart'
  | 'hexagon'
  | 'diamond'
  | 'drop'
  | 'bolt'
  | 'cloud'
  | 'plus'
  | 'arrow';

export interface MorphStep {
  shape: MorphShape;
  /** Absolute frame the morph INTO this shape starts. The first step's `at` is ignored (it is the start shape). */
  at: number;
  color?: CameraTone;
  label?: string;
}

export interface ShapeMorphProps extends LifecycleProps {
  steps: MorphStep[];
  /** Shape box size in px. */
  size?: number;
  fill?: 'solid' | 'outline' | 'duotone';
  /** Frames per morph (fixed). */
  morphFrames?: number;
  /** Quarter turn during each morph for extra energy. */
  spin?: boolean;
}

type Pt = [number, number];
const N = 120;

// ─── Shape outlines in a −1…1 box (clockwise on screen, y down) ─────────────

const polar = (r: (a: number) => number, samples = 360): Pt[] =>
  Array.from({ length: samples }, (_, i) => {
    const a = -Math.PI / 2 + (i / samples) * Math.PI * 2;
    const rr = r(a);
    return [Math.cos(a) * rr, Math.sin(a) * rr];
  });

const regular = (sides: number, r = 1, rot = -Math.PI / 2): Pt[] =>
  Array.from({ length: sides }, (_, i) => {
    const a = rot + (i / sides) * Math.PI * 2;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });

const shapePoints = (shape: MorphShape): Pt[] => {
  switch (shape) {
    case 'circle':
      return polar(() => 0.92);
    case 'square':
      return [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]];
    case 'triangle':
      return regular(3, 1.02).map(([x, y]) => [x, y + 0.18]);
    case 'star':
      return Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i / 10) * Math.PI * 2;
        const r = i % 2 === 0 ? 1 : 0.44;
        return [Math.cos(a) * r, Math.sin(a) * r + 0.06] as Pt;
      });
    case 'blob':
      return polar((a) => 0.8 + 0.1 * Math.sin(3 * a + 0.7) + 0.07 * Math.sin(5 * a + 2.1) + 0.04 * Math.cos(2 * a));
    case 'heart':
      return Array.from({ length: 360 }, (_, i) => {
        const t = (i / 360) * Math.PI * 2;
        const x = 16 * Math.pow(Math.sin(t), 3);
        const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        return [x / 17, -y / 17 - 0.08] as Pt;
      });
    case 'hexagon':
      return regular(6, 0.95, 0);
    case 'diamond':
      return [[0, -1], [0.72, 0], [0, 1], [-0.72, 0]];
    case 'drop':
      return Array.from({ length: 360 }, (_, i) => {
        const t = -Math.PI / 2 + (i / 360) * Math.PI * 2;
        // Teardrop: point at top, round belly at the bottom.
        const x = Math.cos(t) * Math.pow(Math.sin((t + Math.PI / 2) / 2), 1.6) * 0.78;
        const y = Math.sin(t);
        return [x, y * 0.95 + 0.04] as Pt;
      });
    case 'bolt':
      return [[0.15, -1], [0.55, -1], [0.2, -0.15], [0.6, -0.15], [-0.25, 1], [0, 0.15], [-0.45, 0.15]];
    case 'cloud':
      return polar((a) => {
        const lobes = 0.62 + 0.14 * Math.pow(Math.abs(Math.cos(2.5 * (a + Math.PI / 2))), 0.6);
        const flat = Math.sin(a) > 0.35 ? 0.62 / Math.max(0.62, Math.sin(a) * 1.25) : 1; // flatter bottom
        return lobes * flat * 1.25;
      }).map(([x, y]) => [x * 1.15, y * 0.85] as Pt);
    case 'plus': {
      const a = 0.3;
      const b = 0.88;
      return [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]];
    }
    case 'arrow':
      return [[-0.9, -0.28], [0.15, -0.28], [0.15, -0.7], [0.92, 0], [0.15, 0.7], [0.15, 0.28], [-0.9, 0.28]];
  }
};

/** Signed area (positive = clockwise on a y-down screen). */
const area = (p: Pt[]): number => {
  let s = 0;
  for (let i = 0; i < p.length; i++) {
    const [x1, y1] = p[i];
    const [x2, y2] = p[(i + 1) % p.length];
    s += x1 * y2 - x2 * y1;
  }
  return s / 2;
};

/** Resample a closed outline to `n` points evenly spaced by arc length, starting nearest the top. */
const resample = (raw: Pt[], n = N): Pt[] => {
  const pts = area(raw) < 0 ? [...raw].reverse() : raw;
  const segs: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[(i + 1) % pts.length];
    const l = Math.hypot(x2 - x1, y2 - y1);
    segs.push(l);
    total += l;
  }
  const out: Pt[] = [];
  let seg = 0;
  let acc = 0;
  for (let k = 0; k < n; k++) {
    const target = (k / n) * total;
    while (seg < segs.length - 1 && acc + segs[seg] < target) {
      acc += segs[seg];
      seg++;
    }
    const t = segs[seg] === 0 ? 0 : (target - acc) / segs[seg];
    const [x1, y1] = pts[seg];
    const [x2, y2] = pts[(seg + 1) % pts.length];
    out.push([x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]);
  }
  // Start at the point closest to straight up from the centre.
  let best = 0;
  let bestScore = Infinity;
  out.forEach(([x, y], i) => {
    const score = Math.atan2(x, -y) ** 2;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  });
  return [...out.slice(best), ...out.slice(0, best)];
};

/** Rotate b's point order so it best matches a (least total travel). */
const align = (a: Pt[], b: Pt[]): Pt[] => {
  let bestOff = 0;
  let bestCost = Infinity;
  for (let off = -12; off <= 12; off++) {
    let cost = 0;
    for (let i = 0; i < a.length; i += 2) {
      const [bx, by] = b[(i + off + b.length) % b.length];
      cost += (a[i][0] - bx) ** 2 + (a[i][1] - by) ** 2;
    }
    if (cost < bestCost) {
      bestCost = cost;
      bestOff = off;
    }
  }
  return b.map((_, i) => b[(i + bestOff + b.length) % b.length]);
};

const toD = (pts: Pt[], r: number): string =>
  `M${pts.map(([x, y]) => `${(x * r).toFixed(2)},${(y * r).toFixed(2)}`).join(' L')} Z`;

const easeInOutBack = (t: number): number => {
  // Gentle overshoot on arrival so the new shape "lands".
  const c = 1.2;
  return t < 0.5 ? (Math.pow(2 * t, 2) * ((c + 1) * 2 * t - c)) / 2 : (Math.pow(2 * t - 2, 2) * ((c + 1) * (t * 2 - 2) + c) + 2) / 2;
};

export const ShapeMorph: React.FC<ShapeMorphProps> = ({
  steps,
  size = 360,
  fill = 'duotone',
  morphFrames = 26,
  spin = false,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const list = steps.length > 0 ? steps : [{ shape: 'circle' as MorphShape, at: 0 }];

  // Pre-resample and pre-align every shape against the previous one.
  const outlines = useMemo(() => {
    const res: Pt[][] = [];
    list.forEach((s, i) => {
      const p = resample(shapePoints(s.shape));
      res.push(i === 0 ? p : align(res[i - 1], p));
    });
    return res;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list.map((s) => s.shape).join('|')]);

  // Which morph are we in?
  let idx = 0;
  let t = 0;
  for (let i = 1; i < list.length; i++) {
    if (frame >= list[i].at) {
      idx = i - 1;
      t = linearAt(frame, list[i].at, morphFrames);
      if (t >= 1) {
        idx = i;
        t = 0;
      }
    }
  }
  const from = outlines[idx];
  const to = outlines[Math.min(idx + 1, outlines.length - 1)];
  const e = t <= 0 ? 0 : easeInOutBack(t);
  const pts: Pt[] = from.map(([x, y], i) => [x + (to[i][0] - x) * e, y + (to[i][1] - y) * e]);

  const cFrom = toneColor(list[idx].color ?? 'primary');
  const cTo = toneColor(list[Math.min(idx + 1, list.length - 1)].color ?? 'primary');
  const ct = t * t * (3 - 2 * t);
  const color = t <= 0 ? cFrom : interpolateColors(ct, [0, 1], [cFrom, cTo]);
  const glowId = `shape-morph-glow-${useId().replace(/:/g, '')}`;

  const enter = progressAt(frame, fps, startFrame, 'bouncy');
  const exit = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);
  // Squash-and-stretch through the middle of a morph.
  const mid = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
  const scale = (0.4 + 0.6 * enter) * (1 - 0.06 * mid) * (1 - 0.1 * exit);
  const rot = spin ? (idx + e) * 90 : 0;

  const r = size / 2 - theme.strokeWidth * 2;
  const d = toD(pts, r);
  const sw = theme.strokeWidth * 1.5;

  // Labels crossfade with the morph.
  const labelFrom = list[idx].label;
  const labelTo = list[Math.min(idx + 1, list.length - 1)].label;
  // Sequential (never overlapping): old label leaves, then the new one arrives.
  const labelOut = t <= 0 ? 0 : Math.min(1, Math.max(0, (t - 0.1) / 0.3));
  const labelIn = t <= 0 ? 0 : Math.min(1, Math.max(0, (t - 0.45) / 0.35));

  return (
    <div style={{ position: 'relative', width: size, height: size + theme.space(12), opacity: Math.min(1, enter * 2) * (1 - exit) }}>
      <svg
        width={size}
        height={size}
        viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`}
        style={{ overflow: 'visible', transform: `scale(${scale}) rotate(${rot}deg)` }}
      >
        <defs>
          <radialGradient id={glowId}>
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </radialGradient>
        </defs>
        <circle r={size * 0.62} fill={`url(#${glowId})`} opacity={0.6 + 0.4 * mid} />
        {fill === 'duotone' && <path d={d} fill={color} opacity={0.22} />}
        <path
          d={d}
          fill={fill === 'solid' ? color : 'none'}
          stroke={color}
          strokeWidth={sw}
          strokeLinejoin={theme.lineJoin}
        />
      </svg>
      {(labelFrom || labelTo) && (
        <div style={{ position: 'absolute', left: -size, right: -size, top: size + theme.space(3), height: theme.space(8) }}>
          {[{ text: labelFrom, o: 1 - labelOut, y: -labelOut * 16 }, { text: labelTo, o: labelIn, y: (1 - labelIn) * 16 }].map((l, i) =>
            l.text && l.o > 0 && (i === 0 || labelTo !== labelFrom) ? (
              <div
                key={i}
                style={{
                  position: 'absolute',
                  inset: 0,
                  textAlign: 'center',
                  fontFamily: theme.fonts.heading,
                  fontSize: theme.fontSizes.h3,
                  fontWeight: theme.fontWeights.semibold,
                  color: theme.colors.text,
                  opacity: i === 0 && labelTo === labelFrom ? 1 : l.o,
                  transform: `translateY(${i === 0 && labelTo === labelFrom ? 0 : l.y}px)`,
                }}
              >
                {l.text}
              </div>
            ) : null,
          )}
        </div>
      )}
    </div>
  );
};

export default ShapeMorph;
