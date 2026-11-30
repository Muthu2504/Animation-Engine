import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { durations, easeAt, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { accentColor, r2, withAlpha, type AccentName } from './helpers';

export const manifest: ComponentManifest = {
  name: 'split-screen',
  group: 'layout',
  oneLine: 'Two or three full-height panels with a divider, sliding in from opposite sides',
  useWhen: 'two sides are set against each other or shown in parallel: before/after, A vs B, cause and effect',
  notIf: 'comparing many attributes → comparison-table; more than three items → frame-layout columns',
  slots: ['panels[2–3]', 'labels?[]', 'badge?'],
  options: {
    direction: ['vertical', 'horizontal', 'diagonal'],
    divider: ['line', 'gap', 'vs-badge', 'zigzag'],
    ratio: ['0.5', '0.4', '0.6', '0.33'],
  },
  stagings: ['split-reveal', 'all-at-once', 'build-up'],
  cost: 2,
  recall: false,
};

export type SplitDirection = 'vertical' | 'horizontal' | 'diagonal';
export type SplitDivider = 'line' | 'gap' | 'vs-badge' | 'zigzag';

export interface SplitScreenProps extends LifecycleProps {
  /** Content of each panel, first to last (2 or 3). */
  panels: React.ReactNode[];
  /** Small uppercase label at the top of each panel. */
  labels?: string[];
  /** `vertical` = side by side, `horizontal` = stacked, `diagonal` = side by side with a slanted cut. */
  direction?: SplitDirection;
  /** Share of the first panel (two panels), or one share per panel. */
  ratio?: number | number[];
  divider?: SplitDivider;
  /** Text inside the `vs-badge`. */
  badge?: string;
  /** Accent tint per panel. */
  colors?: AccentName[];
  width?: number;
  height?: number;
}

const C = theme.colors;
const ZIG_STEP = 44;
const ZIG_AMP = 18;
const BADGE = theme.space(15);
const DEFAULT_COLORS: AccentName[] = ['primary', 'secondary', 'positive'];

/** One point on a divider: position along the divider and its sideways offset. */
type EdgePoint = [cross: number, offset: number];

export const SplitScreen: React.FC<SplitScreenProps> = ({
  panels,
  labels,
  direction = 'vertical',
  ratio = 0.5,
  divider = 'line',
  badge = 'VS',
  colors = DEFAULT_COLORS,
  width = theme.video.width,
  height = theme.video.height,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = Math.max(2, Math.min(3, panels.length));
  const stacked = direction === 'horizontal';
  // "along" = the axis the panels are laid out on; "cross" = the divider's axis.
  const along = stacked ? height : width;
  const cross = stacked ? width : height;

  const shares =
    Array.isArray(ratio) && ratio.length >= n
      ? ratio.slice(0, n)
      : n === 2
        ? [typeof ratio === 'number' ? ratio : 0.5, 1 - (typeof ratio === 'number' ? ratio : 0.5)]
        : [1, 1, 1];
  const total = shares.reduce((a, b) => a + b, 0);
  const bounds: number[] = [0];
  shares.forEach((s) => bounds.push((bounds[bounds.length - 1] ?? 0) + (s / total) * along));

  const slant = direction === 'diagonal' ? cross * 0.2 : 0;
  const zig = divider === 'zigzag' && direction !== 'diagonal';
  const reach = zig ? ZIG_AMP : slant / 2;
  const gap = divider === 'gap' ? theme.grid.gutter : 0;

  const edge = (): EdgePoint[] => {
    if (zig) {
      const steps = Math.ceil(cross / ZIG_STEP);
      return Array.from({ length: steps + 1 }, (_, j): EdgePoint => [Math.min(cross, j * ZIG_STEP), j % 2 === 0 ? ZIG_AMP : -ZIG_AMP]);
    }
    return [
      [0, slant / 2],
      [cross, -slant / 2],
    ];
  };
  const flat: EdgePoint[] = [
    [0, 0],
    [cross, 0],
  ];
  const toXY = (a: number, c: number): string => (stacked ? `${r2(c)}px ${r2(a)}px` : `${r2(a)}px ${r2(c)}px`);
  const toSvg = (a: number, c: number): string => (stacked ? `${r2(c)} ${r2(a)}` : `${r2(a)} ${r2(c)}`);

  const x = exitFrame === undefined ? 0 : easeAt(frame, exitFrame, durations.exit);
  const dividerDraw = easeAt(frame, startFrame + 10, 14);
  const badgeP = progressAt(frame, fps, startFrame + 16, 'bouncy');
  const pad = theme.space(6);

  return (
    <div style={{ position: 'absolute', left: 0, top: 0, width, height, overflow: 'hidden', fontFamily: theme.fonts.body }}>
      {panels.slice(0, n).map((content, i) => {
        const from = bounds[i] ?? 0;
        const to = bounds[i + 1] ?? along;
        const first = i === 0;
        const last = i === n - 1;
        const startEdge = (first ? flat : edge()).map(([c, o]): EdgePoint => [c, from + o + (first ? 0 : gap / 2)]);
        const endEdge = (last ? flat : edge()).map(([c, o]): EdgePoint => [c, to + o - (last ? 0 : gap / 2)]);
        const polygon = [...startEdge, ...endEdge.reverse()].map(([c, a]) => toXY(a, c)).join(', ');

        const p = progressAt(frame, fps, staggerStart(startFrame, i, 3), 'smooth');
        const away = 1 - p * (1 - x);
        let dAlong = 0;
        let dCross = 0;
        if (first) dAlong = -(to + reach) * away;
        else if (last) dAlong = (along - from + reach) * away;
        else dCross = cross * away;
        const translate = stacked ? `translate(${r2(dCross)}px, ${r2(dAlong)}px)` : `translate(${r2(dAlong)}px, ${r2(dCross)}px)`;

        const accent = accentColor(colors[i % colors.length] ?? 'primary');
        const innerFrom = from + (first ? 0 : reach + gap / 2);
        const innerTo = to - (last ? 0 : reach + gap / 2);
        const box: React.CSSProperties = stacked
          ? { left: 0, width: cross, top: innerFrom, height: innerTo - innerFrom }
          : { top: 0, height: cross, left: innerFrom, width: innerTo - innerFrom };
        const label = labels?.[i];
        const labelP = progressAt(frame, fps, staggerStart(startFrame + 10, i, 3));

        return (
          <div
            key={i}
            style={{
              position: 'absolute',
              inset: 0,
              clipPath: `polygon(${polygon})`,
              transform: translate,
              backgroundColor: C.surface,
              backgroundImage: `linear-gradient(${stacked ? 90 : 180}deg, ${withAlpha(accent, 0.2)} 0%, ${withAlpha(accent, 0.05)} 100%)`,
            }}
          >
            <div
              style={{
                position: 'absolute',
                ...box,
                boxSizing: 'border-box',
                padding: pad,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: theme.space(3),
                color: C.text,
                fontSize: theme.fontSizes.body,
                lineHeight: theme.lineHeights.snug,
                textAlign: 'center',
              }}
            >
              {label && (
                <div
                  style={{
                    opacity: labelP,
                    transform: `translateY(${(1 - labelP) * 16}px)`,
                    fontFamily: theme.fonts.mono,
                    fontSize: theme.fontSizes.label,
                    fontWeight: theme.fontWeights.medium,
                    letterSpacing: theme.letterSpacing.wide,
                    textTransform: 'uppercase',
                    color: accent,
                  }}
                >
                  {label}
                </div>
              )}
              {content}
            </div>
          </div>
        );
      })}

      {divider !== 'gap' && (
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: 'absolute', inset: 0, opacity: 1 - x }}>
          {bounds.slice(1, n).map((b, i) => (
            <path
              key={i}
              d={`M ${edge()
                .map(([c, o]) => toSvg(b + o, c))
                .join(' L ')}`}
              fill="none"
              stroke={divider === 'vs-badge' ? C.muted : C.border}
              strokeWidth={theme.strokeWidth}
              strokeLinejoin={theme.lineJoin}
              pathLength={1}
              strokeDasharray={1}
              strokeDashoffset={1 - dividerDraw}
            />
          ))}
        </svg>
      )}

      {divider === 'vs-badge' &&
        bounds.slice(1, n).map((b, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: (stacked ? cross / 2 : b) - BADGE / 2,
              top: (stacked ? b : cross / 2) - BADGE / 2,
              width: BADGE,
              height: BADGE,
              borderRadius: BADGE,
              boxSizing: 'border-box',
              backgroundColor: C.background,
              border: `${theme.strokeWidth}px solid ${C.text}`,
              boxShadow: theme.shadows.card,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: C.text,
              fontFamily: theme.fonts.heading,
              fontSize: theme.fontSizes.h3,
              fontWeight: theme.fontWeights.bold,
              letterSpacing: theme.letterSpacing.tight,
              opacity: Math.min(1, badgeP * 2) * (1 - x),
              transform: `scale(${0.4 + 0.6 * badgeP})`,
            }}
          >
            {badge}
          </div>
        ))}
    </div>
  );
};

export default SplitScreen;
