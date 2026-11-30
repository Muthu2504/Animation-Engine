import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, clamp01, easeOut, type AccentColor } from './util';

export const manifest: ComponentManifest = {
  name: 'pulse-ring',
  group: 'focus',
  oneLine: 'Rings pulsing out from a point to say "look here"',
  useWhen: 'pointing the eye at one spot without hiding anything else',
  notIf: 'other items should fade back → spotlight; the detail is too small to see → loupe',
  slots: ['x', 'y'],
  options: { color: ['primary', 'secondary', 'positive', 'negative', 'text'], repeat: ['number of pulses', 'endless'] },
  stagings: ['focus-and-fade', 'build-up', 'all-at-once'],
  cost: 1,
  recall: false,
};

export interface PulseRingProps extends LifecycleProps {
  /** Centre of the pulse (absolute position in the parent). */
  x: number;
  y: number;
  color?: AccentColor;
  /** Radius the rings start from (about the size of the target). */
  radius?: number;
  /** How far past `radius` the rings travel. */
  reach?: number;
  /** Frames for one ring to expand and fade. */
  period?: number;
  /** Rings alive at once. */
  rings?: number;
  /** Total pulses before stopping. Omit to pulse for the whole hold. */
  repeat?: number;
  /** Show a solid dot in the middle. */
  dot?: boolean;
}

export const PulseRing: React.FC<PulseRingProps> = ({
  x,
  y,
  color = 'primary',
  radius = 48,
  reach = 96,
  period = 45,
  rings = 3,
  repeat,
  dot = false,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const fill = accentColor(color);
  const interval = period / rings;
  const local = frame - startFrame;
  if (local < 0) return null;

  const size = (radius + reach) * 2 + theme.strokeWidth * 4;
  const c = size / 2;
  const maxEmitted = repeat === undefined ? Infinity : repeat;

  const ringEls: React.ReactNode[] = [];
  // Rings are emitted every `interval` frames; only those younger than `period` are visible.
  const newest = Math.floor(local / interval);
  for (let k = newest; k >= 0 && k > newest - rings - 1; k--) {
    if (k >= maxEmitted) continue;
    const birth = k * interval;
    if (exitFrame !== undefined && startFrame + birth >= exitFrame) continue;
    const age = (local - birth) / period;
    if (age < 0 || age >= 1) continue;
    const t = easeOut(age);
    const r = radius + reach * t;
    const fadeIn = clamp01(age * 8);
    const opacity = fadeIn * Math.pow(1 - age, 1.6) * 0.9;
    ringEls.push(
      <circle
        key={k}
        cx={c}
        cy={c}
        r={r}
        fill="none"
        stroke={fill}
        strokeWidth={theme.strokeWidth * (1.2 - 0.5 * age)}
        opacity={opacity}
      />,
    );
  }

  const dotPop = progressAt(frame, fps, startFrame, 'bouncy');
  const breathe = 1 + 0.06 * Math.sin((local / period) * Math.PI * 2);

  return (
    <svg
      width={size}
      height={size}
      style={{ position: 'absolute', left: x - c, top: y - c, overflow: 'visible', opacity: 1 - exit, pointerEvents: 'none' }}
    >
      {/* Soft halo behind the ring origin */}
      <circle cx={c} cy={c} r={radius} fill={fill} opacity={0.12 * dotPop} />
      <circle cx={c} cy={c} r={radius} fill="none" stroke={fill} strokeWidth={theme.strokeWidth} opacity={0.9 * dotPop} transform={`translate(${c} ${c}) scale(${dotPop * breathe}) translate(${-c} ${-c})`} />
      {ringEls}
      {dot && <circle cx={c} cy={c} r={theme.space(1.5) * dotPop} fill={fill} />}
    </svg>
  );
};

export default PulseRing;
