import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import {
  hash01,
  measure,
  mixHex,
  normalsOf,
  pointAt,
  roundedPolyline,
  slicePath,
  smoothThrough,
  toPathD,
  toneColor,
  withAlpha,
  type Pt,
  type Tone,
} from './geometry';

export const manifest: ComponentManifest = {
  name: 'flow-line',
  group: 'relation',
  oneLine: 'Path with something constantly moving along it',
  useWhen: 'continuous movement: current in a wire, water in a pipe, traffic, data streaming, blood flow',
  notIf: 'a one-off "A leads to B" → connector; one token per branch → branch-connector with packets',
  slots: ['points[{x,y}]'],
  options: {
    variant: ['dashes', 'particles', 'pulse'],
    speed: ['slow', 'normal', 'fast'],
    density: ['low', 'medium', 'high'],
    path: ['smooth', 'angular'],
    direction: ['forward', 'reverse'],
    tone: ['primary', 'secondary', 'positive', 'negative', 'neutral', 'muted'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 2,
  recall: true,
};

export type FlowVariant = 'dashes' | 'particles' | 'pulse';
export type FlowSpeed = 'slow' | 'normal' | 'fast';
export type FlowDensity = 'low' | 'medium' | 'high';

export interface FlowLineProps extends LifecycleProps {
  /** Two or more points the flow passes through, in order. */
  points: Pt[];
  variant?: FlowVariant;
  /** Named speed, or px per frame. */
  speed?: FlowSpeed | number;
  /** Named density, or a multiplier (1 = medium). */
  density?: FlowDensity | number;
  /** `smooth` curves through the points; `angular` keeps straight runs with rounded corners. */
  path?: 'smooth' | 'angular';
  direction?: 'forward' | 'reverse';
  tone?: Tone;
  /** Faint channel under the flow. Default true. */
  track?: boolean;
  /** Frames for the channel to reveal from the first point (fixed). */
  drawFrames?: number;
  /** Seed for particle placement (deterministic). */
  seed?: number;
  width?: number;
  height?: number;
}

const SW = (): number => theme.strokeWidth;
const SPEED: Record<FlowSpeed, number> = { slow: 3, normal: 6, fast: 11 };
const DENSITY: Record<FlowDensity, number> = { low: 0.55, medium: 1, high: 1.8 };
const wrap = (v: number, m: number): number => ((v % m) + m) % m;

/**
 * Looping flow along a path. The channel reveals once (fixed frames), then the
 * motion repeats for as long as the scene holds.
 */
export const FlowLine: React.FC<FlowLineProps> = ({
  points,
  variant = 'dashes',
  speed = 'normal',
  density = 'medium',
  path: pathMode = 'smooth',
  direction = 'forward',
  tone = 'primary',
  track = true,
  drawFrames = 20,
  seed = 5,
  width,
  height,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: vw, height: vh } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (frame < startFrame || points.length < 2) return null;

  const ordered = direction === 'reverse' ? [...points].reverse() : points;
  const pts = pathMode === 'smooth' ? smoothThrough(ordered) : roundedPolyline(ordered, theme.radius * 2);
  const path = measure(pts);
  const L = path.length || 1;
  const color = toneColor(tone);
  const bright = mixHex(color, theme.colors.onAccent, 0.55);
  const v = typeof speed === 'number' ? speed : SPEED[speed];
  const dens = typeof density === 'number' ? density : DENSITY[density];

  const reveal = easeAt(frame, startFrame, drawFrames) * L;
  const t = frame - startFrame;
  const shown = toPathD(slicePath(path, 0, reveal));
  // Things fade in near the source and out near the sink, and never run ahead of the reveal.
  const edge = (d: number): number => Math.max(0, Math.min(1, d / 30, (L - d) / 30, (reveal - d) / 20));
  const stroke = { fill: 'none', strokeLinecap: theme.lineCap, strokeLinejoin: theme.lineJoin } as const;

  let flow: React.ReactNode = null;

  if (variant === 'dashes') {
    const dash = SW() * 4;
    const gap = (SW() * 5) / dens;
    flow = <path d={shown} {...stroke} stroke={color} strokeWidth={SW()} strokeDasharray={`${dash} ${gap}`} strokeDashoffset={-t * v} />;
  } else if (variant === 'particles') {
    const count = Math.max(4, Math.round((L / 26) * dens));
    const normals = normalsOf(path.pts);
    const dots: React.ReactNode[] = [];
    for (let i = 0; i < count; i++) {
      const vi = v * (0.75 + hash01(i, seed + 3) * 0.5);
      const d = wrap(hash01(i, seed) * L + vi * t, L);
      const a = edge(d);
      if (a <= 0.01) continue;
      const p = pointAt(path, d);
      // Nearest vertex normal is close enough for a small sideways jitter.
      const idx = Math.min(normals.length - 1, Math.round((d / L) * (normals.length - 1)));
      const off = (hash01(i, seed + 11) * 2 - 1) * SW() * 2.2;
      const r = SW() * (0.55 + hash01(i, seed + 23) * 0.75);
      dots.push(
        <circle
          key={i}
          cx={p.x + normals[idx].x * off}
          cy={p.y + normals[idx].y * off}
          r={r}
          fill={hash01(i, seed + 31) > 0.7 ? bright : color}
          opacity={a * (0.55 + hash01(i, seed + 41) * 0.45)}
        />,
      );
    }
    flow = dots;
  } else {
    const spacing = 260 / dens;
    const count = Math.max(1, Math.ceil(L / spacing));
    const gapLen = L / count;
    const tailLen = Math.min(gapLen * 0.7, 150);
    const pulses: React.ReactNode[] = [];
    for (let i = 0; i < count; i++) {
      const d = wrap(i * gapLen + v * t, L);
      const a = edge(d);
      if (a <= 0.01) continue;
      const SEG = 6;
      // Comet tail: short slices that get brighter towards the front.
      for (let k = 0; k < SEG; k++) {
        const d0 = d - tailLen * (1 - k / SEG);
        const d1 = d - tailLen * (1 - (k + 1) / SEG);
        if (d1 <= 0) continue;
        pulses.push(
          <path
            key={`${i}-${k}`}
            d={toPathD(slicePath(path, Math.max(0, d0), d1))}
            {...stroke}
            stroke={color}
            strokeWidth={SW() * (0.9 + (k / SEG) * 0.9)}
            opacity={a * ((k + 1) / SEG) * 0.9}
          />,
        );
      }
      const p = pointAt(path, d);
      pulses.push(
        <g key={`h${i}`} opacity={a}>
          <circle cx={p.x} cy={p.y} r={SW() * 4} fill={withAlpha(color, 0.25)} />
          <circle cx={p.x} cy={p.y} r={SW() * 1.6} fill={bright} style={{ filter: `drop-shadow(0 0 ${theme.space(1.25)}px ${color})` }} />
        </g>,
      );
    }
    flow = pulses;
  }

  const W = width ?? vw;
  const H = height ?? vh;
  const channel = variant === 'particles' ? SW() * 6.5 : SW() * 3;

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none', opacity: 1 - exit }}
    >
      {track && <path d={shown} {...stroke} stroke={withAlpha(color, 0.14)} strokeWidth={channel} />}
      {track && variant !== 'particles' && <path d={shown} {...stroke} stroke={withAlpha(color, 0.28)} strokeWidth={SW() / 2} />}
      {flow}
    </svg>
  );
};

export default FlowLine;
