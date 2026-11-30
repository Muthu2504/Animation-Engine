/**
 * Small helpers shared by the camera & motion components (group 'camera').
 * Not a component — no manifest.
 */
import { easeAt, linearAt, progressAt } from '../../motion/motion';
import { theme } from '../../theme/theme';

export const W = theme.video.width;
export const H = theme.video.height;

export type CameraEasing = 'smooth' | 'snappy' | 'linear';

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

/** 0→1 travel progress of a move that starts at `start` and lasts `travel` frames. */
export const travelProgress = (
  frame: number,
  fps: number,
  start: number,
  travel: number,
  easing: CameraEasing,
): number => {
  const dur = Math.max(1, travel);
  switch (easing) {
    case 'linear':
      return linearAt(frame, start, dur);
    case 'snappy':
      // Quick start with a tiny settle — a confident operator move.
      return frame <= start ? 0 : progressAt(frame, fps, start, 'snappy', dur);
    case 'smooth':
      return easeAt(frame, start, dur);
  }
};

/**
 * Chained, eased travel through keyframed numeric poses. The first key is the
 * resting pose; every later key starts a fixed-length move at its `at` frame.
 * Moves chain smoothly even when they overlap.
 */
export const poseAt = <T extends Record<string, number>>(
  frame: number,
  fps: number,
  keys: { at: number; pose: T; travel: number; easing?: CameraEasing }[],
  easing: CameraEasing,
): T => {
  if (keys.length === 0) throw new Error('poseAt: no keyframes');
  const sorted = [...keys].sort((a, b) => a.at - b.at);
  let current: T = { ...sorted[0].pose };
  for (let i = 1; i < sorted.length; i++) {
    const t = travelProgress(frame, fps, sorted[i].at, sorted[i].travel, sorted[i].easing ?? easing);
    if (t <= 0) break;
    const next = sorted[i].pose;
    const out = { ...current };
    for (const k of Object.keys(next) as (keyof T)[]) {
      out[k] = lerp(current[k], next[k], t) as T[keyof T];
    }
    current = out;
  }
  return current;
};

/** Smooth deterministic 1-D noise in about −1…1 (sum of incommensurate sines). */
export const wobble = (t: number, seed = 0): number =>
  0.6 * Math.sin(t * 1.0 + seed * 1.7) + 0.3 * Math.sin(t * 2.31 + seed * 3.1) + 0.1 * Math.sin(t * 4.67 + seed * 5.3);

/** "#RRGGBB" + alpha → rgba(). Only for theme hex tokens. */
export const withAlpha = (hex: string, alpha: number): string => {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
};

/** Deterministic PRNG (mulberry32). Never use Math.random in renders. */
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

export type CameraTone = 'primary' | 'secondary' | 'positive' | 'negative' | 'text';
export const toneColor = (tone: CameraTone): string => theme.colors[tone];
