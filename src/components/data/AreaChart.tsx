import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import {
  area as d3Area,
  curveLinear,
  curveMonotoneX,
  line as d3Line,
  stack as d3Stack,
  stackOffsetExpand,
  stackOffsetNone,
} from 'd3-shape';
import { theme } from '../../theme/theme';
import { lifecycle, linearAt, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { countProgress, countTimeOf, decimalsOf, withAlpha } from './numbers';
import {
  Baseline,
  chartRootStyle,
  LEGEND_H,
  labelStride,
  makeFormatter,
  niceScale,
  numberWidth,
  seriesColorAt,
  spreadLabels,
  SvgLegend,
  textStyle,
  tickLabelWidth,
  YGrid,
} from './chartKit';
import type { LineSeries } from './MultiLineGraph';

export const manifest: ComponentManifest = {
  name: 'area-chart',
  group: 'data',
  oneLine: 'Filled areas that draw on left to right to show volume over time',
  useWhen: 'showing how big an amount is over time, 1–3 overlapping series (e.g. website traffic by hour)',
  notIf: 'parts of a total over time → stacked-area; 4+ series or exact comparison → multi-line-graph',
  slots: ['labels[]', 'series[{name, values[], color?}]', 'prefix?', 'suffix?'],
  options: { curve: ['smooth', 'straight'], endValues: ['on', 'off'] },
  stagings: ['all-at-once', 'build-up', 'hero-fullbleed'],
  cost: '3 (+1 per series over 1)',
  recall: true,
};

export const stackedAreaManifest: ComponentManifest = {
  name: 'stacked-area',
  group: 'data',
  oneLine: 'Stacked bands that draw on left to right — a total and its parts over time',
  useWhen: 'how a total and its 2–5 parts change over time (e.g. energy mix by year); asPercent for share over time',
  notIf: 'only a few time points → stacked-bar; parts do not add up → multi-line-graph',
  slots: ['labels[]', 'series[{name, values[], color?}]', 'prefix?', 'suffix?'],
  options: { asPercent: ['on', 'off'], curve: ['smooth', 'straight'], endValues: ['on', 'off'] },
  stagings: ['all-at-once', 'build-up', 'hero-fullbleed'],
  cost: '4',
  recall: true,
};

interface AreaBaseProps extends LifecycleProps {
  labels: string[];
  series: LineSeries[];
  width: number;
  height: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  curve?: 'smooth' | 'straight';
  legend?: boolean;
  /** Final value of each series beside the right edge (collision-free). Default true. */
  endValues?: boolean;
  maxValue?: number;
  /** Frames for the reveal to sweep across (fixed entrance length). */
  drawFrames?: number;
}

export type AreaChartProps = AreaBaseProps;

export interface StackedAreaProps extends AreaBaseProps {
  /** Normalise every column to 100% (share over time). */
  asPercent?: boolean;
}

const AreaFrame: React.FC<
  AreaBaseProps & {
    stacked: boolean;
    asPercent?: boolean;
  }
> = ({
  labels,
  series,
  width,
  height,
  prefix = '',
  suffix = '',
  decimals,
  curve = 'smooth',
  legend,
  endValues = true,
  maxValue,
  drawFrames = 60,
  stacked,
  asPercent = false,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const n = labels.length;
  const m = series.length;
  if (n < 2 || m === 0) return null;

  const showLegend = legend ?? (stacked || m > 1);
  const dec = asPercent ? (decimals ?? 0) : (decimals ?? Math.max(...series.flatMap((s) => s.values.map(decimalsOf))));
  const fmt = asPercent ? makeFormatter(dec, '', '%') : makeFormatter(dec, prefix, suffix);
  const colors = series.map((s, k) => seriesColorAt(k, s.color));

  // ── Data → layers [k][i] = [y0, y1] ──
  const rows = labels.map((_, i) => Object.fromEntries(series.map((s, k) => [k, Math.max(0, s.values[i] ?? 0)])) as Record<number, number>);
  const layers: [number, number][][] = stacked
    ? d3Stack<Record<number, number>, number>()
        .keys(series.map((_, k) => k))
        .offset(asPercent ? stackOffsetExpand : stackOffsetNone)(rows)
        .map((layer) => layer.map((pt) => [pt[0] * (asPercent ? 100 : 1), pt[1] * (asPercent ? 100 : 1)] as [number, number]))
    : series.map((s) => labels.map((_, i) => [0, s.values[i] ?? 0] as [number, number]));
  const top1 = Math.max(...layers.flatMap((l) => l.map((p) => p[1])));
  const scale = asPercent ? niceScale(0, 100, 4, 0, 100) : niceScale(0, maxValue ?? top1, 4, 0, maxValue);

  // ── Layout ──
  const labelFont = theme.fontSizes.label;
  const endFont = theme.fontSizes.label;
  const endVal = (k: number): number => (stacked ? layers[k][n - 1][1] - layers[k][n - 1][0] : layers[k][n - 1][1]);
  const endW = endValues ? Math.max(...series.map((_, k) => numberWidth(fmt(endVal(k)), endFont))) + theme.space(4) : theme.space(3);
  const left = tickLabelWidth(scale.ticks, (v) => fmt(v)) + theme.space(2);
  const legendH = showLegend ? LEGEND_H + theme.space(2) : 0;
  const top = legendH + theme.space(2);
  const bottom = labelFont * 2.2;
  const plotW = Math.max(1, width - left - endW);
  const plotH = Math.max(1, height - top - bottom);
  const baselineY = top + plotH;
  const xAt = (i: number): number => left + (i / (n - 1)) * plotW;
  const yAt = (v: number): number => top + (1 - (v - scale.min) / (scale.max - scale.min || 1)) * plotH;

  const curveF = curve === 'smooth' ? curveMonotoneX : curveLinear;
  const areaGen = d3Area<[number, number]>()
    .x((_, i) => xAt(i))
    .y0((p) => yAt(p[0]))
    .y1((p) => yAt(p[1]))
    .curve(curveF);
  const lineGen = d3Line<[number, number]>()
    .x((_, i) => xAt(i))
    .y((p) => yAt(p[1]))
    .curve(curveF);

  // ── Timing: overlapping areas draw in turn; stacked bands reveal together ──
  const seriesStagger = stacked ? 0 : 10;
  const drawStartOf = (k: number): number => startFrame + 8 + k * seriesStagger;
  const crossFrame = (i: number): number => drawStartOf(0) + countTimeOf(i / (n - 1)) * drawFrames;
  const idBase = `ac-${stacked ? 's' : 'o'}-${startFrame}-${n}-${m}`;

  // End values: mid-band for stacked, top of line for overlapping.
  const endYs = series.map((_, k) => (stacked ? yAt((layers[k][n - 1][0] + layers[k][n - 1][1]) / 2) : yAt(layers[k][n - 1][1])));
  const spread = spreadLabels(endYs, endFont * 1.25, top, baselineY);
  const stride = labelStride(labels, plotW / (n - 1));

  // Draw back-to-front: overlapping → largest first so smaller areas stay visible.
  const order = series.map((_, k) => k);
  if (!stacked) order.sort((a, b) => Math.max(...layers[b].map((p) => p[1])) - Math.max(...layers[a].map((p) => p[1])));

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      <defs>
        {series.map((_, k) => {
          const draw = countProgress(frame, drawStartOf(k), drawFrames);
          return (
            <React.Fragment key={k}>
              <clipPath id={`${idBase}-c${k}`}>
                <rect x={0} y={-height} width={draw > 0 ? left + draw * plotW + theme.strokeWidth : 0} height={height * 3} />
              </clipPath>
              <linearGradient id={`${idBase}-g${k}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={colors[k]} stopOpacity={stacked ? 0.9 : 0.45} />
                <stop offset="100%" stopColor={colors[k]} stopOpacity={stacked ? 0.7 : 0.04} />
              </linearGradient>
            </React.Fragment>
          );
        })}
      </defs>

      {showLegend && (
        <SvgLegend
          items={series.map((s, k) => ({ label: s.name, color: colors[k] }))}
          x={left}
          opacityOf={(k) => Math.min(1, progressAt(frame, fps, drawStartOf(k) - 4 + k * (stacked ? 4 : 0), 'snappy')) * enter}
        />
      )}

      <YGrid ticks={scale.ticks} yAt={yAt} left={left} plotW={plotW} progress={enter} fmt={(v) => fmt(v)} baseline={scale.min} />

      {order.map((k) => (
        <g key={`a-${k}`} clipPath={`url(#${idBase}-c${k})`}>
          <path d={areaGen(layers[k]) ?? ''} fill={`url(#${idBase}-g${k})`} />
          <path
            d={lineGen(layers[k]) ?? ''}
            fill="none"
            stroke={stacked ? withAlpha(theme.colors.background, 0.9) : colors[k]}
            strokeWidth={stacked ? theme.strokeWidth / 2 : theme.strokeWidth * 1.25}
            strokeLinejoin={theme.lineJoin}
            strokeLinecap={theme.lineCap}
          />
        </g>
      ))}

      <Baseline x={left} y={baselineY} w={plotW} progress={enter} />

      {labels.map((l, i) => {
        if (i % stride !== 0 && i !== n - 1) return null;
        if (i !== n - 1 && n - 1 - i < stride && n - 1 - i > 0) return null;
        return (
          <text
            key={`x-${i}`}
            x={xAt(i)}
            y={baselineY + labelFont * 1.8}
            textAnchor="middle"
            fill={theme.colors.textMuted}
            opacity={linearAt(frame, crossFrame(i) - 4, 8)}
            style={textStyle(labelFont)}
          >
            {l}
          </text>
        );
      })}

      {endValues &&
        series.map((_, k) => {
          const p = progressAt(frame, fps, drawStartOf(k) + drawFrames - 6, 'snappy');
          return (
            <text
              key={`e-${k}`}
              x={xAt(n - 1) + theme.space(2)}
              y={spread[k] + endFont * 0.35}
              fill={colors[k]}
              opacity={Math.min(1, p * 1.5)}
              style={textStyle(endFont, theme.fontWeights.bold)}
            >
              {fmt(endVal(k))}
            </text>
          );
        })}
    </svg>
  );
};

export const AreaChart: React.FC<AreaChartProps> = (props) => <AreaFrame {...props} stacked={false} />;

export const StackedArea: React.FC<StackedAreaProps> = (props) => <AreaFrame {...props} stacked />;

export default AreaChart;
