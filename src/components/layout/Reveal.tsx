import React, { useMemo } from 'react';
import { useCurrentFrame } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { clamp01, r2, seededRandom } from './helpers';

export const manifest: ComponentManifest = {
  name: 'reveal',
  group: 'layout',
  oneLine: 'Mask wrapper that uncovers its children with a wipe, iris, blinds, pixels or ink',
  useWhen: 'a visual, image or panel should be uncovered rather than moved in; the reveal reverses on exit',
  notIf: 'plain fade or slide is enough → use the component\'s own entrance',
  slots: ['children'],
  options: {
    type: [
      'wipe-left',
      'wipe-right',
      'wipe-up',
      'wipe-down',
      'circle',
      'iris',
      'diagonal',
      'blinds',
      'curtain-split',
      'pixelate-in',
      'ink-spread',
    ],
  },
  stagings: ['split-reveal', 'hero-fullbleed', 'zoom-into', 'build-up'],
  cost: 1,
  recall: false,
};

export type RevealType =
  | 'wipe-left'
  | 'wipe-right'
  | 'wipe-up'
  | 'wipe-down'
  | 'circle'
  | 'iris'
  | 'diagonal'
  | 'blinds'
  | 'curtain-split'
  | 'pixelate-in'
  | 'ink-spread';

export interface RevealProps extends LifecycleProps {
  children: React.ReactNode;
  type?: RevealType;
  /** Size of the masked box in px. Defaults to the full canvas. */
  width?: number;
  height?: number;
  /** Fixed length of the reveal in frames. */
  duration?: number;
  /** Where circle / iris / ink start, as fractions of the box. */
  origin?: { x: number; y: number };
  /** Seed for the block order (pixelate-in) and the blob shape (ink-spread). */
  seed?: number;
  style?: React.CSSProperties;
}

const TAU = Math.PI * 2;
const BLINDS = 6;
const PIXEL_COLS = 16;
/** Share of the timeline each pixel block / ink droplet takes to grow in. */
const GROW = 0.18;

const rect = (x: number, y: number, w: number, h: number): string =>
  `M ${r2(x)} ${r2(y)} h ${r2(w)} v ${r2(h)} h ${r2(-w)} Z`;

const disc = (cx: number, cy: number, r: number): string =>
  r <= 0 ? '' : `M ${r2(cx - r)} ${r2(cy)} a ${r2(r)} ${r2(r)} 0 1 1 ${r2(r * 2)} 0 a ${r2(r)} ${r2(r)} 0 1 1 ${r2(-r * 2)} 0 Z`;

interface Shape {
  /** Pixel-block thresholds, row-major. */
  blocks: number[];
  rows: number;
  /** Ink outline harmonics and droplets. */
  phases: number[];
  drops: { angle: number; dist: number; size: number }[];
}

const buildShape = (seed: number, width: number, height: number): Shape => {
  const rand = seededRandom(seed);
  const rows = Math.max(2, Math.round((PIXEL_COLS * height) / width));
  const blocks = Array.from({ length: PIXEL_COLS * rows }, () => rand() * (1 - GROW));
  const phases = [rand() * TAU, rand() * TAU, rand() * TAU];
  const drops = Array.from({ length: 9 }, (_, i) => ({
    angle: (i / 9) * TAU + rand() * 0.5,
    dist: 0.35 + rand() * 0.6,
    size: 0.06 + rand() * 0.1,
  }));
  return { blocks, rows, phases, drops };
};

