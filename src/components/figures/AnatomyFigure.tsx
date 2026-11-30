import React from 'react';
import { interpolateColors, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, linearAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { beatWeights, membership, wave } from './beats';

export const manifest: ComponentManifest = {
  name: 'anatomy-figure',
  group: 'visual',
  oneLine: 'Friendly front-view human body with named regions and organs that glow',
  useWhen: 'biology or health: pointing at a body part or organ (heart, lungs, brain, stomach, chest, arm…)',
  notIf: 'a generic object or process → illustration; a presenter/storyteller → character',
  slots: [
    'highlight[region]',
    'labels?[{region, text, side?}]',
    'beats?[{at, highlight, labels?}]',
  ],
  options: {
    region: [
      'head', 'neck', 'chest-left', 'chest-right', 'abdomen', 'left-arm', 'right-arm', 'left-leg', 'right-leg',
      'heart', 'lungs-left', 'lungs-right', 'stomach', 'brain',
    ],
    side: ['left', 'right'],
  },
  stagings: ['all-at-once', 'focus-and-fade', 'zoom-into', 'split-reveal'],
  cost: 3,
  recall: true,
};

export type AnatomyRegion =
  | 'head' | 'neck' | 'chest-left' | 'chest-right' | 'abdomen'
  | 'left-arm' | 'right-arm' | 'left-leg' | 'right-leg'
  | 'heart' | 'lungs-left' | 'lungs-right' | 'stomach' | 'brain';

export interface AnatomyLabel {
  region: AnatomyRegion;
  text: string;
  /** Screen side the callout sits on. Defaults to the side the region is on. */
  side?: 'left' | 'right';
}

export interface AnatomyBeat {
  /** Absolute frame this beat starts cross-fading in. */
  at: number;
  highlight: AnatomyRegion[];
  labels?: AnatomyLabel[];
}

export interface AnatomyFigureProps extends LifecycleProps {
  width: number;
  height: number;
  /** Regions lit (primary + glow + pulse) from the start. */
  highlight?: AnatomyRegion[];
  labels?: AnatomyLabel[];
  /** Timed changes of highlight/labels; each replaces the previous state. */
  beats?: AnatomyBeat[];
}

// ─── Geometry (figure space: 600 × 1000, anatomical left = screen right) ──

const FIG_W = 600;
const FIG_H = 1000;
const CX = FIG_W / 2;
/** Horizontal room on each side for callouts. */
const LABEL_PAD = 460;

const capsule = (x1: number, y1: number, x2: number, y2: number, r: number): string => {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const nx = Math.cos(a + Math.PI / 2) * r;
  const ny = Math.sin(a + Math.PI / 2) * r;
  return `M${x1 + nx} ${y1 + ny} L${x2 + nx} ${y2 + ny} A${r} ${r} 0 0 0 ${x2 - nx} ${y2 - ny} L${x1 - nx} ${y1 - ny} A${r} ${r} 0 0 0 ${x1 + nx} ${y1 + ny} Z`;
};

const ellipse = (cx: number, cy: number, rx: number, ry: number): string =>
  `M${cx - rx} ${cy} A${rx} ${ry} 0 1 0 ${cx + rx} ${cy} A${rx} ${ry} 0 1 0 ${cx - rx} ${cy} Z`;

const MIRROR = `translate(${FIG_W} 0) scale(-1 1)`;

interface RegionDef {
  id: AnatomyRegion;
  d: string;
  /** Mirror the path to the other side of the body. */
  mirror?: boolean;
  organ?: boolean;
  /** Callout anchor in figure space. */
  anchor: [number, number];
}

const chestRight = `M${CX} 222 L222 230 Q196 236 196 266 L198 400 L${CX} 400 Z`;
const lung = 'M292 250 C 250 236, 220 268, 220 330 C 220 372, 236 392, 266 392 C 286 392, 292 378, 292 360 Z';
const heart = 'M0 18 C -30 0 -30 -24 -12 -24 C -4 -24 0 -18 0 -14 C 0 -18 4 -24 12 -24 C 30 -24 30 0 0 18 Z';

const REGIONS: RegionDef[] = [
  { id: 'right-leg', d: capsule(256, 590, 246, 930, 40), anchor: [250, 760] },
  { id: 'left-leg', d: capsule(256, 590, 246, 930, 40), mirror: true, anchor: [350, 760] },
  { id: 'right-arm', d: capsule(172, 262, 132, 560, 26), anchor: [150, 420] },
  { id: 'left-arm', d: capsule(172, 262, 132, 560, 26), mirror: true, anchor: [450, 420] },
  { id: 'neck', d: `M274 160 L326 160 L326 226 L274 226 Z`, anchor: [326, 200] },
  { id: 'chest-right', d: chestRight, anchor: [230, 300] },
  { id: 'chest-left', d: chestRight, mirror: true, anchor: [370, 300] },
  {
    id: 'abdomen',
    d: `M198 400 L402 400 L398 520 Q394 566 356 576 L244 576 Q206 566 202 520 Z`,
    anchor: [300, 530],
  },
  { id: 'head', d: ellipse(CX, 104, 64, 78), anchor: [358, 130] },
  { id: 'lungs-right', d: lung, organ: true, anchor: [236, 320] },
  { id: 'lungs-left', d: lung, organ: true, mirror: true, anchor: [366, 300] },
  {
    id: 'stomach',
    d: 'M330 410 C 384 400, 394 444, 374 474 C 354 504, 300 504, 282 482 C 270 466, 288 452, 308 460 C 330 466, 342 440, 330 410 Z',
    organ: true,
    anchor: [372, 455],
  },
  { id: 'brain', d: ellipse(CX, 76, 46, 34), organ: true, anchor: [300, 60] },
];

/** Heart is drawn separately (rotated shape, on top of the lungs). */
const HEART_TRANSFORM = 'translate(322 346) rotate(-14) scale(1.7)';
const HEART_ANCHOR: [number, number] = [326, 346];

const anchorOf = (id: AnatomyRegion): [number, number] =>
  id === 'heart' ? HEART_ANCHOR : (REGIONS.find((r) => r.id === id)?.anchor ?? [CX, 500]);

const PULSE_PERIOD = 36;

export const AnatomyFigure: React.FC<AnatomyFigureProps> = ({
  width,
  height,
  highlight = [],
  labels = [],
  beats = [],
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const vbW = FIG_W + LABEL_PAD * 2;
  const scale = Math.min(width / vbW, height / FIG_H);
  const px = (n: number): number => n / scale; // screen px → figure units

  // States: base + each beat. Base highlight fades in after the body has entered.
  const sorted = [...beats].sort((a, b) => a.at - b.at);
  const weights = beatWeights(frame, sorted.map((b) => b.at));
  const baseIn = easeAt(frame, startFrame + 16, 18);
  weights[0] *= baseIn;
  const hiStates = [highlight, ...sorted.map((b) => b.highlight)];
  const labelStates = [labels, ...sorted.map((b) => b.labels ?? [])];

  const pulse = (wave(frame, PULSE_PERIOD) + 1) / 2;

  const regionStyle = (id: AnatomyRegion, organ: boolean, index: number) => {
    const h = membership(id, hiStates, weights);
    const base = organ ? theme.colors.muted : theme.colors.surfaceRaised;
    const fill = interpolateColors(h, [0, 1], [base, theme.colors.primary]);
    const appear = linearAt(frame, startFrame + index * 1.5, 10);
    return {
      fill,
      group: {
        opacity: appear,
        transform: `scale(${1 + h * (organ ? 0.06 : 0.015) * pulse})`,
        transformBox: 'fill-box' as const,
        transformOrigin: '50% 50%',
        filter:
          h > 0.01
            ? `drop-shadow(0 0 ${px(8 + 14 * pulse)}px ${theme.colors.primary}) drop-shadow(0 0 ${px(4)}px ${theme.colors.primary})`
            : undefined,
      },
      h,
    };
  };

  const strokeProps = (organ: boolean, h: number) => ({
    stroke: organ ? interpolateColors(h, [0, 1], [theme.colors.background, theme.colors.onAccent]) : theme.colors.border,
    strokeWidth: theme.strokeWidth,
    strokeLinejoin: theme.lineJoin,
    vectorEffect: 'non-scaling-stroke' as const,
    strokeOpacity: organ ? 0.5 + 0.5 * h : 1,
  });

  // ── Callouts: union of all labels across states, each with its own weight.
  const allLabels = new Map<string, AnatomyLabel>();
  labelStates.forEach((list) => list.forEach((l) => allLabels.set(`${l.region}|${l.text}`, l)));
  const labelWeight = (key: string): number =>
    Math.min(1, labelStates.reduce((acc, list, i) => acc + (list.some((l) => `${l.region}|${l.text}` === key) ? weights[i] : 0), 0));

  const fontSize = px(theme.fontSizes.body);
  const minGap = fontSize * 1.6;
  type Placed = { key: string; label: AnatomyLabel; side: 'left' | 'right'; anchor: [number, number]; y: number };
  const placed: Placed[] = [];
  (['left', 'right'] as const).forEach((side) => {
    const items = [...allLabels.entries()]
      .map(([key, label]) => ({ key, label, anchor: anchorOf(label.region) }))
      .filter((it) => (it.label.side ?? (it.anchor[0] < CX ? 'left' : 'right')) === side)
      .sort((a, b) => a.anchor[1] - b.anchor[1]);
    let prevY = -Infinity;
    items.forEach((it) => {
      const y = Math.max(it.anchor[1], prevY + minGap);
      prevY = y;
      placed.push({ ...it, side, y });
    });
  });

  let order = 0;
  const renderRegion = (r: RegionDef) => {
    const s = regionStyle(r.id, !!r.organ, order++);
    return (
      <g key={r.id} style={s.group}>
        <path d={r.d} transform={r.mirror ? MIRROR : undefined} fill={s.fill} {...strokeProps(!!r.organ, s.h)} />
      </g>
    );
  };

  const heartStyle = regionStyle('heart', true, REGIONS.length);

  return (
    <svg
      width={width}
      height={height}
      viewBox={`${-LABEL_PAD} 0 ${vbW} ${FIG_H}`}
      style={{
        overflow: 'visible',
        opacity: enter * (1 - exit),
        transform: `translateY(${(1 - enter) * 30}px)`,
      }}
    >
      {REGIONS.map(renderRegion)}
      <g style={heartStyle.group}>
        <path d={heart} transform={HEART_TRANSFORM} fill={heartStyle.fill} {...strokeProps(true, heartStyle.h)} />
      </g>

      {placed.map(({ key, label, side, anchor, y }) => {
        const w = labelWeight(key);
        if (w <= 0.001) return null;
        const elbowX = side === 'left' ? 70 : FIG_W - 70;
        const endX = side === 'left' ? -40 : FIG_W + 40;
        const textX = endX + (side === 'left' ? -px(16) : px(16));
        const lineT = Math.min(1, w * 1.4);
        const textO = Math.max(0, Math.min(1, (w - 0.4) / 0.6));
        return (
          <g key={key}>
            <path
              d={`M${anchor[0]} ${anchor[1]} L${elbowX} ${y} L${endX} ${y}`}
              fill="none"
              stroke={theme.colors.text}
              strokeWidth={theme.strokeWidth}
              vectorEffect="non-scaling-stroke"
              strokeLinecap={theme.lineCap}
              strokeLinejoin={theme.lineJoin}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - lineT}
            />
            <circle cx={anchor[0]} cy={anchor[1]} r={px(8)} fill={theme.colors.text} opacity={Math.min(1, w * 3)} />
            <text
              x={textX}
              y={y + fontSize * 0.35}
              textAnchor={side === 'left' ? 'end' : 'start'}
              fill={theme.colors.text}
              opacity={textO}
              style={{ fontFamily: theme.fonts.heading, fontSize, fontWeight: theme.fontWeights.semibold }}
            >
              {label.text}
            </text>
          </g>
        );
      })}
    </svg>
  );
};

export default AnatomyFigure;
