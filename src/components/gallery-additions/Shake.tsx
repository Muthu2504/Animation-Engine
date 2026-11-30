import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, type LifecycleProps } from '../../motion/motion';
import { withAlpha } from '../diagrams/shared';
import type { ComponentManifest } from '../manifest';

export const manifest: ComponentManifest = {
  name: 'shake',
  group: 'focus',
  oneLine: 'Wraps an element and shakes it side to side, settling back: a "no" or a jolt',
  useWhen: 'something is rejected, breaks, errors, or needs a jolt of attention',
  notIf: 'a green or red verdict → status-mark; a gentle "look here" → pulse-ring; crossing out → strike',
  slots: ['children', 'at?'],
  options: { direction: ['horizontal', 'vertical'] },
  stagings: ['focus-and-fade'],
  cost: 1,
  recall: false,
};

export interface ShakeProps extends LifecycleProps {
  children: React.ReactNode;
  /** Frame the shake starts. Default: startFrame. */
  at?: number;
  direction?: 'horizontal' | 'vertical';
  /** Distance in px of the first swing. */
  amplitude?: number;
  /** Frames until it settles. */
  duration?: number;
  /** Swings in that time. */
  swings?: number;
}

export const Shake: React.FC<ShakeProps> = ({ children, at, direction = 'horizontal', amplitude = theme.space(1.75), duration = 24, swings = 4, startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const t = (frame - (at ?? startFrame)) / duration;
  const live = t >= 0 && t <= 1 ? 1 - t : 0;
  const off = t < 0 || t > 1 ? 0 : Math.sin(t * swings * Math.PI * 2) * amplitude * (1 - t) * (1 - t);
  return (
    <div style={{ display: 'inline-block', opacity: frame < startFrame ? 0 : 1 - exit, filter: live > 0.02 ? `drop-shadow(0 0 ${theme.space(2.5) * live}px ${withAlpha(theme.colors.negative, 0.7 * live)})` : undefined, transform: `${direction === 'horizontal' ? `translateX(${off}px)` : `translateY(${off}px)`} rotate(${(direction === 'horizontal' ? off : 0) * 0.04}deg)` }}>
      {children}
    </div>
  );
};

export default Shake;
