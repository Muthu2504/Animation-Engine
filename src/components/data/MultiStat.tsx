import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, progressAt, springFor, staggerRank, staggerStart, type Entrance, type LifecycleProps, type StaggerOrder } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { DeltaBadge } from './DeltaBadge';
import { COUNT_FRAMES, countProgress, decimalsOf, StableNumber, withAlpha } from './numbers';
import type { StatDelta } from './StatCounter';

export const manifest: ComponentManifest = {
  name: 'multi-stat',
  group: 'data',
  oneLine: '2–4 headline numbers side by side in cards',
  useWhen: 'a few headline figures belong together',
  notIf: 'one number is the point → stat-counter; the numbers measure the same thing → bar-chart',
  slots: ['stats[{value, label, prefix?, suffix?, icon?, delta?, highlight?}] (2–4)'],
  options: {
    emphasis: ['highlight-card'],
    entrance: ['rise', 'from-left', 'from-right', 'from-top', 'from-bottom', 'pop', 'slam', 'fade'],
    order: ['forward', 'reverse', 'centre', 'together'],
  },
  stagings: ['all-at-once', 'build-up', 'card-deck'],
  cost: '2 per stat',
  recall: true,
};

export interface MultiStatItem {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Lucide icon name, kebab-case. */
  icon?: string;
  delta?: StatDelta;
  highlight?: boolean;
}

export interface MultiStatProps extends LifecycleProps {
  stats: MultiStatItem[];
  width: number;
  /** Delay between cards (frames). */
  staggerFrames?: number;
  /** How each card arrives. Default 'rise'. */
  entrance?: Entrance;
  /** Which card goes first. Default left to right. */
  order?: StaggerOrder;
}

export const MultiStat: React.FC<MultiStatProps> = ({
  stats,
  width,
  staggerFrames = 8,
  entrance = 'rise',
  order = 'forward',
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = stats.slice(0, 4);
  if (items.length === 0) return null;

  const gap = theme.space(4);
  const cardWidth = (width - gap * (items.length - 1)) / items.length;
  // Two cards get more room for a bigger number.
  const numberSize = items.length <= 2 ? theme.fontSizes.display : theme.fontSizes.h1;
  const iconBox = theme.space(9);

  return (
    <div style={{ display: 'flex', gap, width, alignItems: 'stretch' }}>
      {items.map((s, i) => {
        const start = staggerStart(startFrame, staggerRank(i, items.length, order), staggerFrames);
        // Exits run in reverse order of entrance, slightly staggered.
        const cardExit = exitFrame === undefined ? undefined : exitFrame + (items.length - 1 - i) * 2;
        const { enter, exit } = lifecycle(frame, fps, { startFrame: start, exitFrame: cardExit }, entrance === 'rise' ? 'snappy' : springFor(entrance));
        const count = countProgress(frame, start + 4);
        const iconP = progressAt(frame, fps, start + 6, 'bouncy');
        const accent = s.highlight ? theme.colors.primary : theme.colors.text;

        return (
          <div
            key={`${s.label}-${i}`}
            style={{
              ...entranceStyle(entrance, enter, exit),
              width: cardWidth,
              boxSizing: 'border-box',
              display: 'flex',
              flexDirection: 'column',
              gap: theme.space(2),
              padding: theme.space(5),
              borderRadius: theme.radius,
              backgroundColor: theme.colors.surface,
              boxShadow: s.highlight
                ? `inset 0 0 0 ${theme.strokeWidth}px ${theme.colors.primary}, ${theme.shadows.card}`
                : theme.shadows.card,
              fontFamily: theme.fonts.heading,
            }}
          >
            {s.icon && (
              <div
                style={{
                  width: iconBox,
                  height: iconBox,
                  borderRadius: theme.radius,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: theme.space(1),
                  backgroundColor: withAlpha(s.highlight ? theme.colors.primary : theme.colors.textMuted, 0.14),
                  transform: `scale(${iconP})`,
                }}
              >
                <Icon name={s.icon} size={iconBox * 0.55} color={s.highlight ? theme.colors.primary : theme.colors.textMuted} />
              </div>
            )}
            <div
              style={{
                display: 'flex',
                alignItems: 'baseline',
                color: accent,
                fontSize: numberSize,
                fontWeight: theme.fontWeights.bold,
                lineHeight: 1,
                letterSpacing: theme.letterSpacing.tight,
              }}
            >
              {s.prefix && <span style={{ fontSize: numberSize * 0.6 }}>{s.prefix}</span>}
              <StableNumber value={s.value} progress={count} decimals={s.decimals ?? decimalsOf(s.value)} />
              {s.suffix && <span style={{ fontSize: numberSize * 0.6, marginLeft: numberSize * 0.04 }}>{s.suffix}</span>}
            </div>
            <div
              style={{
                color: theme.colors.textMuted,
                fontFamily: theme.fonts.body,
                fontSize: theme.fontSizes.label,
                fontWeight: theme.fontWeights.medium,
                lineHeight: theme.lineHeights.snug,
              }}
            >
              {s.label}
            </div>
            {s.delta && (
              <div style={{ marginTop: 'auto', paddingTop: theme.space(1) }}>
                <DeltaBadge
                  value={s.delta.value}
                  suffix={s.delta.suffix}
                  goodWhen={s.delta.goodWhen}
                  label={s.delta.label}
                  startFrame={start + COUNT_FRAMES - 10}
                  exitFrame={cardExit}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default MultiStat;
