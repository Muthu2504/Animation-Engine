import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { entranceStyle, lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { Icon } from '../shared/Icon';
import { clamp01, easeOut, IconFillRow, tabularNums } from './uiKit';

export const manifest: ComponentManifest = {
  name: 'rating',
  group: 'ui',
  oneLine: 'Stars, hearts, thumbs or a score out of 10 filling to a value with a count-up',
  useWhen: 'a review score, satisfaction level, approval split, or "rated 4.5 out of 5"',
  notIf: 'any other single number → stat-counter; a quote from a customer → testimonial',
  slots: ['value', 'label?', 'count? (e.g. "12,480 reviews")'],
  options: { variant: ['stars', 'hearts', 'thumbs', 'score-out-of-10'], size: ['md', 'lg'] },
  stagings: ['all-at-once', 'build-up'],
  cost: 1,
  recall: true,
};

export interface RatingProps extends LifecycleProps {
  /** stars/hearts: 0–max (halves fine). thumbs: % positive (0–100). score: 0–10. */
  value: number;
  variant?: 'stars' | 'hearts' | 'thumbs' | 'score-out-of-10';
  /** Icon count for stars/hearts. Default 5. */
  max?: number;
  label?: string;
  /** Small muted line, e.g. "12,480 reviews". */
  count?: string;
  size?: 'md' | 'lg';
}

/** Fixed fill length (frames). */
const FILL_FRAMES = 40;

export const Rating: React.FC<RatingProps> = ({ value, variant = 'stars', max = 5, label, count, size = 'md', startFrame = 0, exitFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame }, 'snappy');
  const p = easeOut(linearAt(frame, startFrame + 10, FILL_FRAMES));
  const big = size === 'lg';
  const numberSize = big ? theme.fontSizes.display : theme.fontSizes.h1;
  const iconSize = big ? theme.space(10) : theme.space(7);

  const numberStyle: React.CSSProperties = {
    ...tabularNums,
    color: theme.colors.text,
    fontFamily: theme.fonts.heading,
    fontSize: numberSize,
    fontWeight: theme.fontWeights.bold,
    lineHeight: 1,
    letterSpacing: theme.letterSpacing.tight,
  };
  const footer = (label || count) && (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: theme.space(0.5), textAlign: 'center' }}>
      {label && (
        <div style={{ color: theme.colors.text, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.label, fontWeight: theme.fontWeights.medium }}>
          {label}
        </div>
      )}
      {count && <div style={{ color: theme.colors.textMuted, fontFamily: theme.fonts.body, fontSize: theme.fontSizes.caption }}>{count}</div>}
    </div>
  );
  const wrap: React.CSSProperties = {
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: theme.space(2.5),
    ...entranceStyle('rise', enter, exit),
  };

  if (variant === 'thumbs') {
    const pct = clamp01(value / 100) * 100 * p;
    const barW = big ? 560 : 400;
    const barH = theme.space(2.5);
    const upP = progressAt(frame, fps, startFrame + 6, 'bouncy');
    const downP = progressAt(frame, fps, startFrame + 12, 'bouncy');
    const side = (icon: string, text: string, color: string, pop: number): React.ReactNode => (
      <div style={{ display: 'flex', alignItems: 'center', gap: theme.space(1.5) }}>
        <div style={{ transform: `scale(${pop})`, display: 'flex' }}>
          <Icon name={icon} size={iconSize} color={color} />
        </div>
        <span style={{ ...numberStyle, fontSize: big ? theme.fontSizes.h2 : theme.fontSizes.h3, color }}>{text}</span>
      </div>
    );
    return (
      <div style={wrap}>
        <div style={{ width: barW, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {side('thumbs-up', `${Math.round(pct)}%`, theme.colors.positive, upP)}
          {side('thumbs-down', `${Math.round(100 * p - pct)}%`, theme.colors.negative, downP)}
        </div>
        <div style={{ width: barW, height: barH, display: 'flex', gap: theme.space(0.5) }}>
          <div style={{ width: `${pct}%`, backgroundColor: theme.colors.positive, borderRadius: barH / 2 }} />
          <div style={{ flex: 1, backgroundColor: p > 0 ? theme.colors.negative : theme.colors.surfaceRaised, borderRadius: barH / 2, opacity: p > 0 ? 0.35 + 0.65 * p : 1 }} />
        </div>
        {footer}
      </div>
    );
  }

  if (variant === 'score-out-of-10') {
    const v = Math.min(10, Math.max(0, value)) * p;
    const segW = big ? theme.space(6) : theme.space(4);
    const segH = theme.space(2);
    return (
      <div style={wrap}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: theme.space(1) }}>
          <span style={numberStyle}>{v.toFixed(1)}</span>
          <span style={{ ...numberStyle, fontSize: numberSize * 0.4, color: theme.colors.textMuted, letterSpacing: theme.letterSpacing.normal }}>/10</span>
        </div>
        <div style={{ display: 'flex', gap: theme.space(0.75) }}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} style={{ width: segW, height: segH, borderRadius: theme.radius / 3, backgroundColor: theme.colors.surfaceRaised, overflow: 'hidden' }}>
              <div style={{ width: `${clamp01(v - i) * 100}%`, height: '100%', backgroundColor: theme.colors.primary }} />
            </div>
          ))}
        </div>
        {footer}
      </div>
    );
  }

  const isHearts = variant === 'hearts';
  const v = Math.min(max, Math.max(0, value)) * p;
  return (
    <div style={wrap}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: theme.space(1) }}>
        <span style={numberStyle}>{v.toFixed(1)}</span>
        <span style={{ ...numberStyle, fontSize: numberSize * 0.4, color: theme.colors.textMuted, letterSpacing: theme.letterSpacing.normal }}>/{max}</span>
      </div>
      <IconFillRow
        icon={isHearts ? 'heart' : 'star'}
        value={v}
        max={max}
        size={iconSize}
        color={isHearts ? theme.colors.negative : theme.colors.secondary}
        scaleOf={(i) => progressAt(frame, fps, startFrame + 6 + i * 3, 'bouncy')}
      />
      {footer}
    </div>
  );
};

export default Rating;
