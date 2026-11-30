import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { countProgress, decimalsOf, StableNumber, withAlpha } from './numbers';

export const manifest: ComponentManifest = {
  name: 'delta-badge',
  group: 'data',
  oneLine: 'A ▲ +12% / ▼ −4% change pill',
  useWhen: 'showing how much something went up or down',
  notIf: 'the change is the whole story → stat-counter with a delta; many changes over time → line-graph',
  slots: ['value', 'suffix?', 'label?'],
  options: { goodWhen: ['up', 'down'], size: ['md', 'lg'] },
  stagings: ['all-at-once', 'build-up'],
  cost: 1,
  recall: true,
};

export interface DeltaBadgeProps extends LifecycleProps {
  /** Signed change, e.g. 12 or -4. */
  value: number;
  /** Unit after the number. Default "%". */
  suffix?: string;
  decimals?: number;
  /** Which direction is good news. "down" makes a fall green (e.g. deaths −18%). */
  goodWhen?: 'up' | 'down';
  /** Short context after the pill, e.g. "vs 2022". */
  label?: string;
  size?: 'md' | 'lg';
  /** Count the number in (true) or show it straight away. */
  countUp?: boolean;
}

/** Frames the badge waits after its pop before counting. */
const COUNT_DELAY = 4;
const BADGE_COUNT_FRAMES = 24;

export const DeltaBadge: React.FC<DeltaBadgeProps> = ({
  value,
  suffix = '%',
  decimals,
  goodWhen = 'up',
  label,
  size = 'md',
  countUp = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'bouncy');
  const labelIn = lifecycle(frame, fps, { startFrame: startFrame + 6, exitFrame }).enter;

  const dir = value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
  const color =
    dir === 'flat' ? theme.colors.textMuted : dir === goodWhen ? theme.colors.positive : theme.colors.negative;

  const fontSize = size === 'lg' ? theme.fontSizes.h3 : theme.fontSizes.label;
  const tri = fontSize * 0.62;
  const count = countUp ? countProgress(frame, startFrame + COUNT_DELAY, BADGE_COUNT_FRAMES) : 1;

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: theme.space(2),
        opacity: 1 - exit,
        transform: `translateY(${exit * 12}px)`,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: fontSize * 0.35,
          padding: `${fontSize * 0.28}px ${fontSize * 0.55}px`,
          borderRadius: theme.radius,
          backgroundColor: withAlpha(color, 0.16),
          boxShadow: `inset 0 0 0 ${theme.strokeWidth / 2}px ${withAlpha(color, 0.35)}`,
          color,
          fontFamily: theme.fonts.heading,
          fontSize,
          fontWeight: theme.fontWeights.bold,
          lineHeight: theme.lineHeights.tight,
          opacity: Math.min(1, enter * 2),
          transform: `scale(${0.4 + 0.6 * enter})`,
          transformOrigin: 'left center',
        }}
      >
        {dir !== 'flat' && (
          <svg width={tri} height={tri} viewBox="0 0 10 10" style={{ transform: dir === 'down' ? 'rotate(180deg)' : undefined }}>
            <polygon points="5,1 9.5,9 0.5,9" fill={color} />
          </svg>
        )}
        <span>
          <StableNumber value={value} progress={count} decimals={decimals ?? decimalsOf(value)} signed />
          {suffix}
        </span>
      </div>
      {label && (
        <span
          style={{
            color: theme.colors.textMuted,
            fontFamily: theme.fonts.body,
            fontSize: Math.max(theme.fontSizes.caption, fontSize * 0.8),
            fontWeight: theme.fontWeights.medium,
            opacity: labelIn,
            transform: `translateX(${(1 - labelIn) * -12}px)`,
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
};

export default DeltaBadge;