const clipFor = (type: RevealType, p: number, w: number, h: number, origin: { x: number; y: number }, shape: Shape): string => {
  const rest = (1 - p) * 100;
  const ox = origin.x * w;
  const oy = origin.y * h;
  // Distance from the origin to the farthest corner.
  const reach = Math.hypot(Math.max(ox, w - ox), Math.max(oy, h - oy));
  switch (type) {
    case 'wipe-right':
      return `inset(0 ${rest}% 0 0)`;
    case 'wipe-left':
      return `inset(0 0 0 ${rest}%)`;
    case 'wipe-down':
      return `inset(0 0 ${rest}% 0)`;
    case 'wipe-up':
      return `inset(${rest}% 0 0 0)`;
    case 'curtain-split':
      return `inset(0 ${rest / 2}% 0 ${rest / 2}%)`;
    case 'circle':
      return `circle(${r2(p * reach * 1.02)}px at ${r2(ox)}px ${r2(oy)}px)`;
    case 'iris': {
      // Six-bladed aperture that turns as it opens.
      const radius = (p * reach * 1.02) / Math.cos(Math.PI / 6);
      const turn = (1 - p) * (Math.PI / 3);
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = turn + (i / 6) * TAU;
        return `${r2(ox + radius * Math.cos(a))}px ${r2(oy + radius * Math.sin(a))}px`;
      });
      return `polygon(${pts.join(', ')})`;
    }
    case 'diagonal': {
      const slant = h * 0.6;
      const edge = p * (w + slant);
      return `polygon(0px 0px, ${r2(edge)}px 0px, ${r2(edge - slant)}px ${h}px, 0px ${h}px)`;
    }
    case 'blinds': {
      const slat = h / BLINDS;
      const d = Array.from({ length: BLINDS }, (_, i) => rect(0, i * slat, w, slat * p + 0.5)).join(' ');
      return `path('${d}')`;
    }
    case 'pixelate-in': {
      const bw = w / PIXEL_COLS;
      const bh = h / shape.rows;
      const parts: string[] = [];
      shape.blocks.forEach((threshold, i) => {
        const s = clamp01((p - threshold) / GROW);
        if (s <= 0) return;
        const cx = ((i % PIXEL_COLS) + 0.5) * bw;
        const cy = (Math.floor(i / PIXEL_COLS) + 0.5) * bh;
        const sw = (bw + 1) * s;
        const sh = (bh + 1) * s;
        parts.push(rect(cx - sw / 2, cy - sh / 2, sw, sh));
      });
      return `path('${parts.join(' ') || 'M 0 0 Z'}')`;
    }
    case 'ink-spread': {
      const [p1 = 0, p2 = 0, p3 = 0] = shape.phases;
      const base = p * reach * 1.6;
      const steps = 56;
      const pts: string[] = [];
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * TAU;
        // Wobble phases creep with progress so the edge looks like it is flowing.
        const wobble = 1 + 0.18 * Math.sin(3 * a + p1 + p * 2) + 0.1 * Math.sin(5 * a + p2 - p * 3) + 0.06 * Math.sin(9 * a + p3 + p * 4);
        pts.push(`${r2(ox + base * wobble * Math.cos(a))} ${r2(oy + base * wobble * Math.sin(a))}`);
      }
      const blob = `M ${pts.join(' L ')} Z`;
      const drops = shape.drops
        .map((dr) => {
          const s = clamp01((p - dr.dist * 0.45) / GROW);
          return disc(ox + Math.cos(dr.angle) * dr.dist * reach, oy + Math.sin(dr.angle) * dr.dist * reach, s * dr.size * reach * (1 + p));
        })
        .join(' ');
      return `path('${blob} ${drops}')`;
    }
  }
};

export const Reveal: React.FC<RevealProps> = ({
  children,
  type = 'wipe-right',
  width = theme.video.width,
  height = theme.video.height,
  duration = 20,
  origin = { x: 0.5, y: 0.5 },
  seed = 3,
  style,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const shape = useMemo(() => buildShape(seed, width, height), [seed, width, height]);
  const enter = easeAt(frame, startFrame, duration);
  const exit = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);
  const p = enter * (1 - exit);

  return (
    <div
      style={{
        position: 'relative',
        width,
        height,
        visibility: p <= 0 ? 'hidden' : 'visible',
        // Fully revealed → no mask at all, so nothing is clipped during the hold.
        clipPath: p >= 1 ? undefined : clipFor(type, p, width, height, origin, shape),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

export default Reveal;
