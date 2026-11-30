import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import {
  arcPoints,
  blockArrowD,
  cubicPoints,
  densify,
  easeOutCubic,
  measure,
  mixHex,
  toneColor,
  type BlockHead,
  type Pt,
  type Tone,
} from './geometry';

export const manifest: ComponentManifest = {
  name: 'block-arrow',
  group: 'relation',
  oneLine: 'Big chunky filled arrow used as a graphic',
  useWhen:
    'the arrow itself is the message: "leads to", growth up/down, turn around, refresh/repeat, split into two, merge into one, expand, compress',
  notIf: 'linking two specific things → connector; a loop of several stages → cycle-arrows',
  slots: ['x', 'y', 'label?'],
  options: {
    kind: [
      'right',
      'left',
      'up',
      'down',
      'chevron',
      'double-chevron',
      'u-turn',
      'curved',
      'circular-refresh',
      'split',
      'merge',
      'expand',
      'compress',
    ],
    variant: ['solid', 'soft', 'outline'],
    tone: ['primary', 'secondary', 'positive', 'negative', 'neutral', 'muted'],
  },
  stagings: ['all-at-once', 'build-up', 'big-type'],
  cost: 1,
  recall: true,
};

export type BlockArrowKind =
  | 'right'
  | 'left'
  | 'up'
  | 'down'
  | 'chevron'
  | 'double-chevron'
  | 'u-turn'
  | 'curved'
  | 'circular-refresh'
  | 'split'
  | 'merge'
  | 'expand'
  | 'compress';

export interface BlockArrowProps extends LifecycleProps {
  kind?: BlockArrowKind;
  /** Centre of the arrow graphic. */
  x: number;
  y: number;
  /** Overall extent (width of the bounding square) in px. */
  size?: number;
  tone?: Tone;
  variant?: 'solid' | 'soft' | 'outline';
  /** Short word shown inside the arrow where it fits, otherwise underneath. */
  label?: string;
  /** Extra rotation in degrees (e.g. 45 for a diagonal arrow). The label stays upright. */
  rotate?: number;
  /** Frames the arrow takes to grow in (fixed). */
  growFrames?: number;
}

interface Stroke {
  pts: Pt[];
  thickness: number;
  head?: BlockHead;
  /** Delay in frames after the component start. */
  delay?: number;
}

interface Layout {
  strokes: Stroke[];
  /** Chevron polygons, grown by stretching (tip position). */
  chevrons?: { x0: number; x1: number; h: number; notch: number; delay: number }[];
  labelAt: Pt;
  labelInside: boolean;
}

const line = (a: Pt, b: Pt): Pt[] => densify([a, b], 6);

