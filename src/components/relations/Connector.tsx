import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import {
  angleAt,
  measure,
  mixHex,
  offsetPolyline,
  pointAt,
  readableAngle,
  shapePoints,
  sketchify,
  slicePath,
  toPathD,
  toneColor,
  withAlpha,
  type ConnectorShape,
  type ElbowRoute,
  type Pt,
  type Tone,
} from './geometry';
import { ArrowHead, DOT_RADIUS, HEAD_LENGTH, headInset, type HeadKind } from './heads';
import { LinkLabel } from './LinkLabel';

export const manifest: ComponentManifest = {
  name: 'connector',
  group: 'relation',
  oneLine: 'Arrow that draws itself from A to B',
  useWhen:
    'A causes, feeds, sends to or leads to B; show flow with a travelling packet; two-way links with startHead + endHead; self-loop with shape loop',
  notIf:
    'ordered numbered steps → step-node; grouping items → group-bracket; pointing at part of a picture → callout-label; one-to-many → branch-connector; constant stream → flow-line',
  slots: ['from{x,y}', 'to{x,y}', 'label?'],
  options: {
    shape: ['straight', 'curve', 'elbow', 's-curve', 'arc-over', 'loop', 'spiral-in', 'zigzag', 'wavy', 'step'],
    style: ['solid', 'dashed', 'dotted', 'sketchy', 'double', 'thick-taper', 'gradient', 'glow'],
    endHead: ['barbed', 'arrow', 'triangle', 'circle', 'diamond', 'bar', 'none'],
    startHead: ['none', 'arrow', 'triangle', 'barbed', 'circle', 'diamond', 'bar'],
    packet: ['none', 'one', 'stream'],
    tone: ['primary', 'secondary', 'positive', 'negative', 'neutral', 'muted'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 1,
  recall: true,
};

export type ConnectorStyle =
  | 'solid'
  | 'dashed'
  | 'dotted'
  | 'sketchy'
  | 'double'
  | 'thick-taper'
  | 'gradient'
  | 'glow';
/** `dot` is the legacy name for `circle`. */
export type ConnectorHead = HeadKind | 'dot';

export interface PacketOptions {
  /** Packets on the path at once. Default 1. */
  count?: number;
  /** Frames for one trip from start to end. Default 45. */
  periodFrames?: number;
  tone?: Tone;
}

export interface ConnectorProps extends LifecycleProps {
  from: Pt;
  to: Pt;
  shape?: ConnectorShape;
  style?: ConnectorStyle;
  /** Head at the `to` end. Default `barbed` (filled, notched). Same as `endHead`. */
  head?: ConnectorHead;
  /** Head at the `to` end (wins over `head`). */
  endHead?: ConnectorHead;
  /** Head at the `from` end — set both for a two-way ↔ arrow. */
  startHead?: ConnectorHead;
  /** Legacy: plain dot at the start of the line. */
  tail?: 'dot' | 'none';
  /** Head size multiplier. Defaults to a larger head for `double` and `thick-taper`. */
  headSize?: number;
  tone?: Tone;
  /** `gradient` style: colour at the `to` end (the line starts in `tone`). Default secondary. */
  toneTo?: Tone;
  /** Curve: sideways bulge as a fraction of the distance (negative bends the other way). Arc-over: arc height. */
  bend?: number;
  /** Elbow / s-curve / step: axis order. hvh = Z-shape through the horizontal midpoint. */
  route?: ElbowRoute;
  /** Zigzag / wavy: sideways swing in px. */
  amplitude?: number;
  /** Zigzag / wavy: length of one wave in px. */
  wavelength?: number;
  /** Spiral-in: turns before reaching `to`. */
  turns?: number;
  /** Step: number of stairs. */
  steps?: number;
  /** Loop: how far the self-loop sticks out in px. */
  loopSize?: number;
  /** Frames the line takes to draw on (fixed — not stretched by scene length). */
  drawFrames?: number;
  /** Travelling glowing token(s) along the path, starting once the line is drawn. */
  packet?: boolean | PacketOptions;
  /** Short pill at the midpoint, e.g. "converts to". */
  label?: string;
  /** Rotate the label to follow the line at its midpoint. */
  labelAlongLine?: boolean;
  labelTone?: Tone;
  /** Seed for the sketchy wobble (deterministic). */
  seed?: number;
  /** Size of the positioned layer. Defaults to the composition size. */
  width?: number;
  height?: number;
}

const SW = (): number => theme.strokeWidth;
const deg = (rad: number): number => (rad * 180) / Math.PI;
const normHead = (h: ConnectorHead): HeadKind => (h === 'dot' ? 'circle' : h);

/** Packet trip easing: glides out, cruises, glides in. Monotonic. */
const glide = (t: number): number => t - (Math.sin(2 * Math.PI * t) / (2 * Math.PI)) * 0.7;

/**
 * Arrow between two absolute points, drawn on with easing. Heads pop in (start
 * head first, end head when the draw completes), then optional packets glide
 * along the path and the label pops at the midpoint.
 */
export const Connector: React.FC<ConnectorProps> = ({
  from,
  to,
  shape = 'straight',
  style = 'solid',
  head = 'barbed',
  endHead,
  startHead,
  tail = 'none',
  headSize,
  tone = 'primary',
  toneTo = 'secondary',
  bend,
  route,
  amplitude,
  wavelength,
  turns,
  steps,
  loopSize,
  drawFrames = 24,
  packet = false,
  label,
  labelAlongLine = false,
  labelTone,
  seed = 7,
  width,
  height,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps, width: vw, height: vh } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const color = toneColor(tone);
  const endColor = style === 'gradient' ? toneColor(toneTo) : color;
  const base = shapePoints(from, to, shape, { bend, route, amplitude, wavelength, turns, steps, loopSize });
  const path = measure(style === 'sketchy' ? sketchify(base, seed) : base);
  // Sketchy gets a second, fainter pass with a different wobble — the classic pen-stroke look.
  const echo = style === 'sketchy' ? measure(sketchify(base, seed + 101, 3)) : null;

  const endKind = normHead(endHead ?? head);
  const startKind = normHead(startHead ?? 'none');
  const hs = headSize ?? (style === 'thick-taper' ? 1.7 : style === 'double' ? 1.3 : 1);
  const wide = style === 'double' || style === 'thick-taper';
  const insetOf = (kind: HeadKind): number =>
    wide && kind === 'arrow' ? HEAD_LENGTH() * 0.45 * hs : wide && kind === 'bar' ? SW() / 2 : headInset(kind, hs);

  // The visible line stops short of each tip so the head's point lands exactly on the target.
  const lineStart = Math.min(path.length / 2, insetOf(startKind));
  const lineEnd = Math.max(path.length / 2, path.length - insetOf(endKind));

  const draw = easeAt(frame, startFrame, drawFrames);
  const drawEnd = startFrame + drawFrames;
  const drawnTo = lineStart + (lineEnd - lineStart) * draw;
  const visible = slicePath(path, lineStart, drawnTo);
  const visibleD = toPathD(visible);

  // Heads: the start head pops with the line, the end head when the draw completes.
  const headP = progressAt(frame, fps, drawEnd - 4, 'snappy');
  const tailP = progressAt(frame, fps, startFrame, 'snappy');
  const endDeg = deg(angleAt(path, path.length, HEAD_LENGTH() * 0.8));
  const startDeg = deg(angleAt(path, 0, HEAD_LENGTH() * 0.8)) + 180;

  // Dashes march slowly once drawn so a dashed link still feels "live".
  const dash = SW() * 3;
  const march = frame > drawEnd ? -(frame - drawEnd) * 0.8 : 0;

  // Packets
  const packetOpts: PacketOptions | null = packet === true ? {} : packet === false ? null : packet;
  const packetStart = drawEnd + 2;
  const packets: { p: Pt; trail: Pt[]; alpha: number }[] = [];
  if (packetOpts && frame >= packetStart && path.length > 0) {
    const count = Math.max(1, packetOpts.count ?? 1);
    const period = Math.max(10, packetOpts.periodFrames ?? 45);
    const fadeIn = easeAt(frame, packetStart, 8);
    for (let k = 0; k < count; k++) {
      const elapsed = (frame - packetStart) / period;
      // Packet k rides k/count of a trip ahead, but only appears once it wraps
      // back to the start — so packets always enter from the source end.
      if (k > 0 && elapsed < (count - k) / count) continue;
      const raw01 = elapsed + k / count;
      const phase = raw01 - Math.floor(raw01);
      const t = glide(phase);
      const d = lineEnd * t;
      const trail: Pt[] = [];
      for (let j = 1; j <= 5; j++) trail.push(pointAt(path, Math.max(0, d - j * 9 * Math.sin(Math.PI * phase))));
      const edgeFade = Math.min(1, phase / 0.08, (1 - phase) / 0.1);
      packets.push({ p: pointAt(path, d), trail, alpha: edgeFade * fadeIn });
    }
  }
  const packetColor = toneColor(packetOpts?.tone ?? tone);

  const mid = pointAt(path, path.length / 2);
  const midDeg = readableAngle(deg(angleAt(path, path.length / 2, 20)));

  const W = width ?? vw;
  const H = height ?? vh;

  if (frame < startFrame) return null;

  const stroke = { fill: 'none', strokeLinecap: theme.lineCap, strokeLinejoin: theme.lineJoin } as const;

  // ── Line body, per style ──
  let body: React.ReactNode;
  switch (style) {
    case 'double': {
      const off = SW() * 1.25;
      body = (
        <>
          <path d={toPathD(offsetPolyline(visible, off))} {...stroke} stroke={color} strokeWidth={SW()} />
          <path d={toPathD(offsetPolyline(visible, -off))} {...stroke} stroke={color} strokeWidth={SW()} />
        </>
      );
      break;
    }
    case 'thick-taper': {
      // Filled wedge: wide at the tail, narrowing towards the head.
      const m = measure(visible);
      const span = Math.max(1, lineEnd - lineStart);
      const half = (i: number): number => (SW() * 5 + (SW() * 1.25 - SW() * 5) * (m.cum[i] / span)) / 2;
      const left = offsetPolyline(visible, half);
      const right = offsetPolyline(visible, (i) => -half(i)).reverse();
      body = (
        <path
          d={`${toPathD([...left, ...right])} Z`}
          fill={color}
          stroke={color}
          strokeWidth={SW() / 2}
          strokeLinejoin={theme.lineJoin}
        />
      );
      break;
    }
    case 'gradient': {
      // A true along-the-path gradient: short chunks, each one step further from `tone` to `toneTo`.
      const chunks = Math.max(8, Math.ceil(path.length / (SW() * 5)));
      const size = (lineEnd - lineStart) / chunks;
      const parts: React.ReactNode[] = [];
      for (let k = 0; k < chunks; k++) {
        const a = lineStart + k * size;
        if (a >= drawnTo) break;
        const b = Math.min(drawnTo, a + size);
        parts.push(
          <path
            key={k}
            d={toPathD(slicePath(path, a, b))}
            {...stroke}
            stroke={mixHex(color, endColor, (k + 0.5) / chunks)}
            strokeWidth={SW()}
          />,
        );
      }
      body = parts;
      break;
    }
    case 'glow': {
      body = (
        <>
          <path d={visibleD} {...stroke} stroke={color} strokeWidth={SW() * 4.5} opacity={0.45} style={{ filter: `blur(${SW() * 2.5}px)` }} />
          <path d={visibleD} {...stroke} stroke={color} strokeWidth={SW() * 2} style={{ filter: `blur(${SW() * 0.75}px)` }} />
          <path d={visibleD} {...stroke} stroke={mixHex(color, theme.colors.onAccent, 0.7)} strokeWidth={SW() * 0.75} />
        </>
      );
      break;
    }
    default: {
      const dashed = style === 'dashed';
      const dotted = style === 'dotted';
      body = (
        <path
          d={visibleD}
          {...stroke}
          stroke={color}
          strokeWidth={dotted ? SW() * 1.25 : SW()}
          strokeDasharray={dashed ? `${dash} ${dash}` : dotted ? `0.01 ${SW() * 2.75}` : undefined}
          strokeDashoffset={dashed || dotted ? march : undefined}
        />
      );
    }
  }

  const headColor = style === 'glow' ? mixHex(color, theme.colors.onAccent, 0.35) : endColor;
  const startHeadColor = style === 'glow' ? headColor : color;
  const headGlow = style === 'glow' ? { filter: `drop-shadow(0 0 ${SW() * 2}px ${color})` } : undefined;

  return (
    <div
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: W,
        height: H,
        pointerEvents: 'none',
        opacity: 1 - exit,
      }}
    >
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', overflow: 'visible' }}>
        {/* Soft under-glow of the line for depth on the dark canvas */}
        {style !== 'glow' && style !== 'thick-taper' && (
          <path d={visibleD} {...stroke} stroke={withAlpha(color, 0.18)} strokeWidth={SW() * (style === 'double' ? 5 : 3)} />
        )}
        {body}

        {echo && (
          <path
            d={toPathD(
              slicePath(
                echo,
                Math.min(echo.length / 2, insetOf(startKind)),
                Math.min(echo.length / 2, insetOf(startKind)) +
                  (Math.max(echo.length / 2, echo.length - insetOf(endKind)) - Math.min(echo.length / 2, insetOf(startKind))) * draw,
              ),
            )}
            {...stroke}
            stroke={color}
            strokeWidth={SW()}
            opacity={0.4}
          />
        )}

        {tail === 'dot' && startKind === 'none' && <circle cx={from.x} cy={from.y} r={DOT_RADIUS() * tailP} fill={color} />}

        <g style={headGlow}>
          <ArrowHead kind={startKind} x={from.x} y={from.y} angle={startDeg} color={startHeadColor} pop={tailP} size={hs} />
          <ArrowHead kind={endKind} x={to.x} y={to.y} angle={endDeg} color={headColor} pop={headP} size={hs} />
        </g>

        {packets.map(({ p, trail, alpha }, i) => (
          <g key={i} opacity={alpha}>
            {trail.map((tp, j) => (
              <circle key={j} cx={tp.x} cy={tp.y} r={SW() * (1.6 - j * 0.22)} fill={packetColor} opacity={0.5 - j * 0.09} />
            ))}
            <circle cx={p.x} cy={p.y} r={SW() * 4.5} fill={withAlpha(packetColor, 0.22)} />
            <circle
              cx={p.x}
              cy={p.y}
              r={SW() * 2.4}
              fill={packetColor}
              style={{ filter: `drop-shadow(0 0 ${theme.space(1.5)}px ${packetColor})` }}
            />
            <circle cx={p.x} cy={p.y} r={SW()} fill={theme.colors.onAccent} />
          </g>
        ))}
      </svg>

      {label && (
        <LinkLabel
          text={label}
          x={mid.x}
          y={mid.y}
          rotation={labelAlongLine ? midDeg : 0}
          tone={labelTone ?? tone}
          startFrame={drawEnd - 2}
          exitFrame={exitFrame}
        />
      )}
    </div>
  );
};

export default Connector;
