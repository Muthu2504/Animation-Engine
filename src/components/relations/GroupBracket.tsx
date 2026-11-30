import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import {
  easeOutCubic,
  measure,
  quadPoints,
  roundedPolyline,
  slicePath,
  toPathD,
  toneColor,
  withAlpha,
  type Pt,
  type Tone,
} from './geometry';

export const manifest: ComponentManifest = {
  name: 'group-bracket',
  group: 'relation',
  oneLine: 'Brace, dashed box or tint that groups items',
  useWhen: '"these belong together": items that share a category, a stage or a system',
  notIf: 'one item needs attention → spotlight or pulse-ring; a flow between items → connector',
  slots: ['x', 'y', 'width', 'height', 'label?'],
  options: {
    style: ['brace', 'dashed-box', 'tint'],
    side: ['left', 'right', 'top', 'bottom'],
    tone: ['primary', 'secondary', 'positive', 'negative', 'neutral'],
  },
  stagings: ['build-up', 'all-at-once', 'focus-and-fade'],
  cost: 1,
  recall: true,
};

export type BracketStyle = 'brace' | 'dashed-box' | 'tint';
export type BracketSide = 'left' | 'right' | 'top' | 'bottom';

export interface GroupBracketProps extends LifecycleProps {
  /** Bounding box of the grouped items, in px of the positioned parent. */
  x: number;
  y: number;
  width: number;
  height: number;
  style?: BracketStyle;
  /** Brace only: which side of the items the brace sits on. */
  side?: BracketSide;
  label?: string;
  tone?: Tone;
  /** Space between the items' box and the bracket. Default space(3). */
  padding?: number;
  /** Frames the bracket takes to draw on. */
  drawFrames?: number;
}

const BRACE_DEPTH = theme.space(4);

/** Curly brace from p1 to p2, bulging toward unit normal n. Two halves meeting at the tip. */
const bracePaths = (p1: Pt, p2: Pt, n: Pt, depth: number): [Pt[], Pt[]] => {
  const L = Math.hypot(p2.x - p1.x, p2.y - p1.y);
  const u = { x: (p2.x - p1.x) / L, y: (p2.y - p1.y) / L };
  const q = 0.6;
  const at = (s: number, off: number): Pt => ({ x: p1.x + u.x * s + n.x * off, y: p1.y + u.y * s + n.y * off });
  const tip = at(L / 2, depth);
  const half = (start: Pt, c1: Pt, m: Pt): Pt[] => {
    const c2 = { x: 2 * m.x - c1.x, y: 2 * m.y - c1.y };
    return [...quadPoints(start, c1, m, 24), ...quadPoints(m, c2, tip, 24).slice(1)];
  };
  const a = half(p1, at(0, q * depth), at(L * 0.25, (1 - q) * depth));
  const b = half(p2, at(L, q * depth), at(L * 0.75, (1 - q) * depth));
  return [a, b];
};

/** Clockwise rounded rectangle starting at the top-left corner's end. */
const roundedRectPoints = (x: number, y: number, w: number, h: number, r: number): Pt[] =>
  roundedPolyline(
    [
      { x: x + w / 2, y },
      { x: x + w, y },
      { x: x + w, y: y + h },
      { x, y: y + h },
      { x, y },
      { x: x + w / 2, y },
    ],
    r,
  );

/**
 * Groups items with a curly brace, a dashed outline or a soft tint. Draws on
 * with easing, then the group label pops in.
 */
