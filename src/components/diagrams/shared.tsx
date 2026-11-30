/**
 * Shared helpers for the diagram group: color tints, the moving "active"
 * highlight, draw-on strokes and the common wrapper. Not a component.
 */
import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { liveObject } from '../../theme/live';
import { easeAt, lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';

const c = theme.colors;

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Theme hex color + alpha (0–1) → #RRGGBBAA. */
export const withAlpha = (hex: string, alpha: number): string =>
  `${hex}${Math.round(clamp(alpha, 0, 1) * 255)
    .toString(16)
    .padStart(2, '0')}`;

const parseHex = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

/** Blend two theme hex colors (t = 0 → a, 1 → b). */
export const mix = (a: string, b: string, t: number): string => {
  const pa = parseHex(a);
  const pb = parseHex(b);
  const k = clamp(t, 0, 1);
  return `#${pa
    .map((v, i) =>
      Math.round(lerp(v, pb[i], k))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

/** Named diagram colors, all derived from theme tokens. */
export const diagramColors = liveObject(() => ({
  primary: c.primary,
  secondary: c.secondary,
  positive: c.positive,
  negative: c.negative,
  violet: c.tertiary,
  teal: c.quaternary,
  muted: c.textMuted,
} as const));

export type DiagramColor = keyof typeof diagramColors;

const paletteOrder: DiagramColor[] = ['primary', 'secondary', 'positive', 'violet', 'teal', 'negative'];

/** Color for item `i`: the named override, else the palette in order. */
export const colorOf = (color: DiagramColor | undefined, i: number): string =>
  diagramColors[color ?? paletteOrder[i % paletteOrder.length]];

// ─── Active highlight ───────────────────────────────────────────────────────

export interface ActiveProps {
  /** Index of the highlighted item for the whole scene. */
  active?: number;
  /** Move the highlight: item `index` becomes active at frame `at`. Index −1 clears it. */
  activeAt?: { index: number; at: number }[];
}

export interface ActiveState {
  /** 0→1: is any highlight on (drives dimming of the others). */
  any: number;
  /** Item the highlight is leaving / arriving at, and the eased blend between them. */
  from: number | undefined;
  to: number | undefined;
  t: number;
  /** 0→1 highlight strength of item i. */
  weight: (i: number) => number;
  /** Opacity multiplier for item i (inactive items dim slightly). */
  dim: (i: number) => number;
}

/** Fixed cross-fade length when the highlight moves. */
export const ACTIVE_BLEND = 10;

export const activeState = (frame: number, { active, activeAt }: ActiveProps, dimTo = 0.55): ActiveState => {
  let from: number | undefined;
  let to: number | undefined;
  let t = 1;
  if (activeAt && activeAt.length > 0) {
    const sorted = [...activeAt].sort((a, b) => a.at - b.at);
    let k = -1;
    for (let i = 0; i < sorted.length; i++) if (sorted[i].at <= frame) k = i;
    if (k >= 0) {
      to = sorted[k].index;
      from = k > 0 ? sorted[k - 1].index : undefined;
      t = easeAt(frame, sorted[k].at, ACTIVE_BLEND);
    }
  } else if (active !== undefined) {
    to = active;
    from = active;
  }
  const on = (i: number | undefined): number => (i !== undefined && i >= 0 ? 1 : 0);
  const any = lerp(on(from), on(to), t);
  const weight = (i: number): number => {
    if (i < 0) return 0;
    if (to === i && from === i) return 1;
    if (to === i) return t;
    if (from === i) return 1 - t;
    return 0;
  };
  return { any, from, to, t, weight, dim: (i) => 1 - (1 - dimTo) * any * (1 - weight(i)) };
};

// ─── Hooks / motion ─────────────────────────────────────────────────────────

export const useDiagram = (p: LifecycleProps & ActiveProps) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, p);
  return { frame, fps, enter, exit, start: p.startFrame ?? 0, act: activeState(frame, p) };
};

/** Bouncy pop: scale + quick fade. */
export const popAt = (frame: number, fps: number, at: number): { scale: number; opacity: number } => {
  const p = progressAt(frame, fps, at, 'bouncy');
  return { scale: 0.6 + 0.4 * p, opacity: linearAt(frame, at, 5) };
};

/** Snappy rise/slide: `shift` runs 1→0. */
export const riseAt = (frame: number, fps: number, at: number): { shift: number; opacity: number } => {
  const p = progressAt(frame, fps, at, 'snappy');
  return { shift: 1 - p, opacity: linearAt(frame, at, 8) };
};

/** SVG props that draw a stroke on from its start (p 0→1), for any path length. */
export const draw = (p: number): React.SVGAttributes<SVGElement> =>
  p >= 1
    ? {}
    : { pathLength: 1, strokeDasharray: '1 1', strokeDashoffset: 1 - clamp(p, 0, 1), opacity: p <= 0 ? 0 : undefined };

/** Points of a filled arrow head whose tip is at (x, y), pointing along `angle` (radians). */
export const arrowHead = (x: number, y: number, angle: number, size: number = theme.strokeWidth * 4): string => {
  const back = angle + Math.PI;
  const spread = 0.45;
  const p1 = [x + Math.cos(back - spread) * size, y + Math.sin(back - spread) * size];
  const p2 = [x + Math.cos(back + spread) * size, y + Math.sin(back + spread) * size];
  return `${x},${y} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`;
};

// ─── Wrapper + text ─────────────────────────────────────────────────────────

/** Fixed-size relative box all diagrams draw into; handles the shared exit. */
export const DiagramBox: React.FC<{ width: number; height: number; exit: number; children: React.ReactNode }> = ({
  width,
  height,
  exit,
  children,
}) => (
  <div
    style={{
      position: 'relative',
      width,
      height,
      flexShrink: 0,
      fontFamily: theme.fonts.body,
      color: c.text,
      opacity: 1 - exit,
      transform: `translateY(${exit * 12}px)`,
    }}
  >
    {children}
  </div>
);

export const svgFill: React.CSSProperties = { position: 'absolute', left: 0, top: 0, overflow: 'visible' };

export const titleText: React.CSSProperties = liveObject<React.CSSProperties>(() => ({
  color: c.text,
  fontFamily: theme.fonts.heading,
  fontSize: theme.fontSizes.label,
  fontWeight: theme.fontWeights.semibold,
  lineHeight: theme.lineHeights.snug,
}));

export const detailText: React.CSSProperties = liveObject<React.CSSProperties>(() => ({
  color: c.textMuted,
  fontSize: theme.fontSizes.caption,
  fontWeight: theme.fontWeights.regular,
  lineHeight: theme.lineHeights.snug,
}));

/** Thin outline used on cards/chips (half the uniform stroke). */
export const hairline = (): number => theme.strokeWidth / 2;
