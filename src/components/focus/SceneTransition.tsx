import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, linearAt } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, type AccentColor } from './util';

export const manifest: ComponentManifest = {
  name: 'scene-transition',
  group: 'fx',
  oneLine: 'Animated cut from one scene to the next',
  useWhen:
    'moving between two scenes; pick the type to match the jump (wipe = new topic, push = next step, zoom-through = going deeper, iris = reveal, whip-pan = fast energetic cut, split = panels slide away to reveal, morph = an element grows into the next scene)',
  notIf: 'items change inside one scene → use stagings or focus tools instead',
  slots: ['from (scene)', 'to (scene)', 'at (frame)', 'fromRect? (morph: element to grow from)'],
  options: {
    type: ['wipe', 'push', 'zoom-through', 'iris', 'whip-pan', 'split', 'morph'],
    direction: ['left', 'right', 'up', 'down'],
    color: ['primary', 'secondary'],
    panels: ['2', '3', '4 (split only)'],
    morphShape: ['circle', 'rounded (morph only)'],
  },
  stagings: ['hero-fullbleed', 'zoom-into', 'card-deck'],
  cost: 1,
  recall: false,
};

export type TransitionType = 'wipe' | 'push' | 'zoom-through' | 'iris' | 'whip-pan' | 'split' | 'morph';
export type TransitionDirection = 'left' | 'right' | 'up' | 'down';

export interface SceneTransitionProps {
  from: React.ReactNode;
  to: React.ReactNode;
  /** Frame the transition starts. */
  at: number;
  type?: TransitionType;
  /** Direction of travel (wipe, push). */
  direction?: TransitionDirection;
  /** Accent colour used on the wipe band / iris rim. */
  color?: AccentColor;
  /** Fixed duration in frames (not stretched by scene length). */
  durationInFrames?: number;
  /** Iris centre as fractions of the frame (0–1). Morph: grow-from point when no fromRect. */
  origin?: { x: number; y: number };
  /** Split: number of panels (2–4). */
  panels?: 2 | 3 | 4;
  /** Morph: the element (px rect on the from-scene) the shape grows out of. */
  fromRect?: { x: number; y: number; width: number; height: number };
  /** Morph: shape that expands to fill the frame. Its colour (`color`) should match the next scene's background. */
  morphShape?: 'circle' | 'rounded';
}

/** Default duration per type (frames). The original four keep 18. */
const DEFAULT_DURATION: Record<TransitionType, number> = {
  wipe: 18,
  push: 18,
  'zoom-through': 18,
  iris: 18,
  'whip-pan': 16,
  split: 26,
  morph: 30,
};

const W = theme.video.width;
const H = theme.video.height;

/** Slanted-edge polygon covering everything behind `edge` (% of frame, measured at the bottom). */
const wipePolygon = (edge: number, dir: TransitionDirection, slant: number): string => {
  // Work in a left→right frame, then map.
  const top = edge + slant;
  const pts: [number, number][] = [
    [-5, -5],
    [top, -5],
    [edge, 105],
    [-5, 105],
  ];
  const map = ([x, y]: [number, number]): string => {
    switch (dir) {
      case 'right':
        return `${x}% ${y}%`;
      case 'left':
        return `${100 - x}% ${100 - y}%`;
      case 'down':
        return `${100 - y}% ${x}%`;
      case 'up':
        return `${y}% ${100 - x}%`;
    }
  };
  return `polygon(${pts.map(map).join(', ')})`;
};

