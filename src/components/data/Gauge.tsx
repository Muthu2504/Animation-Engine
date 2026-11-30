import React from 'react';
import { interpolateColors, useCurrentFrame, useVideoConfig } from 'remotion';
import { arc as d3Arc } from 'd3-shape';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { countProgress, decimalsOf, formatNumber, StableNumber, tabularNums, withAlpha } from './numbers';

export const manifest: ComponentManifest = {
  name: 'gauge',
  group: 'data',
  oneLine: 'A semi-circle meter that sweeps to a value',
  useWhen: 'a score, level, risk or progress toward a target',
  notIf: 'parts of a whole → donut-ring; just the number matters → stat-counter',
  slots: ['value', 'label', 'min?', 'max?', 'target?', 'prefix?', 'suffix?'],
  options: { scale: ['neutral', 'good-high', 'good-low'], emphasis: ['target-tick'] },
  stagings: ['all-at-once', 'hero-fullbleed', 'focus-and-fade'],
  cost: 2,
  recall: true,
};

export interface GaugeProps extends LifecycleProps {
  value: number;
  label?: string;
  min?: number;
  max?: number;
  /** Draw a tick at a goal value, e.g. 95 (%). */
  target?: number;
  targetLabel?: string;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  /** Arc width in px (height is about half). */
  width: number;
  /**
   * neutral: primary fill. good-high: red→coral→green as it rises.
   * good-low: green→coral→red as it rises (risk, pollution).
   */
  scale?: 'neutral' | 'good-high' | 'good-low';
  sweepFrames?: number;
}

