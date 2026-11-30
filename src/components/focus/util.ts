/**
 * Small helpers shared by the focus & FX components (group E/F).
 * Local to this folder — not part of the shared library API.
 */
import { easeAt } from '../../motion/motion';
import { theme } from '../../theme/theme';

/** Theme colour names a focus/FX component may be tinted with. */
export type AccentColor = 'primary' | 'secondary' | 'positive' | 'negative' | 'text';

export const accentColor = (c: AccentColor = 'primary'): string => theme.colors[c];

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

/** Ease-out cubic on a 0→1 value. */
export const easeOut = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

/**
 * Chained, eased travel through keyframed numeric records.
 * The first keyframe is the resting value; each later keyframe starts an eased
 * move of `travel` frames at its `at` frame. Moves chain smoothly even if they overlap.
 */
export const travelThrough = <T extends Record<string, number>>(
  frame: number,
  keys: { value: T; at: number }[],
  travel: number,
): T => {
  if (keys.length === 0) throw new Error('travelThrough: no keyframes');
  const sorted = [...keys].sort((a, b) => a.at - b.at);
  let current: T = { ...sorted[0].value };
  for (let i = 1; i < sorted.length; i++) {
    const t = easeAt(frame, sorted[i].at, travel);
    if (t <= 0) break;
    const next = sorted[i].value;
    const out = { ...current };
    for (const k of Object.keys(next) as (keyof T)[]) {
      out[k] = lerp(current[k], next[k], t) as T[keyof T];
    }
    current = out;
  }
  return current;
};

/** Deterministic seeded PRNG (mulberry32). Never use Math.random in renders. */
export const seededRandom = (seed: number): (() => number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Four-point star path centred on (0,0) with outer radius r. */
export const starPath = (r: number, inner = 0.28): string => {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * inner;
    pts.push(`${(Math.cos(a) * rr).toFixed(2)},${(Math.sin(a) * rr).toFixed(2)}`);
  }
  return `M${pts.join(' L')} Z`;
};

/**
 * Hand-drawn loop around a box in a 0–100 × 0–100 space (deterministic wobble).
 * `turns` > 1 overshoots the start like a real pen stroke.
 */
export const scribbleEllipsePath = (seed: number, progress = 1, turns = 1.18, steps = 72): string => {
  const rand = seededRandom(seed);
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;
  const pts: string[] = [];
  const total = Math.round(steps * turns);
  const upTo = Math.max(1, Math.round(total * Math.min(1, Math.max(0, progress))));
  for (let i = 0; i <= upTo; i++) {
    const a = (i / steps) * Math.PI * 2 + Math.PI * 0.85;
    const prog = i / total;
    // Radius drifts outwards over the stroke so the overshoot does not retrace.
    const wobble = 1 + 0.035 * Math.sin(a * 3 + p1) + 0.025 * Math.sin(a * 5 + p2) + prog * 0.06;
    const x = 50 + Math.cos(a) * 50 * wobble;
    const y = 50 + Math.sin(a) * 50 * wobble - prog * 6;
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return `M${pts.join(' L')}`;
};