export const GroupBracket: React.FC<GroupBracketProps> = ({
  x,
  y,
  width,
  height,
  style = 'brace',
  side = 'right',
  label,
  tone = 'primary',
  padding = theme.space(3),
  drawFrames = 22,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const color = toneColor(tone);
  const draw = easeAt(frame, startFrame, drawFrames);
  const labelP = progressAt(frame, fps, startFrame + drawFrames - 6, 'snappy');

  if (frame < startFrame) return null;

  const labelText = (extra: React.CSSProperties): React.ReactNode =>
    label ? (
      <div
        style={{
          position: 'absolute',
          fontFamily: theme.fonts.body,
          fontSize: theme.fontSizes.label,
          fontWeight: theme.fontWeights.semibold,
          letterSpacing: theme.letterSpacing.normal,
          color,
          whiteSpace: 'nowrap',
          opacity: Math.min(1, labelP * 1.5),
          ...extra,
        }}
      >
        {label}
      </div>
    ) : null;

  const wrapper = (children: React.ReactNode) => (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, opacity: 1 - exit, pointerEvents: 'none' }}>
      {children}
    </div>
  );

  // ── Tint ──────────────────────────────────────────────────────────────
  if (style === 'tint') {
    const bx = x - padding;
    const by = y - padding;
    const bw = width + padding * 2;
    const bh = height + padding * 2;
    const p = easeOutCubic(linearAt(frame, startFrame, drawFrames));
    return wrapper(
      <>
        <div
          style={{
            position: 'absolute',
            left: bx,
            top: by,
            width: bw,
            height: bh,
            borderRadius: theme.radius * 2,
            background: withAlpha(color, 0.12),
            border: `${theme.strokeWidth / 2}px solid ${withAlpha(color, 0.45)}`,
            boxSizing: 'border-box',
            clipPath: `inset(0 ${(1 - p) * 100}% 0 0 round ${theme.radius * 2}px)`,
          }}
        />
        {labelText({
          left: bx + theme.space(2.5),
          top: by - theme.fontSizes.label * 1.6,
          transform: `translateY(${(1 - labelP) * 12}px)`,
        })}
      </>,
    );
  }

  // ── Dashed box ────────────────────────────────────────────────────────
  if (style === 'dashed-box') {
    const bx = x - padding;
    const by = y - padding;
    const bw = width + padding * 2;
    const bh = height + padding * 2;
    const path = measure(roundedRectPoints(bx, by, bw, bh, theme.radius * 2));
    // Draw both ways from the top-centre so the outline closes at the bottom.
    const half = (path.length / 2) * draw;
    const right = slicePath(path, 0, half);
    const left = slicePath(path, path.length - half, path.length);
    const dash = theme.strokeWidth * 3;
    const march = frame > startFrame + drawFrames ? -(frame - startFrame - drawFrames) * 0.6 : 0;
    const pillH = theme.fontSizes.label + theme.space(2);
    return wrapper(
      <>
        <svg
          width={1}
          height={1}
          style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}
        >
          {[right, left.slice().reverse()].map((pts, i) => (
            <path
              key={i}
              d={toPathD(pts)}
              fill="none"
              stroke={color}
              strokeWidth={theme.strokeWidth}
              strokeLinecap={theme.lineCap}
              strokeDasharray={`${dash} ${dash}`}
              strokeDashoffset={march}
            />
          ))}
        </svg>
        {label && (
          <div
            style={{
              position: 'absolute',
              left: bx + theme.space(3),
              top: by - pillH / 2,
              height: pillH,
              display: 'flex',
              alignItems: 'center',
              padding: `0 ${theme.space(1.5)}px`,
              background: theme.colors.background,
              fontFamily: theme.fonts.body,
              fontSize: theme.fontSizes.label,
              fontWeight: theme.fontWeights.semibold,
              color,
              whiteSpace: 'nowrap',
              opacity: Math.min(1, labelP * 1.5),
              transform: `translateY(${(1 - labelP) * 10}px)`,
            }}
          >
            {label}
          </div>
        )}
      </>,
    );
  }

  // ── Brace ─────────────────────────────────────────────────────────────
  let p1: Pt;
  let p2: Pt;
  let n: Pt;
  switch (side) {
    case 'left':
      p1 = { x: x - padding, y };
      p2 = { x: x - padding, y: y + height };
      n = { x: -1, y: 0 };
      break;
    case 'top':
      p1 = { x, y: y - padding };
      p2 = { x: x + width, y: y - padding };
      n = { x: 0, y: -1 };
      break;
    case 'bottom':
      p1 = { x, y: y + height + padding };
      p2 = { x: x + width, y: y + height + padding };
      n = { x: 0, y: 1 };
      break;
    case 'right':
    default:
      p1 = { x: x + width + padding, y };
      p2 = { x: x + width + padding, y: y + height };
      n = { x: 1, y: 0 };
      break;
  }
  const [a, b] = bracePaths(p1, p2, n, BRACE_DEPTH).map(measure);
  const tip = a.pts[a.pts.length - 1];
  const gap = theme.space(2);
  const lx = tip.x + n.x * gap;
  const ly = tip.y + n.y * gap;
  const slide = (1 - labelP) * 16;
  const labelPos: React.CSSProperties =
    side === 'right'
      ? { left: lx, top: ly, transform: `translate(${-slide}px, -50%)` }
      : side === 'left'
        ? { left: lx, top: ly, transform: `translate(calc(-100% + ${slide}px), -50%)` }
        : side === 'top'
          ? { left: lx, top: ly, transform: `translate(-50%, calc(-100% + ${slide}px))` }
          : { left: lx, top: ly, transform: `translate(-50%, ${-slide}px)` };

  return wrapper(
    <>
      <svg width={1} height={1} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        {[a, b].map((path, i) => (
          <path
            key={i}
            d={toPathD(slicePath(path, 0, path.length * draw))}
            fill="none"
            stroke={color}
            strokeWidth={theme.strokeWidth}
            strokeLinecap={theme.lineCap}
            strokeLinejoin={theme.lineJoin}
          />
        ))}
      </svg>
      {labelText(labelPos)}
    </>,
  );
};

export default GroupBracket;
