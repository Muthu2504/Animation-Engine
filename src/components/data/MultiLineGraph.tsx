import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { curveLinear, curveMonotoneX, line as d3Line } from 'd3-shape';
import { theme } from '../../theme/theme';
import { lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { countProgress, countTimeOf, decimalsOf } from './numbers';
import {
  Baseline,
  chartRootStyle,
  LEGEND_H,
  labelStride,
  legendWidth,
  makeFormatter,
  niceScale,
  numberWidth,
  seriesColorAt,
  spreadLabels,
  SvgLegend,
  textStyle,
  textWidth,
  tickLabelWidth,
  YGrid,
  type ChartColor,
} from './chartKit';

export const manifest: ComponentManifest = {
  name: 'multi-line-graph',
  group: 'data',
  oneLine: '2–5 named lines drawing on in turn, with a legend and end labels',
  useWhen: 'comparing how 2–5 things change over the same time steps (e.g. temperature by month in 3 cities)',
  notIf: 'one or two lines → line-graph; few categories, no time → grouped-bar; parts of a total over time → stacked-area',
  slots: ['labels[]', 'series[{name, values[], color?}]', 'highlight?', 'prefix?', 'suffix?'],
  options: {
    curve: ['smooth', 'straight'],
    dots: ['on', 'off'],
    endLabels: ['value', 'name', 'both', 'none'],
    emphasis: ['highlight-series'],
  },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade', 'hero-fullbleed'],
  cost: '4 (+1 per series over 3)',
  recall: true,
};

export interface LineSeries {
  name: string;
  /** One value per x label. */
  values: number[];
  color?: ChartColor;
}

export interface MultiLineGraphProps extends LifecycleProps {
  /** X-axis labels (time steps). */
  labels: string[];
  /** 2–5 series. */
  series: LineSeries[];
  width: number;
  height: number;
  /** Series index to keep bright while the others dim (after all lines land). */
  highlight?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  curve?: 'smooth' | 'straight';
  dots?: boolean;
  /** What to print at each line's end (labels never collide). Default "value". */
  endLabels?: 'value' | 'name' | 'both' | 'none';
  legend?: boolean;
  minValue?: number;
  maxValue?: number;
  /** Frames for one line to draw across (fixed entrance length). */
  drawFrames?: number;
  /** Delay between consecutive lines starting to draw. */
  lineStagger?: number;
}

export const MultiLineGraph: React.FC<MultiLineGraphProps> = ({
  labels,
  series,
  width,
  height,
  highlight,
  prefix = '',
  suffix = '',
  decimals,
  curve = 'smooth',
  dots = true,
  endLabels = 'value',
  legend = true,
  minValue,
  maxValue,
  drawFrames = 54,
  lineStagger = 12,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const n = labels.length;
  if (n < 2 || series.length === 0) return null;

  const dec = decimals ?? Math.max(...series.flatMap((s) => s.values.map(decimalsOf)));
  const fmt = makeFormatter(dec, prefix, suffix);
  const colors = series.map((s, k) => seriesColorAt(k, s.color));
  const all = series.flatMap((s) => s.values.slice(0, n));
  const scale = niceScale(minValue ?? Math.min(0, ...all), maxValue ?? Math.max(...all), 4, minValue, maxValue);

  // ── Layout: [legend][plot][x labels], end labels on the right ──
  const labelFont = theme.fontSizes.label;
  const endFont = theme.fontSizes.label;
  const endTextOf = (k: number): string => {
    const last = series[k].values[n - 1] ?? 0;
    if (endLabels === 'name') return series[k].name;
    if (endLabels === 'both') return `${series[k].name} ${fmt(last)}`;
    return fmt(last);
  };
  const endW =
    endLabels === 'none'
      ? theme.space(3)
      : Math.max(
          ...series.map((_, k) =>
            endLabels === 'value' ? numberWidth(endTextOf(k), endFont) : textWidth(endTextOf(k), endFont) + theme.space(1),
          ),
        ) + theme.space(4);
  const left = tickLabelWidth(scale.ticks, (v) => fmt(v)) + theme.space(2);
  const right = endW;
  const legendH = legend ? LEGEND_H + theme.space(2) : 0;
  const top = legendH + theme.space(2);
  const bottom = labelFont * 2.2;
  const plotW = Math.max(1, width - left - right);
  const plotH = Math.max(1, height - top - bottom);
  const baselineY = top + plotH;

  const xAt = (i: number): number => left + (i / (n - 1)) * plotW;
  const yAt = (v: number): number => top + (1 - (v - scale.min) / (scale.max - scale.min || 1)) * plotH;

  const lineGen = d3Line<number>()
    .x((_, i) => xAt(i))
    .y((v) => yAt(v))
    .curve(curve === 'smooth' ? curveMonotoneX : curveLinear);

  // ── Timing ──
  const drawStartOf = (k: number): number => startFrame + 8 + k * lineStagger;
  const crossFrame = (k: number, i: number): number => drawStartOf(k) + countTimeOf(i / (n - 1)) * drawFrames;
  const landed = drawStartOf(series.length - 1) + drawFrames;
  const hlP = highlight === undefined ? 0 : Math.min(1, progressAt(frame, fps, landed));
  const dimOf = (k: number): number => (highlight === undefined || k === highlight ? 1 : 1 - 0.7 * hlP);

  // End labels: spread so they never overlap.
  const endYs = series.map((s) => yAt(s.values[n - 1] ?? 0));
  const spread = spreadLabels(endYs, endFont * 1.25, top, baselineY);

  const stride = labelStride(labels, plotW / (n - 1));
  const dotR = theme.strokeWidth * 1.75;
  const idBase = `mlg-${startFrame}-${n}-${series.length}`;
  // When the legend would overflow, start it at the plot's left edge anyway (it is sized for ≤5 short names).
  const legendX = Math.max(0, Math.min(left, width - legendWidth(series.map((s, k) => ({ label: s.name, color: colors[k] })))));

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      <defs>
        {series.map((_, k) => {
          const draw = countProgress(frame, drawStartOf(k), drawFrames);
          return (
            <clipPath key={k} id={`${idBase}-c${k}`}>
              <rect x={0} y={-height} width={draw > 0 ? left + draw * plotW + theme.strokeWidth * 2 : 0} height={height * 3} />
            </clipPath>
          );
        })}
      </defs>

      {legend && (
        <SvgLegend
          kind="line"
          items={series.map((s, k) => ({ label: s.name, color: colors[k] }))}
          x={legendX}
          opacityOf={(k) => Math.min(1, progressAt(frame, fps, drawStartOf(k) - 4, 'snappy')) * enter * (0.5 + 0.5 * dimOf(k))}
          emphasized={(k) => k === highlight && hlP > 0.5}
        />
      )}

      <YGrid ticks={scale.ticks} yAt={yAt} left={left} plotW={plotW} progress={enter} fmt={(v) => fmt(v)} baseline={scale.min} />
      {scale.min < 0 && scale.max > 0 && (
        <line x1={left} x2={left + plotW * enter} y1={yAt(0)} y2={yAt(0)} stroke={theme.colors.muted} strokeWidth={theme.strokeWidth / 2} opacity={enter} />
      )}
      <Baseline x={left} y={baselineY} w={plotW} progress={enter} />

      {/* X labels */}
      {labels.map((l, i) => {
        if (i % stride !== 0 && i !== n - 1) return null;
        if (i !== n - 1 && i % stride === 0 && n - 1 - i < stride && n - 1 - i > 0) return null; // keep room for the last label
        return (
          <text
            key={`x-${i}`}
            x={xAt(i)}
            y={baselineY + labelFont * 1.8}
            textAnchor="middle"
            fill={theme.colors.textMuted}
            opacity={linearAt(frame, crossFrame(0, i) - 4, 8)}
            style={textStyle(labelFont)}
          >
            {l}
          </text>
        );
      })}

      {/* Lines (highlighted one drawn last so it sits on top) */}
      {series
        .map((s, k) => ({ s, k }))
        .sort((a, b) => (a.k === highlight ? 1 : 0) - (b.k === highlight ? 1 : 0))
        .map(({ s, k }) => {
          const vals = s.values.slice(0, n);
          return (
            <g key={`l-${k}`} opacity={dimOf(k)}>
              <g clipPath={`url(#${idBase}-c${k})`}>
                <path
                  d={lineGen(vals) ?? ''}
                  fill="none"
                  stroke={colors[k]}
                  strokeWidth={theme.strokeWidth * (k === highlight ? 1.75 : 1.25)}
                  strokeLinejoin={theme.lineJoin}
                  strokeLinecap={theme.lineCap}
                />
              </g>
              {dots &&
                vals.map((v, i) => {
                  const p = progressAt(frame, fps, crossFrame(k, i), 'bouncy');
                  return (
                    <circle
                      key={`d-${i}`}
                      cx={xAt(i)}
                      cy={yAt(v)}
                      r={dotR * p}
                      fill={theme.colors.background}
                      stroke={colors[k]}
                      strokeWidth={theme.strokeWidth * 0.75}
                    />
                  );
                })}
            </g>
          );
        })}

      {/* End labels with short leaders when nudged */}
      {endLabels !== 'none' &&
        series.map((s, k) => {
          const p = progressAt(frame, fps, drawStartOf(k) + drawFrames - 6, 'snappy');
          const x0 = xAt(n - 1) + dotR + theme.space(1);
          const lx = xAt(n - 1) + theme.space(3);
          const ly = spread[k];
          const moved = Math.abs(ly - endYs[k]) > 2;
          return (
            <g key={`e-${k}`} opacity={Math.min(1, p * 1.5) * dimOf(k)}>
              {moved && (
                <line x1={x0} y1={endYs[k]} x2={lx - theme.space(0.5)} y2={ly} stroke={colors[k]} strokeWidth={theme.strokeWidth / 2} strokeLinecap={theme.lineCap} />
              )}
              <text x={lx} y={ly + endFont * 0.35} fill={colors[k]} style={textStyle(endFont, theme.fontWeights.bold)}>
                {endLabels === 'value' ? fmt((s.values[n - 1] ?? 0) * 1) : endTextOf(k)}
              </text>
            </g>
          );
        })}
    </svg>
  );
};

export default MultiLineGraph;
