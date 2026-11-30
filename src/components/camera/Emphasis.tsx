import React from 'react';
import { useCurrentFrame } from 'remotion';
import { easeAt, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { toneColor, withAlpha, type CameraTone } from './cameraKit';

export const manifest: ComponentManifest = {
  name: 'emphasis',
  group: 'camera',
  oneLine: 'Attention motion on anything: pulse, wiggle, shake, glow, bounce, jelly, tada, heartbeat, float',
  useWhen:
    'the narration says "this one" about an element already on screen; nudge it at a frame, optionally repeating while it holds (float = gentle idle bob)',
  notIf: 'draw a ring/marker around it → pulse-ring / marker-sweep; dim the rest → spotlight; first appearance → the component entrance',
  slots: ['children', 'at[] (frames)?', 'repeatEvery?'],
  options: {
    effect: ['pulse', 'wiggle', 'shake', 'glow', 'bounce', 'jelly', 'tada', 'heartbeat', 'float'],
    color: ['primary', 'secondary', 'positive', 'negative', 'text'],
    intensity: ['0.5', '1', '1.5'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 0,
  recall: false,
};

export type EmphasisEffect = 'pulse' | 'wiggle' | 'shake' | 'glow' | 'bounce' | 'jelly' | 'tada' | 'heartbeat' | 'float';

/** Fixed length of one hit, in frames. */
export const EMPHASIS_FRAMES: Record<EmphasisEffect, number> = {
  pulse: 20,
  wiggle: 24,
  shake: 18,
  glow: 30,
  bounce: 26,
  jelly: 24,
  tada: 30,
  heartbeat: 30,
  float: 60, // one bob cycle; float runs continuously
};

export interface EmphasisProps extends LifecycleProps {
  children?: React.ReactNode;
  effect?: EmphasisEffect;
  /** Absolute frames to play a hit. Omit to hit at startFrame. */
  at?: number[];
  /** Repeat the hit every N frames after the first one (while holding). */
  repeatEvery?: number;
  /** Max hits when repeating. */
  times?: number;
  intensity?: number;
  /** Glow colour. */
  color?: CameraTone;
  /** Wrapper style (e.g. absolute position/size). Default inline-block. */
  style?: React.CSSProperties;
}

const bump = (u: number, centre: number, width: number): number => {
  const d = (u - centre) / width;
  return Math.abs(d) >= 1 ? 0 : Math.cos((d * Math.PI) / 2) ** 2;
};

interface Fx {
  transform: string;
  filter?: string;
  origin?: string;
}

const effectAt = (effect: EmphasisEffect, u: number, k: number, glow: string): Fx => {
  const decay = 1 - u;
  switch (effect) {
    case 'pulse':
      return { transform: `scale(${1 + 0.12 * k * Math.sin(Math.PI * u)})` };
    case 'wiggle':
      return { transform: `rotate(${10 * k * Math.sin(u * Math.PI * 6) * decay}deg)` };
    case 'shake':
      return { transform: `translateX(${16 * k * Math.sin(u * Math.PI * 8) * decay}px)` };
    case 'glow': {
      const g = Math.sin(Math.PI * u);
      return {
        transform: `scale(${1 + 0.03 * k * g})`,
        filter: `drop-shadow(0 0 ${(6 + 22 * g * k).toFixed(1)}px ${withAlpha(glow, 0.9 * g)}) brightness(${1 + 0.15 * g})`,
      };
    }
    case 'bounce': {
      // Two decaying hops with squash on landing.
      const hop = Math.abs(Math.sin(u * Math.PI * 2)) * Math.pow(decay, 1.3);
      const land = bump(u, 0.5, 0.08) + bump(u, 1, 0.08) * 0.6;
      return {
        transform: `translateY(${-56 * k * hop}px) scale(${1 + 0.1 * k * land}, ${1 - 0.1 * k * land})`,
        origin: 'center bottom',
      };
    }
    case 'jelly': {
      const s = 0.22 * k * Math.sin(u * Math.PI * 3) * decay;
      return { transform: `scale(${1 + s}, ${1 - s})` };
    }
    case 'tada': {
      const squeeze = bump(u, 0.1, 0.12);
      const big = u > 0.15 && u < 0.85 ? Math.sin(((u - 0.15) / 0.7) * Math.PI) : 0;
      const rot = u > 0.2 && u < 0.85 ? 4 * Math.sin(((u - 0.2) / 0.65) * Math.PI * 6) : 0;
      return { transform: `scale(${1 - 0.08 * k * squeeze + 0.1 * k * big}) rotate(${rot * k}deg)` };
    }
    case 'heartbeat':
      return { transform: `scale(${1 + 0.16 * k * bump(u, 0.18, 0.16) + 0.12 * k * bump(u, 0.48, 0.16)})` };
    case 'float':
      return { transform: `translateY(${-12 * k * Math.sin(u * Math.PI * 2)}px) rotate(${1.2 * k * Math.sin(u * Math.PI * 2 + 0.6)}deg)` };
  }
};

export const Emphasis: React.FC<EmphasisProps> = ({
  children,
  effect = 'pulse',
  at,
  repeatEvery,
  times,
  intensity = 1,
  color = 'primary',
  style,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const len = EMPHASIS_FRAMES[effect];
  const glow = toneColor(color);

  let fx: Fx = { transform: 'none' };
  if (effect === 'float') {
    // Continuous gentle bob from startFrame; eases in and settles at exitFrame.
    const first = at && at.length > 0 ? Math.min(...at) : startFrame;
    const amp = linearAt(frame, first, 15) * (exitFrame === undefined ? 1 : 1 - easeAt(frame, exitFrame, 15));
    if (amp > 0) {
      const u = (((frame - first) / (repeatEvery ?? len)) % 1 + 1) % 1;
      fx = effectAt('float', u, intensity * amp, glow);
    }
  } else {
    // Latest hit that has started and may still be playing.
    const hits = at && at.length > 0 ? [...at].sort((a, b) => a - b) : [startFrame];
    let hit: number | undefined;
    for (const h of hits) if (h <= frame) hit = h;
    if (repeatEvery && repeatEvery > 0 && hit !== undefined) {
      const last = hits[hits.length - 1];
      if (frame >= last) {
        let n = Math.floor((frame - last) / repeatEvery);
        if (times !== undefined) n = Math.min(n, Math.max(0, times - 1));
        // No new hits start at or after exitFrame.
        if (exitFrame !== undefined) n = Math.min(n, Math.max(0, Math.ceil((exitFrame - last) / repeatEvery) - 1));
        hit = last + n * repeatEvery;
      }
    }
    if (hit !== undefined && frame - hit < len) {
      fx = effectAt(effect, (frame - hit) / len, intensity, glow);
    }
  }

  return (
    <div
      style={{
        display: 'inline-block',
        ...style,
        transform: fx.transform,
        transformOrigin: fx.origin ?? 'center center',
        filter: fx.filter,
      }}
    >
      {children}
    </div>
  );
};

export default Emphasis;
