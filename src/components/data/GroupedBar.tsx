import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, staggerStart, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { decimalsOf } from './numbers';
import {
  chartRootStyle,
  LEGEND_H,
  labelStride,
  makeFormatter,
  numberWidth,
  roundedRectPath,
  seriesColorAt,
  SvgLegend,
  textStyle,
} from './chartKit';
import type { BarSeries } from './StackedBar';

export const manifest: ComponentManifest = {
  name: 'grouped-bar',
  group: 'data',
  oneLine: 'Side-by-side bars comparing 2–4 series in each category',
  useWhen: 'comparing the same 2–4 groups across categories (e.g. test scores by subject, boys vs girls)',
  notIf: 'one series → bar-chart; parts that add to a total → stacked-bar; many time points → multi-line-graph',
  slots: ['categories[]', 'series[{name, values[], color?}]', 'highlight?', 'prefix?', 'suffix?'],
  options: { values: ['on', 'off'], emphasis: ['highlight-series'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: '3 (+1 per category over 5)',
  recall: true,
};

export interface GroupedBarProps extends LifecycleProps {
  categories: string[];
  /** 2–4 series, drawn left → right inside each group. */
  series: BarSeries[];
  width: number;
  height: number;
  /** Series index to keep bright while the others dim (after the bars land). */
  highlight?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  maxValue?: number;
  /** Value labels above bars (shown where they fit). Default true. */
  values?: boolean;
  legend?: boolean;
  staggerFrames?: number;
}

/** Group width as a fraction of its slot. */
const GROUP_FILL_RATIO = 0.78;

export const GroupedBar: React.FC<GroupedBarProps> = ({
  categories,
  series,
  width,
  height,
  highlight,
  prefix = '',
  suffix = '',
  decimals,
  maxValue,
  values = true,
  legend = true,
  staggerFrames = 6,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const n = categories.length;
  const m = series.length;
  if (n === 0 || m === 0) return null;

  const valueFont = theme.fontSizes.label;
  const labelFont = theme.fontSizes.label;
  const dec = decimals ?? Math.max(...series.flatMap((s) => s.values.map(decimalsOf)));
  const fmt = makeFormatter(dec, prefix, suffix);
  const colors = series.map((s, j) => seriesColorAt(j, s.color));
  const valueOf = (j: number, i: number): number => Math.max(0, series[j].values[i] ?? 0);
  const scaleMax = Math.max(maxValue ?? Math.max(...series.flatMap((s) => s.values)), Number.EPSILON);

  const legendH = legend ? LEGEND_H + theme.space(2) : 0;
  const top = legendH + (values ? valueFont * 1.7 : theme.space(2));
  const bottom = labelFont * 2;
  const plotH = Math.max(1, height - top - bottom);
  const baselineY = top + plotH;
  const slot = width / n;
  const groupW = slot * GROUP_FILL_RATIO;
  const innerGap = theme.space(1);
  const barW = (groupW - innerGap * (m - 1)) / m;
  const stride = labelStride(categories, slot);

  const barStart = (i: number, j: number): number => staggerStart(startFrame + 4, i, staggerFrames) + j * 3;
  const landed = barStart(n - 1, m - 1) + 20;
  const hlP = highlight === undefined ? 0 : Math.min(1, progressAt(frame, fps, landed));
  const dimOf = (j: number): number => (highlight === undefined || j === highlight ? 1 : 1 - 0.65 * hlP);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      {legend && (
        <SvgLegend
          items={series.map((s, j) => ({ label: s.name, color: colors[j] }))}
          x={(slot - groupW) / 2}
          opacityOf={(j) => Math.min(1, progressAt(frame, fps, startFrame + j * 4, 'snappy')) * enter * (0.5 + 0.5 * dimOf(j))}
          emphasized={(j) => j === highlight && hlP > 0.5}
        />
      )}
      {categories.map((cat, i) => {
        const gx = i * slot + (slot - groupW) / 2;
        return (
          <g key={`g-${cat}-${i}`}>
            {series.map((_, j) => {
              const v = valueOf(j, i);
              const p = progressAt(frame, fps, barStart(i, j));
              const h = (v / scaleMax) * plotH * p;
              const x = gx + j * (barW + innerGap);
              const y = baselineY - h;
              const finalText = fmt(v);
              const fits = barW >= numberWidth(finalText, valueFont) - theme.space(1);
              const isHl = j === highlight;
              return (
                <g key={`b-${j}`} opacity={dimOf(j)}>
                  <path d={roundedRectPath(x, y, barW, h, [theme.radius, theme.radius, 0, 0])} fill={colors[j]} />
                  {values && fits && (
                    <text
                      x={x + barW / 2}
                      y={y - valueFont * 0.5}
                      textAnchor="middle"
                      fill={isHl && hlP > 0.5 ? colors[j] : theme.colors.text}
                      opacity={Math.min(1, p * 4)}
                      style={textStyle(valueFont, theme.fontWeights.bold, theme.fonts.heading)}
                    >
                      {fmt(v * p)}
                    </text>
                  )}
                </g>
              );
            })}
            {i % stride === 0 && (
              <text
                x={i * slot + slot / 2}
                y={baselineY + labelFont * 1.4}
                textAnchor="middle"
                fill={theme.colors.textMuted}
                opacity={Math.min(1, progressAt(frame, fps, barStart(i, 0), 'snappy') * 2)}
                style={textStyle(labelFont)}
              >
                {cat}
              </text>
            )}
          </g>
        );
      })}
      <line x1={0} x2={width} y1={baselineY} y2={baselineY} stroke={theme.colors.border} strokeWidth={theme.strokeWidth} />
    </svg>
  );
};

export default GroupedBar;
