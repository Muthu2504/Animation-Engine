import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { arc as d3Arc } from 'd3-shape';
import { theme } from '../../theme/theme';
import { liveObject } from '../../theme/live';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { countProgress, countTimeOf, decimalsOf, formatNumber, seriesPalette, StableNumber, tabularNums } from './numbers';

export const manifest: ComponentManifest = {
  name: 'donut-ring',
  group: 'data',
  oneLine: 'A ring split into slices that sweep in clockwise',
  useWhen: 'showing shares or percentages of one whole',
  notIf: 'amounts that do not add up to a whole → bar-chart; more than 6 parts → bar-chart',
  slots: ['data[{label, value, color?}]', 'centerValue?', 'centerLabel?', 'suffix?'],
  options: { legend: ['right', 'bottom', 'none'], emphasis: ['explode-slice'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 3,
  recall: true,
};

export type SliceColor = 'primary' | 'secondary' | 'muted' | 'neutral';

const sliceColorToken: Record<SliceColor, string> = liveObject(() => ({
  primary: theme.colors.primary,
  secondary: theme.colors.secondary,
  muted: theme.colors.muted,
  neutral: theme.colors.textMuted,
}));

export interface DonutSlice {
  label: string;
  value: number;
  /** Override the default palette order. */
  color?: SliceColor;
}

export interface DonutRingProps extends LifecycleProps {
  data: DonutSlice[];
  /** Ring diameter in px. */
  size: number;
  /** Big number in the hole. Default: the exploded slice's share, else the total. */
  centerValue?: number;
  centerLabel?: string;
  /** Unit for the center value and legend values. Default "%". */
  suffix?: string;
  decimals?: number;
  /** Index of a slice to pull out after the sweep. */
  explode?: number;
  legend?: 'right' | 'bottom' | 'none';
  /** Ring thickness as a fraction of the radius. */
  thickness?: number;
  sweepFrames?: number;
  /** Show legend values as share of the total (true) or the raw values. */
  asPercent?: boolean;
}

export const DonutRing: React.FC<DonutRingProps> = ({
  data,
  size,
  centerValue,
  centerLabel,
  suffix = '%',
  decimals,
  explode,
  legend = 'right',
  thickness = 0.18, // slim ring, same as the HTML chart templates
  sweepFrames = 54,
  asPercent = true,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const total = data.reduce((s, d) => s + Math.max(0, d.value), 0);
  if (data.length === 0 || total <= 0) return null;

  const TAU = Math.PI * 2;
  const outerR = size / 2 - theme.space(3); // room to explode
  const innerR = outerR * (1 - thickness);
  const sweepStart = startFrame + 4;
  const sweep = countProgress(frame, sweepStart, sweepFrames);
  const sweepAngle = sweep * TAU;

  const shareOf = (v: number): number => (Math.max(0, v) / total) * 100;
  const displayOf = (v: number): number => (asPercent ? shareOf(v) : v);
  const dec = decimals ?? (asPercent ? 0 : Math.max(...data.map((d) => decimalsOf(d.value))));

  // Slice angles.
  let acc = 0;
  const slices = data.map((d, i) => {
    const a0 = (acc / total) * TAU;
    acc += Math.max(0, d.value);
    const a1 = (acc / total) * TAU;
    const color = d.color ? sliceColorToken[d.color] : seriesPalette[i % seriesPalette.length];
    return { ...d, a0, a1, color, i };
  });

  const explodeStart = sweepStart + sweepFrames - 6;
  const explodeP = explode === undefined ? 0 : progressAt(frame, fps, explodeStart, 'bouncy');
  const pad = 0.05; // visible gaps between slices
  const arcGen = d3Arc<{ a0: number; a1: number }>()
    .innerRadius(innerR)
    .outerRadius(outerR)
    .startAngle((d) => d.a0)
    .endAngle((d) => d.a1)
    .padAngle(pad)
    .cornerRadius((outerR - innerR) / 2); // fully rounded slice ends

  const exploded = explode !== undefined ? slices[explode] : undefined;
  const cValue = centerValue ?? (exploded ? displayOf(exploded.value) : asPercent ? 100 : total);
  const cDec = centerValue !== undefined ? decimalsOf(centerValue) : dec;
  const cLabel = centerLabel ?? exploded?.label;
  const centerCount = countProgress(frame, sweepStart + 6, sweepFrames);

  const legendGap = theme.space(8);
  const swatch = theme.space(3);

  const ring = (
    <svg width={size} height={size} viewBox={`${-size / 2} ${-size / 2} ${size} ${size}`} style={{ overflow: 'visible', flexShrink: 0 }}>
      {/* Track */}
      <circle r={(outerR + innerR) / 2} fill="none" stroke={`color-mix(in srgb, ${theme.colors.text} 5%, transparent)`} strokeWidth={outerR - innerR} opacity={enter} />
      {slices.map((s) => {
        const end = Math.min(s.a1, sweepAngle);
        if (end <= s.a0) return null;
        const isEx = s.i === explode;
        const mid = (s.a0 + s.a1) / 2;
        const push = isEx ? explodeP * theme.space(3) : 0;
        const dx = Math.sin(mid) * push;
        const dy = -Math.cos(mid) * push;
        const dim = explode !== undefined && !isEx ? 1 - 0.2 * Math.min(1, explodeP) : 1;
        return (
          <path
            key={`${s.label}-${s.i}`}
            d={arcGen({ a0: s.a0, a1: end }) ?? ''}
            fill={s.color}
            opacity={dim}
            transform={`translate(${dx} ${dy}) scale(${isEx ? 1 + 0.04 * Math.min(1, explodeP) : 1})`}
            style={isEx ? { filter: `drop-shadow(0 0 ${18 * Math.min(1, explodeP)}px ${s.color})` } : undefined}
          />
        );
      })}
      {/* Center */}
      <foreignObject x={-innerR} y={-innerR} width={innerR * 2} height={innerR * 2}>
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            opacity: enter,
          }}
        >
          <div
            style={{
              color: exploded ? exploded.color : theme.colors.text,
              fontFamily: theme.fonts.heading,
              fontSize: Math.min(theme.fontSizes.display, innerR * 0.62),
              fontWeight: theme.fontWeights.bold,
              lineHeight: 1,
              letterSpacing: theme.letterSpacing.tight,
            }}
          >
            <StableNumber value={cValue} progress={centerCount} decimals={cDec} />
            <span style={{ fontSize: '0.55em' }}>{suffix}</span>
          </div>
          {cLabel && (
            <div
              style={{
                marginTop: theme.space(1),
                maxWidth: innerR * 1.5,
                color: theme.colors.textMuted,
                fontFamily: theme.fonts.body,
                fontSize: theme.fontSizes.label,
                fontWeight: theme.fontWeights.medium,
                lineHeight: theme.lineHeights.snug,
              }}
            >
              {cLabel}
            </div>
          )}
        </div>
      </foreignObject>
    </svg>
  );

  const legendEl =
    legend === 'none' ? null : (
      <div
        style={{
          display: 'flex',
          flexDirection: legend === 'right' ? 'column' : 'row',
          flexWrap: legend === 'bottom' ? 'wrap' : 'nowrap',
          justifyContent: 'center',
          gap: legend === 'right' ? theme.space(3) : `${theme.space(2)}px ${theme.space(5)}px`,
          fontFamily: theme.fonts.body,
        }}
      >
        {slices.map((s) => {
          // Each legend row arrives as the sweep reaches its slice.
          const at = sweepStart + countTimeOf(s.a0 / TAU) * sweepFrames;
          const p = progressAt(frame, fps, at, 'snappy');
          const isEx = s.i === explode;
          const dim = explode !== undefined && !isEx ? 1 - 0.4 * Math.min(1, explodeP) : 1;
          return (
            <div
              key={`lg-${s.label}-${s.i}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: theme.space(2),
                opacity: Math.min(1, p) * dim,
                transform: `translateX(${(1 - p) * 24}px)`,
              }}
            >
              <div style={{ width: swatch, height: swatch, borderRadius: theme.radius / 3, backgroundColor: s.color, flexShrink: 0 }} />
              <span
                style={{
                  color: isEx ? theme.colors.text : theme.colors.textMuted,
                  fontSize: theme.fontSizes.label,
                  fontWeight: isEx ? theme.fontWeights.semibold : theme.fontWeights.medium,
                }}
              >
                {s.label}
              </span>
              <span
                style={{
                  marginLeft: 'auto',
                  paddingLeft: theme.space(3),
                  color: theme.colors.text,
                  fontSize: theme.fontSizes.label,
                  fontWeight: theme.fontWeights.bold,
                  ...tabularNums,
                }}
              >
                {formatNumber(displayOf(s.value), dec)}
                {suffix}
              </span>
            </div>
          );
        })}
      </div>
    );

  return (
    <div
      style={{
        display: 'inline-flex',
        flexDirection: legend === 'bottom' ? 'column' : 'row',
        alignItems: 'center',
        gap: legendGap,
        opacity: 1 - exit,
        transform: `translateY(${exit * 12}px)`,
      }}
    >
      {ring}
      {legendEl}
    </div>
  );
};

export default DonutRing;