export const SceneTransition: React.FC<SceneTransitionProps> = ({
  from,
  to,
  at,
  type = 'wipe',
  direction = 'right',
  color = 'primary',
  durationInFrames,
  origin = { x: 0.5, y: 0.5 },
  panels = 3,
  fromRect,
  morphShape = 'circle',
}) => {
  const frame = useCurrentFrame();
  const dur = Math.max(1, durationInFrames ?? DEFAULT_DURATION[type]);
  if (frame < at) return <AbsoluteFill>{from}</AbsoluteFill>;
  if (frame >= at + dur) return <AbsoluteFill>{to}</AbsoluteFill>;

  const t = easeAt(frame, at, dur);
  const lin = linearAt(frame, at, dur);
  const accent = accentColor(color);

  switch (type) {
    case 'wipe': {
      // A coloured band leads the edge, the new scene follows a few frames behind.
      const slant = 18;
      const bandWidth = 12;
      const bandEdge = -slant + t * (100 + slant + bandWidth);
      const band = bandEdge;
      const reveal = bandEdge - bandWidth;
      return (
        <AbsoluteFill>
          <AbsoluteFill>{from}</AbsoluteFill>
          <AbsoluteFill style={{ backgroundColor: accent, clipPath: wipePolygon(band, direction, slant) }} />
          <AbsoluteFill style={{ clipPath: wipePolygon(reveal, direction, slant) }}>{to}</AbsoluteFill>
        </AbsoluteFill>
      );
    }
    case 'push': {
      const horizontal = direction === 'left' || direction === 'right';
      const sign = direction === 'left' || direction === 'up' ? -1 : 1;
      const size = horizontal ? W : H;
      const offset = t * size * sign;
      const axis = horizontal ? 'X' : 'Y';
      return (
        <AbsoluteFill style={{ overflow: 'hidden' }}>
          <AbsoluteFill style={{ transform: `translate${axis}(${offset}px)` }}>{from}</AbsoluteFill>
          <AbsoluteFill style={{ transform: `translate${axis}(${offset - sign * size}px)` }}>{to}</AbsoluteFill>
        </AbsoluteFill>
      );
    }
    case 'zoom-through': {
      // From-scene rushes towards the camera; to-scene settles in from slightly small.
      const fromScale = 1 + Math.pow(lin, 2.2) * 3;
      const fromOpacity = 1 - easeAt(frame, at + dur * 0.35, dur * 0.45);
      const toP = easeAt(frame, at + dur * 0.3, dur * 0.7);
      return (
        <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: theme.colors.background }}>
          <AbsoluteFill style={{ opacity: toP, transform: `scale(${0.82 + 0.18 * toP})` }}>{to}</AbsoluteFill>
          {fromOpacity > 0 && (
            <AbsoluteFill
              style={{
                opacity: fromOpacity,
                transform: `scale(${fromScale})`,
                filter: `blur(${lin * 8}px)`,
              }}
            >
              {from}
            </AbsoluteFill>
          )}
        </AbsoluteFill>
      );
    }
    case 'iris': {
      const cx = origin.x * W;
      const cy = origin.y * H;
      const maxR = Math.max(
        Math.hypot(cx, cy),
        Math.hypot(W - cx, cy),
        Math.hypot(cx, H - cy),
        Math.hypot(W - cx, H - cy),
      );
      const r = t * maxR;
      return (
        <AbsoluteFill>
          <AbsoluteFill>{from}</AbsoluteFill>
          <AbsoluteFill style={{ clipPath: `circle(${r}px at ${cx}px ${cy}px)` }}>{to}</AbsoluteFill>
          <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0 }}>
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={accent}
              strokeWidth={theme.strokeWidth * 2}
              opacity={Math.sin(Math.PI * lin)}
            />
          </svg>
        </AbsoluteFill>
      );
    }
    case 'whip-pan':
      return <WhipPan from={from} to={to} lin={lin} direction={direction} accent={accent} />;
    case 'split':
      return <Split from={from} to={to} frame={frame} at={at} dur={dur} direction={direction} panels={panels} accent={accent} />;
    case 'morph':
      return (
        <Morph from={from} to={to} frame={frame} at={at} dur={dur} origin={origin} fromRect={fromRect} shape={morphShape} accent={accent} />
      );
  }
};

// ─── whip-pan / split / morph ───────────────────────────────────────────────

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));
const inOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/** Hex token + alpha → rgba(). */
const alpha = (hex: string, a: number): string => {
  const h = hex.replace('#', '');
  return `rgba(${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}, ${clamp01(a)})`;
};

/** Fixed speed-line rows (fractions of the cross axis). */
const STREAKS = [0.12, 0.27, 0.35, 0.52, 0.61, 0.74, 0.86, 0.93];

/**
 * Whip-pan: the from-scene accelerates out of frame, the to-scene decelerates in.
 * Speed is sold with ghost copies trailing behind + blur that peaks mid-whip.
 * `direction` is the way the content travels.
 */
