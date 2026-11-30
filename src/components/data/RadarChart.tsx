import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { decimalsOf, withAlpha } from './numbers';
import { chartRootStyle, LEGEND_H, legendWidth, makeFormatter, niceScale, seriesColorAt, SvgLegend, textStyle, textWidth } from './chartKit';
import type { LineSeries } from './MultiLineGraph';

export const manifest: ComponentManifest = {
  name: 'radar-chart',
  group: 'data',
  oneLine: 'A spider web of 5–8 axes with 1–2 profile shapes growing from the center',
  useWhen: 'a profile across 5–8 qualities, or two profiles compared (e.g. skills of two candidates)',
  notIf: 'fewer than 5 measures → grouped-bar; exact values matter → bar-chart',
  slots: ['axes[]', 'series[{name, values[], color?}]', 'max?', 'suffix?'],
  options: { rings: ['3', '4', '5'], values: ['on', 'off'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: 3,
  recall: true,
};

export interface RadarChartProps extends LifecycleProps {
  /** 5–8 axis names, clockwise from the top. */
  axes: string[];
  /** 1–2 series, one value per axis. */
  series: LineSeries[];
  width: number;
  height: number;
  /** Outer ring value. Default: a nice round number above the largest value. */
  max?: number;
  rings?: number;
  prefix?: string;
  suffix?: string;
  /** Print the value at each vertex (first series only). */
  values?: boolean;
  legend?: boolean;
}

export const RadarChart: React.FC<RadarChartProps> = ({
  axes,
  series,
  width,
  height,
  max,
  rings = 4,
  prefix = '',
  suffix = '',
  values = false,
  legend,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const k = axes.length;
  if (k < 3 || series.length === 0) return null;

  const showLegend = legend ?? series.length > 1;
  const colors = series.map((s, j) => seriesColorAt(j, s.color));
  const all = series.flatMap((s) => s.values);
  const outer = max ?? niceScale(0, Math.max(...all), rings).max;
  const dec = Math.max(...all.map(decimalsOf));
  const fmt = makeFormatter(dec, prefix, suffix);

  const labelFont = theme.fontSizes.label;
  const legendH = showLegend ? LEGEND_H + theme.space(2) : 0;
  const labelW = Math.max(...axes.map((a) => textWidth(a, labelFont)));
  const r = Math.max(60, Math.min((height - legendH) / 2 - labelFont * 2, width / 2 - labelW - theme.space(4)));
  const cx = width / 2;
  const cy = legendH + (height - legendH) / 2;

  const angle = (i: number): number => (i / k) * Math.PI * 2;
  const pt = (i: number, rr: number): [number, number] => [cx + Math.sin(angle(i)) * rr, cy - Math.cos(angle(i)) * rr];
  const poly = (rr: (i: number) => number): string =>
    axes
      .map((_, i) => pt(i, rr(i)))
      .map(([x, y]) => `${x},${y}`)
      .join(' ');

  const webP = enter;
  const shapeStart = (j: number): number => startFrame + 14 + j * 14;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      {showLegend && (
        <SvgLegend
          items={series.map((s, j) => ({ label: s.name, color: colors[j] }))}
          x={cx - legendWidth(series.map((s, j) => ({ label: s.name, color: colors[j] }))) / 2}
          opacityOf={(j) => Math.min(1, progressAt(frame, fps, shapeStart(j) - 4, 'snappy')) * enter}
        />
      )}

      {/* Web: rings + spokes */}
      <g opacity={webP}>
        {Array.from({ length: rings }, (_, ri) => {
          const f = (ri + 1) / rings;
          return (
            <polygon
              key={`r-${ri}`}
              points={poly(() => r * f * (0.85 + 0.15 * webP))}
              fill={ri === rings - 1 ? withAlpha(theme.colors.surface, 0.6) : 'none'}
              stroke={theme.colors.border}
              strokeWidth={ri === rings - 1 ? theme.strokeWidth / 2 : theme.strokeWidth / 2}
              strokeDasharray={ri === rings - 1 ? undefined : `${theme.strokeWidth} ${theme.strokeWidth * 3}`}
              strokeLinecap={theme.lineCap}
            />
          );
        })}
        {axes.map((_, i) => {
          const [x, y] = pt(i, r * webP);
          return <line key={`s-${i}`} x1={cx} y1={cy} x2={x} y2={y} stroke={theme.colors.border} strokeWidth={theme.strokeWidth / 2} />;
        })}
      </g>

      {/* Axis labels */}
      {axes.map((a, i) => {
        const s = Math.sin(angle(i));
        const c = Math.cos(angle(i));
        const [x, y] = pt(i, r + theme.space(2.5));
        const anchor = s > 0.3 ? 'start' : s < -0.3 ? 'end' : 'middle';
        const dy = c > 0.3 ? -labelFont * 0.3 : c < -0.3 ? labelFont * 0.95 : labelFont * 0.35;
        const p = progressAt(frame, fps, startFrame + 4 + i * 3, 'snappy');
        return (
          <text
            key={`a-${i}`}
            x={x}
            y={y + dy}
            textAnchor={anchor}
            fill={theme.colors.text}
            opacity={Math.min(1, p)}
            style={textStyle(labelFont, theme.fontWeights.semibold)}
          >
            {a}
          </text>
        );
      })}

      {/* Series shapes grow from the center */}
      {series.map((s, j) => {
        const p = progressAt(frame, fps, shapeStart(j));
        const rr = (i: number): number => (Math.min(outer, Math.max(0, s.values[i] ?? 0)) / outer) * r * p;
        return (
          <g key={`sh-${j}`}>
            <polygon
              points={poly(rr)}
              fill={withAlpha(colors[j], 0.22)}
              stroke={colors[j]}
              strokeWidth={theme.strokeWidth}
              strokeLinejoin={theme.lineJoin}
              opacity={Math.min(1, p * 3)}
            />
            {axes.map((_, i) => {
              const [x, y] = pt(i, rr(i));
              const dp = progressAt(frame, fps, shapeStart(j) + 10 + i * 2, 'bouncy');
              return (
                <circle
                  key={`v-${i}`}
                  cx={x}
                  cy={y}
                  r={theme.strokeWidth * 1.6 * Math.max(0, dp)}
                  fill={theme.colors.background}
                  stroke={colors[j]}
                  strokeWidth={theme.strokeWidth * 0.75}
                />
              );
            })}
          </g>
        );
      })}

      {/* Ring values along the top spoke, haloed and above the shapes so lines never cut them */}
      <g opacity={webP}>
        {Array.from({ length: rings }, (_, ri) => {
          const f = (ri + 1) / rings;
          return (
            <text
              key={`rv-${ri}`}
              x={cx + theme.space(1)}
              y={cy - r * f + theme.fontSizes.caption * 1.1}
              fill={theme.colors.textMuted}
              stroke={theme.colors.background}
              strokeWidth={theme.strokeWidth}
              paintOrder="stroke"
              strokeLinejoin={theme.lineJoin}
              style={textStyle(theme.fontSizes.caption)}
            >
              {fmt(outer * f)}
            </text>
          );
        })}
      </g>

      {/* Vertex values (first series) */}
      {values &&
        axes.map((_, i) => {
          const v = series[0].values[i] ?? 0;
          const p = progressAt(frame, fps, shapeStart(0) + 18 + i * 2, 'snappy');
          const [x, y] = pt(i, (Math.min(outer, v) / outer) * r + theme.space(3.5));
          return (
            <text
              key={`vv-${i}`}
              x={x}
              y={y + theme.fontSizes.caption * 0.35}
              textAnchor="middle"
              fill={colors[0]}
              opacity={Math.min(1, p)}
              style={textStyle(theme.fontSizes.caption, theme.fontWeights.bold)}
            >
              {fmt(v * Math.min(1, p))}
            </text>
          );
        })}
    </svg>
  );
};

export default RadarChart;
