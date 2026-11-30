import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import {
  angleAt,
  cubicPoints,
  densify,
  measure,
  pointAt,
  roundedPolyline,
  slicePath,
  toPathD,
  toneColor,
  withAlpha,
  type MeasuredPath,
  type Pt,
  type Tone,
} from './geometry';
import { ArrowHead, HEAD_LENGTH, headInset, type HeadKind } from './heads';

export const manifest: ComponentManifest = {
  name: 'branch-connector',
  group: 'relation',
  oneLine: 'One trunk that fans out to many, or many that join into one',
  useWhen: 'one source feeds several targets (fan-out) or several inputs combine into one result (fan-in)',
  notIf: 'a single A → B link → connector; a full hierarchy with levels → tree diagram',
  slots: ['hub{x,y}', 'ends[{x,y}]'],
  options: {
    mode: ['fan-out', 'fan-in'],
    style: ['tree', 'bus', 'radial', 'curved-fan'],
    head: ['barbed', 'arrow', 'triangle', 'circle', 'diamond', 'bar', 'none'],
    packet: ['none', 'per-branch'],
    lineStyle: ['solid', 'dashed'],
    tone: ['primary', 'secondary', 'positive', 'negative', 'neutral', 'muted'],
  },
  stagings: ['all-at-once', 'build-up'],
  cost: 2,
  recall: true,
};

export type BranchStyle = 'tree' | 'bus' | 'radial' | 'curved-fan';

export interface BranchConnectorProps extends LifecycleProps {
  /** The single end: the source of a fan-out, or the result of a fan-in. */
  hub: Pt;
  /** The many ends, in the order their branches should draw. */
  ends: Pt[];
  mode?: 'fan-out' | 'fan-in';
  style?: BranchStyle;
  /** Main direction of travel. `auto` picks from where the ends sit relative to the hub. */
  orientation?: 'auto' | 'horizontal' | 'vertical';
  /** Where the shared trunk ends, as a fraction of the hub → ends distance. */
  trunk?: number;
  head?: HeadKind;
  tone?: Tone;
  /** Per-branch tone override (the trunk keeps `tone`). */
  branchTones?: Tone[];
  lineStyle?: 'solid' | 'dashed';
  /** A glowing token travels each whole route once everything is drawn. */
  packet?: boolean;
  /** Frames one packet trip takes. */
  packetPeriod?: number;
  /** Frames between branch starts. */
  stagger?: number;
  /** Frames each branch takes to draw (fixed). */
  drawFrames?: number;
  width?: number;
  height?: number;
}

const SW = (): number => theme.strokeWidth;
const TRUNK_FRAMES = 10;
const RAIL_FRAMES = 8;
const deg = (rad: number): number => (rad * 180) / Math.PI;
const reversed = (pts: Pt[]): Pt[] => [...pts].reverse();

const DEFAULT_TRUNK: Record<BranchStyle, number> = { tree: 0.5, bus: 0.5, radial: 0.3, 'curved-fan': 0.25 };

/**
 * Fan-out / fan-in with a shared trunk. Fan-out draws trunk → branches (staggered);
 * fan-in draws branches (staggered) → trunk, with one head at the hub.
 */