const WhipPan: React.FC<{
  from: React.ReactNode;
  to: React.ReactNode;
  lin: number;
  direction: TransitionDirection;
  accent: string;
}> = ({ from, to, lin, direction, accent }) => {
  const horizontal = direction === 'left' || direction === 'right';
  const sign = direction === 'left' || direction === 'up' ? -1 : 1;
  const size = horizontal ? W : H;
  const axis = horizontal ? 'X' : 'Y';
  const first = lin < 0.5;
  const u = first ? lin / 0.5 : (lin - 0.5) / 0.5;
  // Position along the axis and "speed" (0…1) for smear.
  const travel = size * 1.1;
  const offset = first ? sign * Math.pow(u, 2.4) * travel : -sign * Math.pow(1 - u, 2.4) * travel;
  const speed = first ? Math.pow(u, 1.4) : Math.pow(1 - u, 1.4);
  const scene = first ? from : to;
  const ghosts = 4;
  const step = speed * 90;
  const blur = speed * 14;
  const streak = Math.sin(Math.PI * lin);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: theme.colors.background }}>
      {Array.from({ length: ghosts }, (_, i) => ghosts - i).map((k) => (
        <AbsoluteFill
          key={k}
          style={{
            transform: `translate${axis}(${offset - sign * k * step}px)`,
            opacity: speed * 0.45 * (1 - k / (ghosts + 1)),
            filter: `blur(${(blur * 1.4).toFixed(1)}px)`,
          }}
        >
          {scene}
        </AbsoluteFill>
      ))}
      <AbsoluteFill style={{ transform: `translate${axis}(${offset}px)`, filter: blur > 0.3 ? `blur(${blur.toFixed(1)}px)` : undefined }}>
        {scene}
      </AbsoluteFill>
      {/* Speed streaks along the travel axis */}
      <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: streak * 0.9 }}>
        {STREAKS.map((p, i) => {
          const len = size * (0.35 + 0.25 * ((i * 37) % 5) / 5);
          const along = ((i * 0.29 + lin * 2.2) % 1) * (size + len) - len;
          const a = sign > 0 ? along : size - along - len;
          const thick = 3 + (i % 3) * 3;
          const color = i % 3 === 0 ? alpha(accent, 0.55) : alpha(theme.colors.text, 0.18);
          return horizontal ? (
            <rect key={i} x={a} y={p * H} width={len} height={thick} rx={thick / 2} fill={color} />
          ) : (
            <rect key={i} x={p * W} y={a} width={thick} height={len} rx={thick / 2} fill={color} />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};

/** Split: the from-scene breaks into 2–4 panels that slide away to reveal the to-scene. */
const Split: React.FC<{
  from: React.ReactNode;
  to: React.ReactNode;
  frame: number;
  at: number;
  dur: number;
  direction: TransitionDirection;
  panels: number;
  accent: string;
}> = ({ from, to, frame, at, dur, direction, panels, accent }) => {
  const n = Math.max(2, Math.min(4, Math.round(panels)));
  const u = clamp01((frame - at) / dur);
  const columns = direction === 'left' || direction === 'right';
  const hold = 0.16; // seams light up before the panels move
  const stagger = n === 3 ? 0.1 : 0;
  const moveSpan = 1 - hold - stagger * (n - 1);

  type Panel = { clip: string; dx: number; dy: number; delay: number };
  const list: Panel[] = [];
  if (n === 4) {
    const q = [
      [0, 0, -1, -1],
      [1, 0, 1, -1],
      [0, 1, -1, 1],
      [1, 1, 1, 1],
    ];
    q.forEach(([cx, cy, sx, sy]) =>
      list.push({
        clip: `inset(${cy * 50}% ${(1 - cx) * 50}% ${(1 - cy) * 50}% ${cx * 50}%)`,
        dx: sx * W * 0.55,
        dy: sy * H * 0.55,
        delay: 0,
      }),
    );
  } else {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 100;
      const b = 100 - ((i + 1) / n) * 100;
      const clip = columns ? `inset(0% ${b}% 0% ${a}%)` : `inset(${a}% 0% ${b}% 0%)`;
      let dx = 0;
      let dy = 0;
      if (n === 2) {
        const s = i === 0 ? -1 : 1;
        if (columns) dx = s * W * 0.52;
        else dy = s * H * 0.52;
      } else {
        // Strips alternate, sliding along the cut so the seams shear apart.
        const s = i % 2 === 0 ? -1 : 1;
        if (columns) dy = s * H * 1.02;
        else dx = s * W * 1.02;
      }
      const order = direction === 'left' || direction === 'up' ? n - 1 - i : i;
      list.push({ clip, dx, dy, delay: order * stagger });
    }
  }

  const seamIn = clamp01(u / hold);
  const seamOut = 1 - clamp01((u - hold) / 0.25);
  const reveal = inOut(clamp01((u - hold) / (1 - hold)));

  // Seam lines between panels.
  const seams: React.ReactNode[] = [];
  if (n === 4) {
    seams.push(<rect key="v" x={W / 2 - 3} y={H / 2 - (H / 2) * seamIn} width={6} height={H * seamIn} fill={accent} />);
    seams.push(<rect key="h" x={W / 2 - (W / 2) * seamIn} y={H / 2 - 3} width={W * seamIn} height={6} fill={accent} />);
  } else {
    for (let i = 1; i < n; i++) {
      const p = i / n;
      seams.push(
        columns ? (
          <rect key={i} x={p * W - 3} y={0} width={6} height={H * seamIn} fill={accent} />
        ) : (
          <rect key={i} x={0} y={p * H - 3} width={W * seamIn} height={6} fill={accent} />
        ),
      );
    }
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: theme.colors.background }}>
      <AbsoluteFill style={{ transform: `scale(${1.08 - 0.08 * reveal})`, opacity: 0.4 + 0.6 * reveal }}>{to}</AbsoluteFill>
      {list.map((pnl, i) => {
        const m = inOut(clamp01((u - hold - pnl.delay) / moveSpan));
        return (
          <AbsoluteFill key={i} style={{ filter: m > 0 ? 'drop-shadow(0 18px 36px rgba(0, 0, 0, 0.55))' : undefined }}>
            <AbsoluteFill style={{ clipPath: pnl.clip, transform: `translate(${pnl.dx * m}px, ${pnl.dy * m}px)` }}>{from}</AbsoluteFill>
          </AbsoluteFill>
        );
      })}
      {seamOut > 0 && (
        <svg width={W} height={H} style={{ position: 'absolute', left: 0, top: 0, opacity: seamOut }}>
          {seams}
        </svg>
      )}
    </AbsoluteFill>
  );
};