export const Gauge: React.FC<GaugeProps> = ({
  value,
  label,
  min = 0,
  max = 100,
  target,
  targetLabel,
  prefix = '',
  suffix = '',
  decimals,
  width,
  scale = 'neutral',
  sweepFrames = 54,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });

  const outerR = width / 2;
  const thick = outerR * 0.18;
  const innerR = outerR - thick;
  const cy = outerR; // arc center sits on the bottom edge of the arc box
  const span = max - min || 1;
  const frac = Math.min(1, Math.max(0, (value - min) / span));

  const sweepStart = startFrame + 6;
  const p = countProgress(frame, sweepStart, sweepFrames);
  const current = frac * p;
  const angleOf = (f: number): number => -Math.PI / 2 + f * Math.PI;

  const arcGen = d3Arc<{ a0: number; a1: number }>()
    .innerRadius(innerR)
    .outerRadius(outerR)
    .startAngle((d) => d.a0)
    .endAngle((d) => d.a1)
    .cornerRadius(thick / 2);

  const stops =
    scale === 'good-high'
      ? [theme.colors.negative, theme.colors.secondary, theme.colors.positive]
      : scale === 'good-low'
        ? [theme.colors.positive, theme.colors.secondary, theme.colors.negative]
        : null;
  // Hold each zone color, blending only near the zone edges (RGB mid-blends look muddy).
  const fill = stops
    ? interpolateColors(current, [0, 0.3, 0.4, 0.6, 0.7, 1], [stops[0], stops[0], stops[1], stops[1], stops[2], stops[2]])
    : theme.colors.primary;

  const dec = decimals ?? decimalsOf(value);
  const knobA = angleOf(current);
  const knobR = (innerR + outerR) / 2;
  const knobX = Math.sin(knobA) * knobR;
  const knobY = -Math.cos(knobA) * knobR;
  const knobP = progressAt(frame, fps, sweepStart, 'snappy');

  const targetP = progressAt(frame, fps, sweepStart + sweepFrames - 10, 'bouncy');
  const labelP = progressAt(frame, fps, startFrame + 14);
  const numberSize = Math.min(theme.fontSizes.display, innerR * 0.55);
  const tickFont = theme.fontSizes.label;
  const height = cy + tickFont * 2.4;

  return (
    <div
      style={{
        position: 'relative',
        width,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        opacity: 1 - exit,
        transform: `translateY(${exit * 12}px)`,
        fontFamily: theme.fonts.heading,
      }}
    >
      <svg width={width} height={height} viewBox={`${-outerR} 0 ${width} ${height}`} style={{ overflow: 'visible' }}>
        <g transform={`translate(0 ${cy})`}>
          {/* Track */}
          <path
            d={arcGen({ a0: angleOf(0), a1: angleOf(1) }) ?? ''}
            fill={theme.colors.surface}
            opacity={enter}
            transform={`scale(${0.9 + 0.1 * enter})`}
          />
          {/* Fill */}
          {current > 0.001 && <path d={arcGen({ a0: angleOf(0), a1: knobA }) ?? ''} fill={fill} />}
          {/* Knob at the leading edge */}
          <circle cx={knobX} cy={knobY} r={thick * 0.32 * knobP} fill={theme.colors.text} />
          {/* Target tick */}
          {target !== undefined && (() => {
            const tf = Math.min(1, Math.max(0, (target - min) / span));
            const a = angleOf(tf);
            const r0 = innerR - theme.space(2);
            const r1 = outerR + theme.space(2);
            const s = Math.min(1, targetP);
            const tx = Math.sin(a) * (r1 + theme.space(1));
            const ty = -Math.cos(a) * (r1 + theme.space(1));
            return (
              <g opacity={s}>
                <line
                  x1={Math.sin(a) * r0}
                  y1={-Math.cos(a) * r0}
                  x2={Math.sin(a) * (r0 + (r1 - r0) * targetP)}
                  y2={-Math.cos(a) * (r0 + (r1 - r0) * targetP)}
                  stroke={theme.colors.text}
                  strokeWidth={theme.strokeWidth}
                  strokeLinecap={theme.lineCap}
                />
                <text
                  x={tx}
                  y={ty - theme.space(1)}
                  textAnchor={tf > 0.55 ? 'start' : tf < 0.45 ? 'end' : 'middle'}
                  fill={theme.colors.text}
                  style={{ fontFamily: theme.fonts.body, fontSize: theme.fontSizes.caption, fontWeight: theme.fontWeights.semibold, ...tabularNums }}
                >
                  {targetLabel ?? `Target ${prefix}${formatNumber(target, decimalsOf(target))}${suffix}`}
                </text>
              </g>
            );
          })()}
          {/* Min / max */}
          {[
            { v: min, x: -(innerR + outerR) / 2 },
            { v: max, x: (innerR + outerR) / 2 },
          ].map((t) => (
            <text
              key={t.x}
              x={t.x}
              y={tickFont * 1.5}
              textAnchor="middle"
              fill={theme.colors.textMuted}
              opacity={enter}
              style={{ fontFamily: theme.fonts.body, fontSize: tickFont, fontWeight: theme.fontWeights.medium, ...tabularNums }}
            >
              {prefix}
              {formatNumber(t.v, decimalsOf(t.v))}
              {suffix}
            </text>
          ))}
        </g>
      </svg>
      {/* Value sits in the bowl of the arc */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: cy - numberSize * 1.05,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'baseline',
          color: theme.colors.text,
          fontSize: numberSize,
          fontWeight: theme.fontWeights.bold,
          lineHeight: 1,
          letterSpacing: theme.letterSpacing.tight,
          opacity: enter,
        }}
      >
        {prefix && <span style={{ fontSize: numberSize * 0.55 }}>{prefix}</span>}
        <StableNumber value={value} from={min} progress={p} decimals={dec} />
        {suffix && <span style={{ fontSize: numberSize * 0.55, color: stops ? fill : theme.colors.primary }}>{suffix}</span>}
      </div>
      {label && (
        <div
          style={{
            marginTop: theme.space(1),
            padding: `${theme.space(1)}px ${theme.space(3)}px`,
            borderRadius: theme.radius,
            backgroundColor: withAlpha(theme.colors.surface, 0.8),
            color: theme.colors.textMuted,
            fontFamily: theme.fonts.body,
            fontSize: theme.fontSizes.body,
            fontWeight: theme.fontWeights.medium,
            textAlign: 'center',
            opacity: labelP * (1 - exit),
            transform: `translateY(${(1 - labelP) * 20}px)`,
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

export default Gauge;
