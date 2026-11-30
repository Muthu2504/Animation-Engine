import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import {
  angleAt,
  arcPoints,
  blockArrowD,
  clamp01,
  measure,
  slicePath,
  toPathD,
  toneColor,
  withAlpha,
  type Tone,
} from './geometry';
import { ArrowHead, HEAD_LENGTH, headInset } from './heads';

export const manifest: ComponentManifest = {
  name: 'cycle-arrows',
  group: 'relation',
  oneLine: 'Ring of curved arrows that chase each other round a centre',
  useWhen: 'a loop that repeats: water cycle, feedback loop, build–measure–learn, life cycle (2–6 stages)',
  notIf: 'a one-way sequence → step-node; a single "repeat" symbol → block-arrow circular-refresh',
  slots: ['cx', 'cy', 'labels[]?', 'centerLabel?'],
  options: {
    segments: ['2', '3', '4', '5', '6'],
    weight: ['bold', 'line'],
    motion: ['none', 'rotate', 'highlight'],
    direction: ['clockwise', 'counter-clockwise'],
    tone: ['primary', 'secondary', 'positive', 'negative', 'neutral', 'muted'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 2,
  recall: true,
};

export interface CycleArrowsProps extends LifecycleProps {
  cx: number;
  cy: number;
  radius?: number;
  /** Number of arrows, 2–6. Defaults to the number of labels, else 3. */
  segments?: number;
  /** One short label per segment, placed outside the ring. */
  labels?: string[];
  /** Short text in the middle of the ring. */
  centerLabel?: string;
  tone?: Tone;
  /** Per-segment tones (cycled). */
  tones?: Tone[];
  weight?: 'bold' | 'line';
  /** What happens after the ring is drawn: slow spin, or a highlight that travels round. */
  motion?: 'none' | 'rotate' | 'highlight';
  direction?: 'clockwise' | 'counter-clockwise';
  /** Angle (degrees, 0 = right, -90 = top) where the first segment starts. */
  startAngle?: number;
  /** Gap between neighbouring arrows in degrees. */
  gap?: number;
  /** Frames each arrow takes to draw (fixed). */
  drawFrames?: number;
  /** Frames between arrow starts. */
  stagger?: number;
  /** Frames the highlight spends on each segment. */
  highlightFrames?: number;
}

const SW = (): number => theme.strokeWidth;
const deg = (rad: number): number => (rad * 180) / Math.PI;

/**
 * Arrows draw one after another round the ring, then the ring either rests,
 * spins slowly, or passes a highlight from segment to segment.
 */
export const CycleArrows: React.FC<CycleArrowsProps> = ({
  cx,
  cy,
  radius = 220,
  segments,
  labels,
  centerLabel,
  tone = 'primary',
  tones,
  weight = 'bold',
  motion = 'none',
  direction = 'clockwise',
  startAngle = -90,
  gap,
  drawFrames = 14,
  stagger = 9,
  highlightFrames = 24,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (frame < startFrame) return null;

  const n = Math.min(6, Math.max(2, Math.round(segments ?? labels?.length ?? 3)));
  const sign = direction === 'clockwise' ? 1 : -1;
  const step = 360 / n;
  const bold = weight === 'bold';
  const thickness = Math.max(SW() * 4, radius * 0.13);
  const headLen = bold ? thickness * 1.25 : HEAD_LENGTH();
  const headWidth = thickness * 2.1;
  // Angle the head occupies, so the gap between arrows looks even.
  const headDeg = deg(headLen / radius);
  const gapDeg = gap ?? (bold ? 10 : 16);

  const allDone = startFrame + (n - 1) * stagger + drawFrames;
  const spin = motion === 'rotate' ? Math.max(0, frame - allDone) * 0.4 * easeAt(frame, allDone, 30) * sign : 0;

  const arrows: React.ReactNode[] = [];
  const labelNodes: React.ReactNode[] = [];

  for (let i = 0; i < n; i++) {
    const color = toneColor(tones?.[i % tones.length] ?? tone);
    const a0 = startAngle + sign * (i * step + gapDeg / 2) + spin;
    const a1 = startAngle + sign * ((i + 1) * step - gapDeg / 2) + spin;
    const path = measure(arcPoints(cx, cy, radius, a0, a1, 1.5));
    const at = startFrame + i * stagger;
    const p = easeAt(frame, at, drawFrames);

    // Highlight: the active segment is full strength, the rest sit back.
    let strength = 1;
    if (motion === 'highlight' && frame >= allDone) {
      const pos = ((frame - allDone) / highlightFrames) % n;
      const delta = Math.min(Math.abs(pos - i), n - Math.abs(pos - i));
      const active = clamp01(1.5 - delta * 2 + 0.5);
      strength = 0.38 + 0.62 * Math.max(active, 1 - easeAt(frame, allDone, 12));
    }

    if (p > 0) {
      if (bold) {
        const hp = Math.min(1, p * 4);
        arrows.push(
          <path
            key={i}
            d={blockArrowD(path, 0, Math.max(0.5, (path.length - headLen) * p), thickness, {
              length: headLen * hp,
              width: headWidth * hp,
            })}
            fill={color}
            stroke={color}
            strokeWidth={SW() / 2}
            strokeLinejoin={theme.lineJoin}
            opacity={strength}
            style={strength > 0.95 && motion === 'highlight' && frame >= allDone ? { filter: `drop-shadow(0 0 ${theme.space(1.5)}px ${withAlpha(color, 0.7)})` } : undefined}
          />,
        );
      } else {
        const d = toPathD(slicePath(path, 0, (path.length - headInset('triangle')) * p));
        const tip = path.pts[path.pts.length - 1];
        arrows.push(
          <g key={i} opacity={strength}>
            <path d={d} fill="none" stroke={withAlpha(color, 0.18)} strokeWidth={SW() * 3} strokeLinecap={theme.lineCap} />
            <path d={d} fill="none" stroke={color} strokeWidth={SW()} strokeLinecap={theme.lineCap} />
            <ArrowHead
              kind="triangle"
              x={tip.x}
              y={tip.y}
              angle={deg(angleAt(path, path.length, HEAD_LENGTH() * 0.8))}
              color={color}
              pop={progressAt(frame, fps, at + drawFrames - 4, 'snappy')}
            />
          </g>,
        );
      }
    }

    const text = labels?.[i];
    if (text) {
      // Label sits outside the middle of its arrow (shifted back a little to balance the head).
      const mid = ((a0 + a1 - sign * (bold ? headDeg : 0) * 0.5) / 2) * (Math.PI / 180);
      const r = radius + (bold ? headWidth / 2 : SW() * 3) + theme.space(2);
      const lp = progressAt(frame, fps, at + drawFrames - 6, 'snappy');
      labelNodes.push(
        <div
          key={i}
          style={{
            position: 'absolute',
            left: cx + Math.cos(mid) * r,
            top: cy + Math.sin(mid) * r,
            // Push the label outwards by half its own size so it never overlaps the ring.
            transform: `translate(calc(-50% + ${(Math.cos(mid) * 50).toFixed(2)}%), calc(-50% + ${(Math.sin(mid) * 50).toFixed(2)}%)) scale(${0.8 + 0.2 * lp})`,
            opacity: Math.min(1, lp * 1.5) * (0.55 + 0.45 * ((strength - 0.38) / 0.62)),
            color: theme.colors.text,
            fontFamily: theme.fonts.body,
            fontSize: theme.fontSizes.label,
            fontWeight: theme.fontWeights.semibold,
            lineHeight: theme.lineHeights.snug,
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </div>,
      );
    }
  }

  const centerP = progressAt(frame, fps, startFrame + 4, 'snappy');
  const box = radius * 2 + headWidth * 2;

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, pointerEvents: 'none', opacity: 1 - exit }}>
      <svg
        width={box}
        height={box}
        viewBox={`${cx - box / 2} ${cy - box / 2} ${box} ${box}`}
        style={{ position: 'absolute', left: cx - box / 2, top: cy - box / 2, overflow: 'visible' }}
      >
        {arrows}
      </svg>
      {labelNodes}
      {centerLabel && (
        <div
          style={{
            position: 'absolute',
            left: cx,
            top: cy,
            width: radius * 1.3,
            transform: `translate(-50%, -50%) scale(${0.8 + 0.2 * centerP})`,
            opacity: Math.min(1, centerP * 1.5),
            color: theme.colors.text,
            fontFamily: theme.fonts.heading,
            fontSize: theme.fontSizes.body,
            fontWeight: theme.fontWeights.bold,
            lineHeight: theme.lineHeights.snug,
            textAlign: 'center',
          }}
        >
          {centerLabel}
        </div>
      )}
    </div>
  );
};

export default CycleArrows;
