import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { mix, withAlpha } from '../diagrams/shared';
import { IconDisc, pointerTag } from './nodeKit';
import { accentColor, clamp01, travelThrough, type AccentColor } from '../focus/util';

export const manifest: ComponentManifest = {
  name: 'visit-ring',
  group: 'focus',
  oneLine: 'One "you are here" ring glides from element to element, settling on each with a small pulse',
  useWhen: 'walking through places, steps, nodes or items one at a time; a cursor of attention that moves',
  notIf: 'one fixed spot → pulse-ring; others should fade → spotlight; the item is tiny → loupe',
  slots: ['targets[{x, y, at, radius?, label?}]'],
  options: { color: ['primary', 'secondary', 'positive', 'negative', 'text'] },
  stagings: ['focus-and-fade', 'build-up'],
  cost: 1,
  recall: false,
};

export interface VisitTarget {
  x: number;
  y: number;
  /** Frame the ring starts moving here. */
  at: number;
  /** Ring radius around this element. */
  radius?: number;
  /** Tag shown above the ring while it rests here. */
  label?: string;
}

export interface VisitRingProps extends LifecycleProps {
  targets: VisitTarget[];
  color?: AccentColor;
  /** Frames the glide between two targets takes. */
  travel?: number;
}

export const VisitRing: React.FC<VisitRingProps> = ({ targets, color = 'primary', travel = 20, startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  if (targets.length === 0 || frame < startFrame) return null;
  const tone = accentColor(color);
  const sorted = [...targets].sort((a, b) => a.at - b.at);
  const keys = sorted.map((t, i) => ({ value: { x: t.x, y: t.y, r: t.radius ?? 64 }, at: i === 0 ? startFrame : t.at }));
  const cur = travelThrough(frame, keys, travel);
  let k = 0;
  sorted.forEach((t, i) => {
    if (i > 0 && frame >= t.at) k = i;
  });
  const arrive = sorted[k].at + travel;
  const pop = progressAt(frame, fps, k === 0 ? startFrame : sorted[k].at, k === 0 ? 'bouncy' : 'smooth');
  const settle = clamp01((frame - arrive) / 14);
  const pulse = frame >= arrive ? 1 - settle : 0;
  const size = (cur.r + theme.space(6)) * 2;
  const mid = size / 2;
  const label = frame >= arrive - 4 ? sorted[k].label : undefined;

  return (
    <div style={{ position: 'absolute', left: cur.x - mid, top: cur.y - mid, width: size, height: size, opacity: 1 - exit, pointerEvents: 'none' }}>
      <svg width={size} height={size} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <defs>
          <radialGradient id="vr-glow">
            <stop offset="0.55" stopColor={tone} stopOpacity={0.04} />
            <stop offset="1" stopColor={tone} stopOpacity={0.3} />
          </radialGradient>
          <linearGradient id="vr-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={tone} />
            <stop offset="1" stopColor={mix(tone, theme.colors.tertiary, 0.5)} />
          </linearGradient>
        </defs>
        <circle cx={mid} cy={mid} r={cur.r + theme.space(2.5)} fill={withAlpha(tone, 0.1)} opacity={pop} />
        <circle cx={mid} cy={mid} r={cur.r * pop} fill="url(#vr-glow)" />
        <circle cx={mid} cy={mid} r={cur.r * pop} fill="none" stroke="url(#vr-ring)" strokeWidth={theme.strokeWidth * 1.5} strokeDasharray={`${theme.space(3)} ${theme.space(1.5)}`} strokeLinecap="round" transform={`rotate(${frame * 1.2} ${mid} ${mid})`} />
        {pulse > 0 && <circle cx={mid} cy={mid} r={cur.r + theme.space(5) * (1 - pulse)} fill="none" stroke={tone} strokeWidth={theme.strokeWidth} opacity={pulse * 0.7} />}
      </svg>
      <div style={{ position: 'absolute', left: mid - theme.space(3), top: mid - theme.space(3), transform: `scale(${pop})`, filter: `drop-shadow(0 0 ${theme.space(1.5)}px ${withAlpha(tone, 0.6)})` }}>
        <IconDisc strong icon="map-pin" size={theme.space(6)} tone={tone} />
      </div>
      {label && (
        <div style={{ ...pointerTag, backgroundColor: tone, color: theme.onFill(tone), position: 'absolute', left: mid, top: mid - cur.r - theme.space(1.5), transform: 'translate(-50%, -100%)', opacity: clamp01((frame - arrive + 4) / 8) }}>
          {label}
        </div>
      )}
    </div>
  );
};

export default VisitRing;
