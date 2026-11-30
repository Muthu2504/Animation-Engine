/**
 * Shared motion vocabulary. Every component animates through these helpers so
 * timing feels consistent across the library.
 *
 * TIME-STRETCH RULE: entrances and exits have FIXED durations (in frames).
 * Narration decides how long a scene lasts, and only the hold between
 * `startFrame + enter` and `exitFrame` stretches. Never scale entrance speed
 * by scene length.
 */
import type { CSSProperties } from 'react';
import { interpolate, spring, type SpringConfig } from 'remotion';

// ─── Springs ────────────────────────────────────────────────────────────────

export const springs = {
  /** Critically damped, no overshoot. Default for most entrances. */
  smooth: { damping: 200, stiffness: 100, mass: 1, overshootClamping: true },
  /** Quick and crisp, tiny settle. Good for UI-like elements. */
  snappy: { damping: 22, stiffness: 220, mass: 0.8, overshootClamping: false },
  /** Playful overshoot. Pops, badges, accents. */
  bouncy: { damping: 11, stiffness: 160, mass: 0.9, overshootClamping: false },
} satisfies Record<string, Partial<SpringConfig>>;

export type SpringName = keyof typeof springs;

/** Fixed durations (frames @30fps) — the "protected regions" of time-stretch. */
export const durations = {
  enter: 18,
  exit: 12,
  stagger: 5,
  emphasis: 20,
} as const;

/** 0→1 spring progress that starts at `startFrame`. Safe for frames before start. */
export const progressAt = (
  frame: number,
  fps: number,
  startFrame: number,
  springName: SpringName = 'smooth',
  durationInFrames?: number,
): number =>
  spring({
    frame: Math.max(0, frame - startFrame),
    fps,
    config: springs[springName],
    durationInFrames,
  });

/** Linear 0→1 over a window, clamped. Use for draws, sweeps, wipes. */
export const linearAt = (frame: number, startFrame: number, duration: number): number =>
  interpolate(frame, [startFrame, startFrame + Math.max(1, duration)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

/** Smooth ease-in-out 0→1 over a window. */
export const easeAt = (frame: number, startFrame: number, duration: number): number => {
  const t = linearAt(frame, startFrame, duration);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

// ─── Lifecycle (enter → hold → exit) ────────────────────────────────────────

export interface LifecycleProps {
  /** Frame the element starts entering. Default 0. */
  startFrame?: number;
  /** Frame the element starts exiting. Omit to stay on screen. */
  exitFrame?: number;
}

export interface Lifecycle {
  /** 0→1 entrance progress (spring). */
  enter: number;
  /** 0→1 exit progress (linear-eased). 0 while holding. */
  exit: number;
  /** Combined visibility multiplier: enter × (1 − exit). */
  presence: number;
}

export const lifecycle = (
  frame: number,
  fps: number,
  { startFrame = 0, exitFrame }: LifecycleProps,
  springName: SpringName = 'smooth',
): Lifecycle => {
  const enter = progressAt(frame, fps, startFrame, springName);
  const exit = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);
  return { enter, exit, presence: enter * (1 - exit) };
};

// ─── Entrances ──────────────────────────────────────────────────────────────

export type Entrance =
  | 'fade'
  | 'rise'
  | 'pop'
  | 'slam'
  | 'slide-left'
  | 'slide-right'
  | 'from-left'
  | 'from-right'
  | 'from-top'
  | 'from-bottom'
  | 'none';

/** Travel distance (px) of the from-* entrances. Longer than rise/slide so the direction reads clearly. */
export const DIRECTION_DISTANCE = 160;

/**
 * Style for an element entering with progress `p` (0→1) and exiting with `x` (0→1).
 * Exits are always a quick fade + slight drop so they never steal attention.
 */
export const entranceStyle = (entrance: Entrance, p: number, x = 0): CSSProperties => {
  const out = 1 - x;
  const exitShift = x * 12;
  switch (entrance) {
    case 'none':
      return { opacity: out };
    case 'fade':
      return { opacity: p * out };
    case 'rise':
      return { opacity: p * out, transform: `translateY(${(1 - p) * 40 + exitShift}px)` };
    case 'pop':
      return { opacity: Math.min(1, p * 2) * out, transform: `scale(${0.6 + 0.4 * p - x * 0.05})` };
    case 'slam':
      return { opacity: Math.min(1, p * 3) * out, transform: `scale(${1.6 - 0.6 * p})` };
    case 'slide-left':
      return { opacity: p * out, transform: `translateX(${(1 - p) * 80}px)` };
    case 'slide-right':
      return { opacity: p * out, transform: `translateX(${-(1 - p) * 80}px)` };
    case 'from-left':
      return { opacity: p * out, transform: `translateX(${-(1 - p) * DIRECTION_DISTANCE}px) translateY(${exitShift}px)` };
    case 'from-right':
      return { opacity: p * out, transform: `translateX(${(1 - p) * DIRECTION_DISTANCE}px) translateY(${exitShift}px)` };
    case 'from-top':
      return { opacity: p * out, transform: `translateY(${-(1 - p) * DIRECTION_DISTANCE + exitShift}px)` };
    case 'from-bottom':
      return { opacity: p * out, transform: `translateY(${(1 - p) * DIRECTION_DISTANCE + exitShift}px)` };
  }
};

/** Which item of a group goes first. */
export type StaggerOrder = 'forward' | 'reverse' | 'centre' | 'together';

/** Arrival rank (0 = first) of item `i` of `n` for a given order. */
export const staggerRank = (i: number, n: number, order: StaggerOrder = 'forward'): number => {
  if (order === 'together') return 0;
  if (order === 'reverse') return n - 1 - i;
  if (order === 'centre') {
    const c = (n - 1) / 2;
    return [...Array(n).keys()].sort((a, b) => Math.abs(a - c) - Math.abs(b - c) || a - b).indexOf(i);
  }
  return i;
};

/** Spring that suits an entrance: slam is snappy, everything else smooth. */
export const springFor = (entrance: Entrance): SpringName => (entrance === 'slam' ? 'snappy' : 'smooth');

/** Start frame of the i-th item in a staggered group. */
export const staggerStart = (startFrame: number, index: number, stagger: number = durations.stagger): number =>
  startFrame + index * stagger;