export const BranchConnector: React.FC<BranchConnectorProps> = ({
  hub,
  ends,
  mode = 'fan-out',
  style = 'tree',
  orientation = 'auto',
  trunk,
  head = 'barbed',
  tone = 'primary',
  branchTones,
  lineStyle = 'solid',
  packet = false,
  packetPeriod = 50,
  stagger = durations.stagger,
  drawFrames = 16,
  width,
  height,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: vw, height: vh } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (frame < startFrame || ends.length === 0) return null;

  const fanOut = mode === 'fan-out';
  const n = ends.length;
  const meanX = ends.reduce((s, e) => s + e.x, 0) / n;
  const meanY = ends.reduce((s, e) => s + e.y, 0) / n;
  const horizontal =
    orientation === 'auto' ? Math.abs(meanX - hub.x) >= Math.abs(meanY - hub.y) : orientation === 'horizontal';

  // Work in (u, v): u runs along the main direction, v across it.
  const toUV = (p: Pt): Pt => (horizontal ? p : { x: p.y, y: p.x });
  const fromUV = toUV;
  const h = toUV(hub);
  const es = ends.map(toUV);
  const meanU = es.reduce((s, e) => s + e.x, 0) / n;
  const frac = trunk ?? DEFAULT_TRUNK[style];
  const J: Pt = { x: h.x + (meanU - h.x) * frac, y: h.y };

  const trunkPts = densify([h, J]).map(fromUV);
  const branchPts = es.map((e): Pt[] => {
    switch (style) {
      case 'tree':
        return roundedPolyline([J, { x: J.x, y: e.y }, e], theme.radius * 2).map(fromUV);
      case 'bus':
        return densify([{ x: J.x, y: e.y }, e]).map(fromUV);
      case 'radial':
        return densify([J, e]).map(fromUV);
      case 'curved-fan': {
        const du = e.x - J.x;
        return cubicPoints(J, { x: J.x + du * 0.55, y: J.y }, { x: e.x - du * 0.55, y: e.y }, e, 60).map(fromUV);
      }
    }
  });

  const color = toneColor(tone);
  const branchColor = (i: number): string => (branchTones?.[i] ? toneColor(branchTones[i]) : color);
  const inset = headInset(head);

  // ── Timeline ──
  const hasRail = style === 'bus';
  const branchesSpan = (n - 1) * stagger + drawFrames;
  const trunkAt = fanOut ? startFrame : startFrame + branchesSpan + (hasRail ? RAIL_FRAMES : 0) - 4;
  const railAt = fanOut ? startFrame + TRUNK_FRAMES - 2 : startFrame + branchesSpan - 4;
  const branchAt = (i: number): number =>
    fanOut ? startFrame + TRUNK_FRAMES - 2 + (hasRail ? RAIL_FRAMES - 2 : 0) + i * stagger : startFrame + i * stagger;
  const allDone = fanOut ? branchAt(n - 1) + drawFrames : trunkAt + TRUNK_FRAMES;

  const dash = lineStyle === 'dashed' ? `${SW() * 3} ${SW() * 3}` : undefined;
  const stroke = { fill: 'none', strokeLinecap: theme.lineCap, strokeLinejoin: theme.lineJoin } as const;
  const drawn = (path: MeasuredPath, p: number, endInset: number): string =>
    toPathD(slicePath(path, 0, Math.max(0, path.length - endInset) * p));

  // Trunk (hub → junction for fan-out; junction → hub for fan-in, where it carries the head).
  const trunkPath = measure(fanOut ? trunkPts : reversed(trunkPts));
  const trunkP = easeAt(frame, trunkAt, TRUNK_FRAMES);

  // Bus rail grows outwards from the junction.
  const vs = es.map((e) => e.y);
  const railP = easeAt(frame, railAt, RAIL_FRAMES);
  const railA = fromUV({ x: J.x, y: J.y + (Math.min(...vs, J.y) - J.y) * railP });
  const railB = fromUV({ x: J.x, y: J.y + (Math.max(...vs, J.y) - J.y) * railP });

  const nodes: React.ReactNode[] = [];
  const heads: React.ReactNode[] = [];
  const packets: React.ReactNode[] = [];

  branchPts.forEach((pts, i) => {
    const path = measure(fanOut ? pts : reversed(pts));
    const at = branchAt(i);
    const p = easeAt(frame, at, drawFrames);
    const c = branchColor(i);
    if (p > 0) {
      const d = drawn(path, p, fanOut ? inset : 0);
      nodes.push(
        <g key={`b${i}`}>
          <path d={d} {...stroke} stroke={withAlpha(c, 0.18)} strokeWidth={SW() * 3} />
          <path d={d} {...stroke} stroke={c} strokeWidth={SW()} strokeDasharray={dash} />
        </g>,
      );
    }
    if (fanOut) {
      heads.push(
        <ArrowHead
          key={`h${i}`}
          kind={head}
          x={ends[i].x}
          y={ends[i].y}
          angle={deg(angleAt(path, path.length, HEAD_LENGTH() * 0.8))}
          color={c}
          pop={progressAt(frame, fps, at + drawFrames - 4, 'snappy')}
        />,
      );
    }
    if (style === 'bus') {
      const tap = fromUV({ x: J.x, y: es[i].y });
      const tapP = progressAt(frame, fps, fanOut ? at : at + drawFrames - 4, 'snappy');
      if (frame >= (fanOut ? at : at + drawFrames - 4)) {
        heads.push(<circle key={`t${i}`} cx={tap.x} cy={tap.y} r={SW() * 1.75 * tapP} fill={c} />);
      }
    }

    if (packet && frame >= allDone + 2) {
      // Whole route for this branch, always travelling in the direction of the arrows.
      const viaRail = style === 'bus' ? [fromUV({ x: J.x, y: es[i].y })] : [];
      const outward = [...trunkPts, ...viaRail, ...pts];
      const route = measure(fanOut ? outward : reversed(outward));
      const elapsed = (frame - (allDone + 2)) / Math.max(10, packetPeriod) - i / n;
      if (elapsed >= 0) {
        const phase = elapsed - Math.floor(elapsed);
        const eased = phase - (Math.sin(2 * Math.PI * phase) / (2 * Math.PI)) * 0.7;
        const pos = pointAt(route, (route.length - inset) * eased);
        const a = Math.min(1, phase / 0.08, (1 - phase) / 0.1);
        packets.push(
          <g key={`p${i}`} opacity={a}>
            <circle cx={pos.x} cy={pos.y} r={SW() * 4.5} fill={withAlpha(c, 0.22)} />
            <circle cx={pos.x} cy={pos.y} r={SW() * 2.4} fill={c} style={{ filter: `drop-shadow(0 0 ${theme.space(1.5)}px ${c})` }} />
            <circle cx={pos.x} cy={pos.y} r={SW()} fill={theme.colors.onAccent} />
          </g>,
        );
      }
    }
  });

  const junction = fromUV(J);
  const hubP = progressAt(frame, fps, fanOut ? trunkAt + TRUNK_FRAMES - 4 : trunkAt - 2, 'snappy');
  const showHubDot = style === 'radial' && frame >= (fanOut ? trunkAt + TRUNK_FRAMES - 4 : trunkAt - 2);
  const trunkD = drawn(trunkPath, trunkP, fanOut ? 0 : inset);
  const W = width ?? vw;
  const H = height ?? vh;

  return (
    <svg
      width={W}
      height={H}
      viewBox={`0 0 ${W} ${H}`}
      style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible', pointerEvents: 'none', opacity: 1 - exit }}
    >
      {nodes}
      {hasRail && railP > 0 && (
        <path d={toPathD([railA, railB])} {...stroke} stroke={color} strokeWidth={SW() * 2} />
      )}
      {trunkP > 0 && (
        <>
          <path d={trunkD} {...stroke} stroke={withAlpha(color, 0.18)} strokeWidth={SW() * 3} />
          <path d={trunkD} {...stroke} stroke={color} strokeWidth={SW()} strokeDasharray={dash} />
        </>
      )}
      {showHubDot && <circle cx={junction.x} cy={junction.y} r={SW() * 2.25 * hubP} fill={color} />}
      {heads}
      {!fanOut && (
        <ArrowHead
          kind={head}
          x={hub.x}
          y={hub.y}
          angle={deg(angleAt(trunkPath, trunkPath.length, HEAD_LENGTH() * 0.8))}
          color={color}
          pop={progressAt(frame, fps, trunkAt + TRUNK_FRAMES - 4, 'snappy')}
        />
      )}
      {packets}
    </svg>
  );
};

export default BranchConnector;