/**
 * Morph: a shape grows out of an element on the from-scene until it fills the
 * frame, then the to-scene resolves inside it (the shape becomes its background).
 */
const Morph: React.FC<{
  from: React.ReactNode;
  to: React.ReactNode;
  frame: number;
  at: number;
  dur: number;
  origin: { x: number; y: number };
  fromRect?: { x: number; y: number; width: number; height: number };
  shape: 'circle' | 'rounded';
  accent: string;
}> = ({ from, to, frame, at, dur, origin, fromRect, shape, accent }) => {
  const u = clamp01((frame - at) / dur);
  const rect = fromRect ?? { x: origin.x * W - 80, y: origin.y * H - 80, width: 160, height: 160 };
  const g = inOut(clamp01(u / 0.72));
  const toIn = inOut(clamp01((u - 0.45) / 0.45));
  const cx = rect.x + rect.width / 2;
  const cy = rect.y + rect.height / 2;

  let clip: string;
  if (shape === 'circle') {
    const r0 = Math.min(rect.width, rect.height) / 2;
    const maxR = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy)) + 4;
    clip = `circle(${(r0 + (maxR - r0) * g).toFixed(1)}px at ${cx}px ${cy}px)`;
  } else {
    const top = rect.y * (1 - g);
    const left = rect.x * (1 - g);
    const right = (W - rect.x - rect.width) * (1 - g);
    const bottom = (H - rect.y - rect.height) * (1 - g);
    const r = theme.radius * 2 * (1 - g);
    clip = `inset(${top.toFixed(1)}px ${right.toFixed(1)}px ${bottom.toFixed(1)}px ${left.toFixed(1)}px round ${r.toFixed(1)}px)`;
  }

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: theme.colors.background }}>
      <AbsoluteFill style={{ transform: `scale(${1 - 0.05 * g})`, filter: `brightness(${1 - 0.35 * g})` }}>{from}</AbsoluteFill>
      <AbsoluteFill style={{ clipPath: clip, backgroundColor: accent }}>
        <AbsoluteFill style={{ opacity: toIn, transform: `scale(${1.04 - 0.04 * toIn})` }}>{to}</AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export default SceneTransition;
