import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, type AccentColor } from './util';

export const manifest: ComponentManifest = {
  name: 'strike',
  group: 'focus',
  oneLine: 'A line sweeps through an item and the item fades back',
  useWhen: 'myth vs fact, a wrong idea, an option being ruled out',
  notIf: 'stressing (not rejecting) a word → marker-sweep',
  slots: ['children (the item)'],
  options: { color: ['negative', 'secondary', 'text'], dimTo: ['0–1'] },
  stagings: ['build-up', 'focus-and-fade'],
  cost: 1,
  recall: false,
};

export interface StrikeProps extends LifecycleProps {
  children: React.ReactNode;
  color?: AccentColor;
  /** Opacity the struck item settles at. */
  dimTo?: number;
  /** Frames the line takes to sweep across. */
  drawFrames?: number;
  /** Use block layout (full width) instead of inline. */
  block?: boolean;
}

export const Strike: React.FC<StrikeProps> = ({
  children,
  color = 'negative',
  dimTo = 0.45,
  drawFrames = 14,
  block = false,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const p = easeAt(frame, startFrame, drawFrames);
  // Dim follows slightly behind the line so the strike reads first.
  const d = easeAt(frame, startFrame + drawFrames * 0.5, drawFrames);
  const stroke = accentColor(color);

  return (
    <div style={{ position: 'relative', display: block ? 'block' : 'inline-block', alignSelf: block ? undefined : 'flex-start', justifySelf: block ? undefined : 'start' }}>
      <div style={{ opacity: 1 - (1 - dimTo) * d, filter: `saturate(${1 - 0.8 * d})` }}>{children}</div>
      {p > 0 && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: 'absolute',
            left: '-3%',
            top: 0,
            width: '106%',
            height: '100%',
            overflow: 'visible',
            opacity: 1 - exit,
            clipPath: `inset(-20% ${(1 - p) * 100}% -20% -2%)`,
            pointerEvents: 'none',
          }}
        >
          <path
            d="M0,56 L100,46"
            fill="none"
            stroke={stroke}
            strokeWidth={theme.strokeWidth * 1.5}
            strokeLinecap={theme.lineCap}
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      )}
    </div>
  );
};

export default Strike;
