import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, scribbleEllipsePath, type AccentColor } from './util';

export const manifest: ComponentManifest = {
  name: 'marker-sweep',
  group: 'focus',
  oneLine: 'Highlighter, underline or hand-drawn circle over a word',
  useWhen: 'stressing a key word or phrase inside a sentence or title',
  notIf: 'the whole idea is wrong → strike; pointing at a picture, not text → pulse-ring or spotlight',
  slots: ['children (the word or phrase)'],
  options: { variant: ['highlight', 'underline', 'circle-scribble'], color: ['primary', 'secondary', 'positive', 'negative'] },
  stagings: ['build-up', 'big-type', 'all-at-once'],
  cost: 1,
  recall: false,
};

export type MarkerVariant = 'highlight' | 'underline' | 'circle-scribble';

export interface MarkerSweepProps extends LifecycleProps {
  children: React.ReactNode;
  variant?: MarkerVariant;
  color?: AccentColor;
  /** Frames the mark takes to draw. */
  drawFrames?: number;
  /** Seed for the hand-drawn wobble (circle-scribble). */
  seed?: number;
}

const DEFAULT_DRAW: Record<MarkerVariant, number> = {
  highlight: 16,
  underline: 14,
  'circle-scribble': 22,
};

export const MarkerSweep: React.FC<MarkerSweepProps> = ({
  children,
  variant = 'highlight',
  color = 'primary',
  drawFrames,
  seed = 7,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const p = easeAt(frame, startFrame, drawFrames ?? DEFAULT_DRAW[variant]);
  const fill = accentColor(color);

  let mark: React.ReactNode = null;
  if (variant === 'highlight') {
    mark = (
      <span
        style={{
          position: 'absolute',
          left: '-0.14em',
          right: '-0.14em',
          top: '0.12em',
          bottom: '0.04em',
          backgroundColor: fill,
          opacity: 0.42 * (1 - exit),
          borderRadius: theme.radius / 2,
          clipPath: `inset(0 ${(1 - p) * 100}% 0 0 round ${theme.radius / 2}px)`,
          transform: 'skewX(-6deg) rotate(-0.6deg)',
          zIndex: -1,
        }}
      />
    );
  } else if (variant === 'underline') {
    mark = (
      <svg
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          left: '-0.04em',
          width: 'calc(100% + 0.08em)',
          bottom: '-0.18em',
          height: '0.32em',
          overflow: 'visible',
          opacity: 1 - exit,
          clipPath: `inset(-50% ${(1 - p) * 100}% -50% -2%)`,
        }}
      >
        <path
          d="M1,6 C20,3.5 45,7.5 70,4.5 S92,4 99,5"
          fill="none"
          stroke={fill}
          strokeWidth={theme.strokeWidth * 1.5}
          strokeLinecap={theme.lineCap}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  } else {
    mark = (
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          left: '-0.3em',
          top: '-0.06em',
          width: 'calc(100% + 0.6em)',
          height: 'calc(100% + 0.16em)',
          overflow: 'visible',
          opacity: 1 - exit,
        }}
      >
        <path
          d={scribbleEllipsePath(seed, p)}
          fill="none"
          stroke={fill}
          strokeWidth={theme.strokeWidth}
          strokeLinecap={theme.lineCap}
          strokeLinejoin={theme.lineJoin}
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    );
  }

  return (
    <span style={{ position: 'relative', display: 'inline-block', isolation: 'isolate', whiteSpace: 'nowrap' }}>
      {p > 0 && mark}
      {children}
    </span>
  );
};

export default MarkerSweep;