const layoutFor = (kind: BlockArrowKind, S: number): Layout => {
  const h = S / 2;
  switch (kind) {
    case 'right':
    case 'left':
    case 'up':
    case 'down': {
      const T = S * 0.26;
      const head = { length: S * 0.32, width: S * 0.56 };
      const dir = { right: { x: 1, y: 0 }, left: { x: -1, y: 0 }, up: { x: 0, y: -1 }, down: { x: 0, y: 1 } }[kind];
      const horizontal = dir.y === 0;
      return {
        strokes: [{ pts: line({ x: -dir.x * h, y: -dir.y * h }, { x: dir.x * h, y: dir.y * h }), thickness: T, head }],
        labelAt: horizontal ? { x: -dir.x * head.length * 0.42, y: 0 } : { x: 0, y: h + theme.space(4) },
        labelInside: horizontal,
      };
    }
    case 'chevron':
      return {
        strokes: [],
        chevrons: [{ x0: -h, x1: h, h: S * 0.5, notch: S * 0.2, delay: 0 }],
        labelAt: { x: S * 0.06, y: 0 },
        labelInside: true,
      };
    case 'double-chevron':
      return {
        strokes: [],
        chevrons: [
          { x0: -h, x1: -S * 0.02, h: S * 0.56, notch: S * 0.2, delay: 0 },
          { x0: -S * 0.08, x1: h, h: S * 0.56, notch: S * 0.2, delay: 6 },
        ],
        labelAt: { x: 0, y: S * 0.28 + theme.space(4) },
        labelInside: false,
      };
    case 'u-turn': {
      const T = S * 0.2;
      const r = S * 0.27;
      const top = -S * 0.2;
      const pts = [
        ...line({ x: -r, y: h }, { x: -r, y: top }),
        ...arcPoints(0, top, r, 180, 360).slice(1),
        ...line({ x: r, y: top }, { x: r, y: S * 0.38 }).slice(1),
      ];
      return {
        strokes: [{ pts, thickness: T, head: { length: S * 0.22, width: S * 0.42 } }],
        labelAt: { x: 0, y: h + theme.space(4) },
        labelInside: false,
      };
    }
    case 'curved': {
      const T = S * 0.2;
      const R = S * 0.6;
      const pts = [
        ...line({ x: -S * 0.35, y: h }, { x: -S * 0.35, y: S * 0.35 }),
        ...arcPoints(-S * 0.35 + R, S * 0.35, R, 180, 270).slice(1),
        ...line({ x: -S * 0.35 + R, y: S * 0.35 - R }, { x: h, y: S * 0.35 - R }).slice(1),
      ];
      return {
        strokes: [{ pts, thickness: T, head: { length: S * 0.24, width: S * 0.44 } }],
        labelAt: { x: 0, y: h + theme.space(4) },
        labelInside: false,
      };
    }
    case 'circular-refresh': {
      const T = S * 0.16;
      return {
        strokes: [{ pts: arcPoints(0, 0, S * 0.38, -50, 235), thickness: T, head: { length: S * 0.2, width: S * 0.36 } }],
        labelAt: { x: 0, y: 0 },
        labelInside: true,
      };
    }
    case 'split':
    case 'merge': {
      const T = S * 0.15;
      const head = { length: S * 0.17, width: S * 0.32 };
      const spread = S * 0.3;
      const lane = (sign: number): Pt[] =>
        kind === 'split'
          ? [
              ...line({ x: -h, y: 0 }, { x: -S * 0.2, y: 0 }),
              ...cubicPoints({ x: -S * 0.2, y: 0 }, { x: 0, y: 0 }, { x: -S * 0.02, y: sign * spread }, { x: S * 0.18, y: sign * spread }, 40).slice(1),
              ...line({ x: S * 0.18, y: sign * spread }, { x: h, y: sign * spread }).slice(1),
            ]
          : [
              ...line({ x: -h, y: sign * spread }, { x: -S * 0.3, y: sign * spread }),
              ...cubicPoints({ x: -S * 0.3, y: sign * spread }, { x: -S * 0.1, y: sign * spread }, { x: -S * 0.12, y: 0 }, { x: S * 0.08, y: 0 }, 40).slice(1),
              ...line({ x: S * 0.08, y: 0 }, { x: h, y: 0 }).slice(1),
            ];
      return {
        strokes: [
          { pts: lane(-1), thickness: T, head },
          { pts: lane(1), thickness: T, head },
        ],
        labelAt: { x: 0, y: h + theme.space(2) },
        labelInside: false,
      };
    }
    case 'expand':
    case 'compress': {
      const T = S * 0.13;
      const head = { length: S * 0.16, width: S * 0.3 };
      // Expand arms start at the centre so they overlap into one solid cross; compress heads stop short of it.
      const inner = kind === 'expand' ? 0 : S * 0.1;
      const dirs: Pt[] = [
        { x: 1, y: 0 },
        { x: 0, y: 1 },
        { x: -1, y: 0 },
        { x: 0, y: -1 },
      ];
      return {
        strokes: dirs.map((d) => {
          const a = { x: d.x * inner, y: d.y * inner };
          const b = { x: d.x * h, y: d.y * h };
          return { pts: kind === 'expand' ? line(a, b) : line(b, a), thickness: T, head };
        }),
        labelAt: { x: 0, y: h + theme.space(4) },
        labelInside: false,
      };
    }
  }
};

/**
 * Chunky arrow graphic centred on (x, y). The body grows along its own
 * direction with the head leading, then the label fades in.
 */
