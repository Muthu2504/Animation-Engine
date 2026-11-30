import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, entranceStyle, lifecycle, progressAt, springFor, type Entrance, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { DeltaBadge } from './DeltaBadge';
import { COUNT_FRAMES, countProgress, decimalsOf, StableNumber } from './numbers';

export const manifest: ComponentManifest = {
  name: 'stat-counter',
  group: 'data',
  oneLine: 'One big number that counts up, with a short label',
  useWhen: 'a single number is the point: a percentage, a count, a record',
  notIf: 'several numbers need comparing → bar-chart or multi-stat',
  slots: ['value', 'label', 'prefix?', 'suffix?', 'delta?{value, suffix?, goodWhen?, label?}'],
  options: {
    entrance: ['count-up', 'slam', 'fade', 'from-left', 'from-right', 'from-top', 'from-bottom', 'pop'],
    emphasis: ['none', 'underline', 'pulse'],
    size: ['hero', 'inline'],
    align: ['center', 'left'],
  },
  stagings: ['hero-fullbleed', 'focus-and-fade', 'build-up', 'big-type'],
  cost: 2,
  recall: true,
};

export interface StatDelta {
  value: number;
  suffix?: string;
  goodWhen?: 'up' | 'down';
  label?: string;
}

export interface StatCounterProps extends LifecycleProps {
  value: number;
  label?: string;
  /** Before the number, e.g. "$". */
  prefix?: string;
  /** After the number, e.g. "%", "x", "M". */
  suffix?: string;
  decimals?: number;
  delta?: StatDelta;
  size?: 'hero' | 'inline';
  /** How the number arrives. All but 'slam' and 'fade' count up as they land. */
  entrance?: 'count-up' | 'slam' | 'fade' | 'pop' | 'from-left' | 'from-right' | 'from-top' | 'from-bottom';
  emphasis?: 'none' | 'underline' | 'pulse';
  align?: 'center' | 'left';
  /** Color the number with the primary accent (default) or plain text. */
  accent?: boolean;
}

/** Hero numbers are larger than the display step — the number IS the scene. */
const HERO_SCALE = 1.6;

export const StatCounter: React.FC<StatCounterProps> = ({
  value,
  label,
  prefix,
  suffix,
  decimals,
  delta,
  size = 'hero',
  entrance = 'count-up',
  emphasis = 'none',
  align = 'center',
  accent = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const isHero = size === 'hero';
  const numberSize = isHero ? theme.fontSizes.display * HERO_SCALE : theme.fontSizes.h1;
  const affixSize = numberSize * 0.62;
  const labelSize = isHero ? theme.fontSizes.h3 : theme.fontSizes.label;

  const motion: Entrance = entrance === 'count-up' ? 'rise' : entrance;
  const spring = springFor(motion);
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, spring);
  const numberStyle = entranceStyle(motion, enter, exit);

  const counts = entrance !== 'slam' && entrance !== 'fade';
  const count = counts ? countProgress(frame, startFrame) : 1;
  const settled = counts ? startFrame + COUNT_FRAMES : startFrame + durations.enter;

  const labelP = progressAt(frame, fps, startFrame + 8);
  const labelStyle = entranceStyle('rise', labelP, exit);

  // Emphasis kicks in once the number has landed.
  const underline = emphasis === 'underline' ? easeAt(frame, settled - 6, durations.emphasis) : 0;
  const pulseT = emphasis === 'pulse' ? linearPulse(frame, settled) : 0;
  const pulseScale = 1 + 0.06 * Math.sin(pulseT * Math.PI);

  const numberColor = accent ? theme.colors.primary : theme.colors.text;
  const affixColor = accent ? theme.colors.primary : theme.colors.textMuted;

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: align === 'center' ? 'center' : 'flex-start',
        textAlign: align,
        gap: isHero ? theme.space(2) : theme.space(1),
        fontFamily: theme.fonts.heading,
      }}
    >
      <div style={{ ...numberStyle, transformOrigin: align === 'center' ? 'center' : 'left center' }}>
        <div
          style={{
            position: 'relative',
            display: 'inline-flex',
            alignItems: 'baseline',
            color: numberColor,
            fontSize: numberSize,
            fontWeight: theme.fontWeights.bold,
            lineHeight: 1,
            letterSpacing: theme.letterSpacing.tight,
            transform: `scale(${pulseScale})`,
          }}
        >
          {prefix && (
            <span style={{ fontSize: affixSize, color: affixColor, marginRight: affixSize * 0.08 }}>{prefix}</span>
          )}
          <StableNumber value={value} progress={count} decimals={decimals ?? decimalsOf(value)} />
          {suffix && (
            <span style={{ fontSize: affixSize, color: affixColor, marginLeft: affixSize * 0.06 }}>{suffix}</span>
          )}
          {emphasis === 'underline' && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                bottom: -numberSize * 0.14,
                height: theme.strokeWidth * (isHero ? 2 : 1),
                width: `${underline * 100}%`,
                borderRadius: theme.radius,
                backgroundColor: theme.colors.secondary,
              }}
            />
          )}
        </div>
      </div>
      {label && (
        <div
          style={{
            ...labelStyle,
            marginTop: emphasis === 'underline' ? numberSize * 0.2 : 0,
            color: theme.colors.textMuted,
            fontFamily: theme.fonts.body,
            fontSize: labelSize,
            fontWeight: theme.fontWeights.medium,
            lineHeight: theme.lineHeights.snug,
            maxWidth: isHero ? theme.grid.spanWidth(8) : theme.grid.spanWidth(4),
          }}
        >
          {label}
        </div>
      )}
      {delta && (
        <div style={{ marginTop: theme.space(1) }}>
          <DeltaBadge
            value={delta.value}
            suffix={delta.suffix}
            goodWhen={delta.goodWhen}
            label={delta.label}
            size={isHero ? 'lg' : 'md'}
            startFrame={settled - 8}
            exitFrame={exitFrame}
          />
        </div>
      )}
    </div>
  );
};

/** 0→1→0 over the emphasis window starting at `start`. */
const linearPulse = (frame: number, start: number): number =>
  interpolate(frame, [start, start + durations.emphasis], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

export default StatCounter;
