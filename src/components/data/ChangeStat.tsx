import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, entranceStyle, lifecycle, springFor, type Entrance, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { DeltaBadge } from './DeltaBadge';
import { COUNT_FRAMES, countProgress, decimalsOf, StableNumber } from './numbers';

export const manifest: ComponentManifest = {
  name: 'change-stat',
  group: 'data',
  oneLine: 'A "before" number, an arrow, and an "after" number that counts up from it, with the change shown',
  useWhen: 'one measure changed between two points: 12k → 48k users, 8% → 3% errors',
  notIf: 'more than two points → line-graph or bar-chart; one number is the point → stat-counter',
  slots: ['before{value, label, prefix?, suffix?}', 'after{value, label, prefix?, suffix?}', 'goodWhen?', 'changeLabel?'],
  options: { entrance: ['rise', 'from-left', 'from-right', 'from-top', 'from-bottom', 'pop', 'slam', 'fade'] },
  stagings: ['all-at-once', 'build-up', 'hero-fullbleed'],
  cost: 3,
  recall: true,
};

export interface ChangeStatSide {
  value: number;
  label: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}

export interface ChangeStatProps extends LifecycleProps {
  before: ChangeStatSide;
  after: ChangeStatSide;
  /** Which direction is good news for the change badge. Default "up". */
  goodWhen?: 'up' | 'down';
  /** Short context after the change badge, e.g. "vs last year". */
  changeLabel?: string;
  /** How the numbers arrive. from-left / from-right mirror so the two numbers converge on the arrow. Default "rise". */
  entrance?: Entrance;
  width: number;
}

/** Frames between the "before" number starting and the "after" number starting. */
const AFTER_DELAY = 46;
const MIRROR: Partial<Record<Entrance, Entrance>> = { 'from-left': 'from-right', 'from-right': 'from-left' };

export const ChangeStat: React.FC<ChangeStatProps> = ({
  before,
  after,
  goodWhen = 'up',
  changeLabel,
  entrance = 'rise',
  width,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const afterStart = startFrame + AFTER_DELAY;
  const afterEntrance = MIRROR[entrance] ?? entrance;
  const life = (start: number, e: Entrance) => lifecycle(frame, fps, { startFrame: start, exitFrame }, springFor(e));
  const a = life(startFrame, entrance);
  const aLabel = life(startFrame + 8, entrance);
  const b = life(afterStart, afterEntrance);
  const bLabel = life(afterStart + 8, afterEntrance);

  const arrowW = theme.space(40);
  const draw = easeAt(frame, startFrame + 30, 26);
  const arrowExit = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, 12);

  const change = before.value === 0 ? 0 : Math.round(((after.value - before.value) / Math.abs(before.value)) * 100);

  const side = (
    s: ChangeStatSide,
    size: number,
    color: string,
    e: Entrance,
    numLife: { enter: number; exit: number },
    labLife: { enter: number; exit: number },
    count: number,
    from: number,
  ) => (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: theme.space(2) }}>
      <div
        style={{
          ...entranceStyle(e, numLife.enter, numLife.exit),
          display: 'flex',
          alignItems: 'baseline',
          color,
          fontFamily: theme.fonts.heading,
          fontSize: size,
          fontWeight: theme.fontWeights.bold,
          lineHeight: 1,
          letterSpacing: theme.letterSpacing.tight,
        }}
      >
        {s.prefix && <span style={{ fontSize: size * 0.6 }}>{s.prefix}</span>}
        <StableNumber value={s.value} from={from} progress={count} decimals={s.decimals ?? decimalsOf(s.value)} />
        {s.suffix && <span style={{ fontSize: size * 0.6, marginLeft: size * 0.04 }}>{s.suffix}</span>}
      </div>
      <div
        style={{
          ...entranceStyle(e, labLife.enter, labLife.exit),
          color: theme.colors.textMuted,
          fontFamily: theme.fonts.body,
          fontSize: theme.fontSizes.h3,
          fontWeight: theme.fontWeights.medium,
          lineHeight: theme.lineHeights.snug,
        }}
      >
        {s.label}
      </div>
    </div>
  );

  return (
    <div style={{ width, display: 'grid', gridTemplateColumns: `1fr ${arrowW}px 1fr`, alignItems: 'center' }}>
      {side(before, theme.fontSizes.display, theme.colors.text, entrance, a, aLabel, countProgress(frame, startFrame), 0)}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(3) }}>
        <DeltaBadge
          value={change}
          suffix="%"
          goodWhen={goodWhen}
          label={changeLabel}
          size="lg"
          startFrame={afterStart + COUNT_FRAMES - 8}
          exitFrame={exitFrame}
        />
        <svg width={arrowW} height={theme.space(8)} viewBox="0 0 320 64" style={{ opacity: 1 - arrowExit, overflow: 'visible' }}>
          <path
            d="M 0 32 L 320 32 M 290 2 L 320 32 L 290 62"
            fill="none"
            stroke={theme.colors.secondary}
            strokeWidth={theme.strokeWidth * 2}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={1 - draw}
          />
        </svg>
      </div>
      {side(
        after,
        theme.fontSizes.display * 1.6,
        theme.colors.primary,
        afterEntrance,
        b,
        bLabel,
        countProgress(frame, afterStart),
        before.value,
      )}
    </div>
  );
};

export default ChangeStat;
