import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { withAlpha } from './numbers';
import { AxisTitle, Baseline, chartRootStyle, inkOn, seriesColorAt, SvgLegend, textStyle, textWidth, XGrid, YGrid } from './chartKit';
import { groupsOf, xyLayout, type AxisFormat } from './ScatterPlot';

export const manifest: ComponentManifest = {
  name: 'bubble-chart',
  group: 'data',
  oneLine: 'Scatter of sized bubbles — position shows two values, size a third',
  useWhen: 'comparing items on three measures at once (e.g. countries: income vs life expectancy, sized by population)',
  notIf: 'only two measures → scatter-plot; sizes alone matter → treemap',
  slots: ['points[{x, y, size, label?, group?}]', 'xLabel?', 'yLabel?', 'sizeLabel?', 'x/y prefix/suffix?'],
  options: { colorBy: ['group', 'single'] },
  stagings: ['all-at-once', 'build-up', 'hero-fullbleed'],
  cost: 4,
  recall: true,
};

export interface BubblePoint {
  x: number;
  y: number;
  /** Encoded as bubble AREA. */
  size: number;
  label?: string;
  group?: string;
}

export interface BubbleChartProps extends LifecycleProps {
  points: BubblePoint[];
  width: number;
  height: number;
  xLabel?: string;
  yLabel?: string;
  /** Caption for what bubble size means, e.g. "Bubble size = population". */
  sizeLabel?: string;
  xFormat?: AxisFormat;
  yFormat?: AxisFormat;
  /** Radius of the largest bubble in px. Default ≈ 11% of plot height. */
  maxRadius?: number;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
}

export const BubbleChart: React.FC<BubbleChartProps> = ({
  points,
  width,
  height,
  xLabel,
  yLabel,
  sizeLabel,
  xFormat = {},
  yFormat = {},
  maxRadius,
  xMin,
  xMax,
  yMin,
  yMax,
  startFrame = 0,
  exitFrame,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { enter, exit } = lifecycle(frame, fps, { startFrame, exitFrame });
  const n = points.length;
  if (n === 0) return null;

  const groups = groupsOf(points);
  const colorOf = (p: BubblePoint): string => (p.group === undefined ? theme.colors.primary : seriesColorAt(groups.indexOf(p.group)));
  const hasLegend = groups.length > 1 || sizeLabel !== undefined;
  const rMaxGuess = maxRadius ?? (height - theme.space(20)) * 0.1;
  const L = xyLayout({
    width,
    height,
    xs: points.map((p) => p.x),
    ys: points.map((p) => p.y),
    xFormat,
    yFormat,
    xLabel,
    yLabel,
    legend: hasLegend,
    topExtra: theme.space(2),
    pad: 0,
    inset: rMaxGuess * 0.75,
    xMin,
    xMax,
    yMin,
    yMax,
  });
  const baselineY = L.top + L.plotH;
  const maxSize = Math.max(...points.map((p) => Math.max(0, p.size)), Number.EPSILON);
  const rMax = rMaxGuess;
  const rOf = (p: BubblePoint): number => Math.sqrt(Math.max(0, p.size) / maxSize) * rMax;

  // Pop left → right; draw biggest first so small bubbles stay on top.
  const byX = points.map((_, i) => i).sort((a, b) => points[a].x - points[b].x);
  const rank = new Array<number>(n);
  byX.forEach((idx, k) => {
    rank[idx] = k;
  });
  const stagger = Math.min(4, 50 / n);
  const popAt = (i: number): number => startFrame + 10 + rank[i] * stagger;
  const drawOrder = points.map((_, i) => i).sort((a, b) => points[b].size - points[a].size);

  const legendItems = groups.length > 1 ? groups.map((g, k) => ({ label: g, color: seriesColorAt(k) })) : [];

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      {legendItems.length > 0 && (
        <SvgLegend items={legendItems} x={L.left} opacityOf={(k) => Math.min(1, progressAt(frame, fps, startFrame + k * 4, 'snappy')) * enter} />
      )}
      {sizeLabel && (
        <g opacity={enter}>
          <circle cx={width - theme.space(3)} cy={theme.fontSizes.label * 0.6} r={theme.space(1.5)} fill="none" stroke={theme.colors.textMuted} strokeWidth={theme.strokeWidth / 2} />
          <text
            x={width - theme.space(6)}
            y={theme.fontSizes.label * 0.6 + theme.fontSizes.caption * 0.35}
            textAnchor="end"
            fill={theme.colors.textMuted}
            style={textStyle(theme.fontSizes.caption)}
          >
            {sizeLabel}
          </text>
        </g>
      )}
      <YGrid ticks={L.ys.ticks} yAt={L.yAt} left={L.left} plotW={L.plotW} progress={enter} fmt={(v) => L.fyTick(v)} baseline={L.ys.min} />
      <XGrid ticks={L.xs.ticks} xAt={L.xAt} top={L.top} plotH={L.plotH} progress={enter} fmt={(v) => L.fxTick(v)} skip={L.xs.min} />
      <Baseline x={L.left} y={baselineY} w={L.plotW} progress={enter} />
      <Baseline x={L.left} y={L.top} w={L.plotH} progress={enter} vertical />
      {yLabel && <AxisTitle x={theme.fontSizes.caption * 0.8} y={L.top + L.plotH / 2} text={yLabel} opacity={enter} rotate />}
      {xLabel && <AxisTitle x={L.left + L.plotW / 2} y={height - theme.fontSizes.caption * 0.3} text={xLabel} opacity={enter} />}

      {drawOrder.map((i) => {
        const p = points[i];
        const pr = progressAt(frame, fps, popAt(i), 'bouncy');
        const color = colorOf(p);
        return (
          <circle
            key={`b-${i}`}
            cx={L.xAt(p.x)}
            cy={L.yAt(p.y)}
            r={rOf(p) * Math.max(0, pr)}
            fill={withAlpha(color, 0.78)}
            stroke={color}
            strokeWidth={theme.strokeWidth / 2}
          />
        );
      })}
      {/* Labels sit above every bubble so overlaps never hide them. */}
      {drawOrder.map((i) => {
        const p = points[i];
        if (p.label === undefined) return null;
        const r = rOf(p);
        const big = r * 2 > textWidth(p.label, theme.fontSizes.label) + theme.space(2);
        const mid = !big && r * 2 > textWidth(p.label, theme.fontSizes.caption) + theme.space(1.5);
        if (!big && !mid) return null;
        const pr = progressAt(frame, fps, popAt(i), 'bouncy');
        const fontSize = big ? theme.fontSizes.label : theme.fontSizes.caption;
        const ink = inkOn(colorOf(p));
        return (
          <text
            key={`l-${i}`}
            x={L.xAt(p.x)}
            y={L.yAt(p.y) + fontSize * 0.35}
            textAnchor="middle"
            fill={ink}
            stroke={colorOf(p)}
            strokeWidth={theme.strokeWidth}
            paintOrder="stroke"
            strokeLinejoin={theme.lineJoin}
            opacity={Math.max(0, Math.min(1, (pr - 0.6) * 3))}
            style={textStyle(fontSize, theme.fontWeights.semibold)}
          >
            {p.label}
          </text>
        );
      })}
    </svg>
  );
};

export default BubbleChart;
