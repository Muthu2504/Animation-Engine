/**
 * Timed "beats" shared by the figure components: a beat swaps the highlighted
 * regions / labels / pose at a given absolute frame, cross-fading over a fixed
 * duration (time-stretch safe: the fade length never depends on scene length).
 */
import { durations, easeAt } from '../../motion/motion';

/** Frames a beat change takes to cross-fade. */
export const BEAT_FADE = durations.enter;

/**
 * Weights for [base, beat0, beat1, …] at `frame`. They always sum to 1, so a
 * region present in two consecutive beats stays fully lit through the change.
 * `beatStarts` must be ascending.
 */
export const beatWeights = (frame: number, beatStarts: number[], fade: number = BEAT_FADE): number[] => {
  const e = beatStarts.map((at) => easeAt(frame, at, fade));
  const weights: number[] = [1 - (e[0] ?? 0)];
  for (let i = 0; i < beatStarts.length; i++) {
    weights.push(e[i] - (e[i + 1] ?? 0));
  }
  return weights;
};

/** Intensity 0..1 of `id` given per-state membership lists and their weights. */
export const membership = (id: string, states: readonly (readonly string[])[], weights: number[]): number =>
  Math.min(
    1,
    states.reduce((acc, list, i) => acc + (list.includes(id) ? (weights[i] ?? 0) : 0), 0),
  );

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Deterministic idle oscillation helper: sin wave with period in frames. */
export const wave = (frame: number, periodFrames: number, phase = 0): number =>
  Math.sin((frame / periodFrames) * Math.PI * 2 + phase);
