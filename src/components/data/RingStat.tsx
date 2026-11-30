import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import {
  entranceStyle,
  lifecycle,
  springFor,
  staggerRank,
  staggerStart,
  type Entrance,
  type LifecycleProps,
  type StaggerOrder,
} from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { DeltaBadge } from './DeltaBadge';
import { COUNT_FRAMES, countProgress, decimalsOf, StableNumber } from './numbers';
import type { StatDelta } from './StatCounter';

export const manifest: ComponentManifest = {
  name: 'ring-stat',
  group: 'data',
  oneLine: '1–3 stats, each inside a progress ring that fills as the number counts',
  useWhen: 'a stat is a completion, share or score: 72% done, 4.6 of 5, 3 of 4 goals',
  notIf: 'parts of one whole → donut-ring; one needle on a scale → gauge; a plain number → stat-counter',
  slots: ['stats[{value, label, prefix?, suffix?, delta?, highlight?}] (1–3)', 'maxValue?'],
  options: {
    entrance: ['rise', 'from-left', 'from-right', 'from-top', 'from-bottom', 'pop', 'slam', 'fade'],
    order: ['forward', 'reverse', 'centre', 'together'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: '2 per ring',
  recall: true,
};

export interface RingStatItem {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  delta?: StatDelta;
  /** Use the primary accent for this ring. */
  highlight?: boolean;
}

export interface RingStatProps extends LifecycleProps {
  stats: RingStatItem[];
  /** The value that means "full ring". Default 100 when every suffix is "%", else the biggest value. */
  maxValue?: number;
  /** Delay between rings (frames). */
  staggerFrames?: number;
  entrance?: Entrance;
  order?: StaggerOrder;
}

const RING = 380;
const STROKE = 28;
const COLUMN = 420;
const GAP = 120;

export const RingStat: React.FC<RingStatProps> = ({
  stats,
  maxValue,
  staggerFrames = 12,
  entrance = 'rise',
  order = 'forward',
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const items = stats.slice(0, 3);
  if (items.length === 0) return null;

  const allPct = items.every((s) => (s.suffix ?? '').trim() === '%');
  const full = Math.max(maxValue ?? (allPct ? 100 : Math.max(...items.map((s) => s.value))), Number.EPSILON);
  const radius = (RING - STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  const tones = [theme.colors.primary, theme.colors.secondary, theme.colors.tertiary];
  const numberSize = theme.fontSizes.h1 * 1.2;

  return (
    <div style={{ display: 'flex', gap: GAP, justifyContent: 'center' }}>
      {items.map((s, i) => {
        const start = staggerStart(startFrame, staggerRank(i, items.length, order), staggerFrames);
        const cardExit = exitFrame === undefined ? undefined : exitFrame + (items.length - 1 - i) * 2;
        const { enter, exit } = lifecycle(frame, fps, { startFrame: start, exitFrame: cardExit }, springFor(entrance));
        const count = countProgress(frame, start + 6);
        const fraction = Math.min(1, Math.max(0, s.value / full));
        const color = s.highlight ? theme.colors.primary : tones[i % tones.length];

        return (
          <div
            key={`${s.label}-${i}`}
            style={{
              ...entranceStyle(entrance, enter, exit),
              width: COLUMN,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: theme.space(3),
              fontFamily: theme.fonts.heading,
            }}
          >
            <div style={{ position: 'relative', width: RING, height: RING }}>
              <svg
                width={RING}
                height={RING}
                viewBox={`0 0 ${RING} ${RING}`}
                style={{ transform: 'rotate(-90deg)', overflow: 'visible' }}
              >
                <circle cx={RING / 2} cy={RING / 2} r={radius} fill="none" stroke={theme.colors.surfaceRaised} strokeWidth={STROKE} />
                <circle
                  cx={RING / 2}
                  cy={RING / 2}
                  r={radius}
                  fill="none"
                  stroke={color}
                  strokeWidth={STROKE}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - fraction * count)}
                />
              </svg>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: theme.colors.text,
                  fontSize: numberSize,
                  fontWeight: theme.fontWeights.bold,
                  lineHeight: 1,
                  letterSpacing: theme.letterSpacing.tight,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'baseline' }}>
                  {s.prefix && <span style={{ fontSize: numberSize * 0.6 }}>{s.prefix}</span>}
                  <StableNumber value={s.value} progress={count} decimals={s.decimals ?? decimalsOf(s.value)} />
                  {s.suffix && (
                    <span style={{ fontSize: numberSize * 0.6, marginLeft: numberSize * 0.04 }}>{s.suffix}</span>
                  )}
                </span>
              </div>
            </div>
            <div
              style={{
                color: theme.colors.text,
                fontFamily: theme.fonts.body,
                fontSize: theme.fontSizes.h3,
                fontWeight: theme.fontWeights.semibold,
                lineHeight: theme.lineHeights.snug,
                textAlign: 'center',
              }}
            >
              {s.label}
            </div>
            {s.delta && (
              <DeltaBadge
                value={s.delta.value}
                suffix={s.delta.suffix}
                goodWhen={s.delta.goodWhen}
                label={s.delta.label}
                startFrame={start + 6 + COUNT_FRAMES - 8}
                exitFrame={cardExit}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export default RingStat;