export const BlockArrow: React.FC<BlockArrowProps> = ({
  kind = 'right',
  x,
  y,
  size = 320,
  tone = 'primary',
  variant = 'solid',
  label,
  rotate = 0,
  growFrames = 20,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (frame < startFrame) return null;

  const color = toneColor(tone);
  const layout = layoutFor(kind, size);
  const ds: string[] = [];
  let lastDelay = 0;

  for (const s of layout.strokes) {
    const delay = s.delay ?? 0;
    lastDelay = Math.max(lastDelay, delay);
    const p = easeOutCubic(easeAt(frame, startFrame + delay, growFrames));
    if (p <= 0) continue;
    const path = measure(s.pts);
    const headLen = s.head?.length ?? 0;
    // The head pops to full size over the first part of the growth, then leads the body.
    const hp = Math.min(1, p * 4);
    const head = s.head ? { length: headLen * hp, width: s.head.width * hp } : undefined;
    ds.push(blockArrowD(path, 0, Math.max(0.5, (path.length - headLen) * p), s.thickness, head));
  }
  for (const c of layout.chevrons ?? []) {
    lastDelay = Math.max(lastDelay, c.delay);
    const p = easeOutCubic(easeAt(frame, startFrame + c.delay, growFrames));
    if (p <= 0) continue;
    const xe = c.x0 + c.notch + (c.x1 - c.x0 - c.notch) * p;
    const hh = c.h / 2;
    ds.push(
      `M${c.x0},${-hh} L${xe - c.notch},${-hh} L${xe},0 L${xe - c.notch},${hh} L${c.x0},${hh} L${c.x0 + c.notch},0 Z`,
    );
  }

  const fill =
    variant === 'solid' ? color : variant === 'soft' ? mixHex(theme.colors.background, color, 0.28) : theme.colors.surface;
  const labelP = progressAt(frame, fps, startFrame + lastDelay + growFrames - 6, 'snappy');
  const labelColor =
    layout.labelInside && kind !== 'circular-refresh' && variant === 'solid' ? theme.colors.onAccent : theme.colors.text;
  // Rotate the label anchor with the arrow, but keep the text upright.
  const rad = (rotate * Math.PI) / 180;
  const lx = layout.labelAt.x * Math.cos(rad) - layout.labelAt.y * Math.sin(rad);
  const ly = layout.labelAt.x * Math.sin(rad) + layout.labelAt.y * Math.cos(rad);
  const pad = size;

  return (
    <div style={{ position: 'absolute', left: x, top: y, width: 0, height: 0, pointerEvents: 'none', opacity: 1 - exit }}>
      <svg
        width={size + pad * 2}
        height={size + pad * 2}
        viewBox={`${-size / 2 - pad} ${-size / 2 - pad} ${size + pad * 2} ${size + pad * 2}`}
        style={{
          position: 'absolute',
          left: -size / 2 - pad,
          top: -size / 2 - pad,
          overflow: 'visible',
          filter: `drop-shadow(${theme.shadows.card})`,
        }}
      >
        <g transform={`rotate(${rotate})`}>
          {/* Pass 1: every piece with a fat outline in the tone; pass 2: the fills on top — so overlapping pieces read as one shape. */}
          {ds.map((d, i) => (
            <path key={`o${i}`} d={d} fill={color} stroke={color} strokeWidth={variant === 'solid' ? theme.strokeWidth : theme.strokeWidth * 2} strokeLinejoin={theme.lineJoin} />
          ))}
          {variant !== 'solid' && ds.map((d, i) => <path key={`f${i}`} d={d} fill={fill} />)}
        </g>
      </svg>
      {label && (
        <div
          style={{
            position: 'absolute',
            left: lx,
            top: ly,
            transform: `translate(-50%, -50%) scale(${0.8 + 0.2 * labelP})`,
            opacity: Math.min(1, labelP * 1.5),
            color: labelColor,
            fontFamily: theme.fonts.heading,
            fontSize: layout.labelInside ? Math.max(theme.fontSizes.caption, Math.min(theme.fontSizes.body, size * 0.1)) : theme.fontSizes.label,
            fontWeight: theme.fontWeights.bold,
            lineHeight: theme.lineHeights.tight,
            whiteSpace: 'nowrap',
            textAlign: 'center',
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

export default BlockArrow;
