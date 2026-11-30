import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { theme } from '../../theme/theme';
import { easeAt, lifecycle, progressAt, type LifecycleProps } from '../../motion/motion';
import type { ComponentManifest } from '../manifest';
import { decimalsOf, withAlpha } from './numbers';
import {
  AxisTitle,
  Baseline,
  Callout,
  calloutSize,
  chartRootStyle,
  LEGEND_H,
  makeFormatter,
  niceScale,
  seriesColorAt,
  SvgLegend,
  tickLabelWidth,
  XGrid,
  YGrid,
  type NiceScale,
} from './chartKit';

export const manifest: ComponentManifest = {
  name: 'scatter-plot',
  group: 'data',
  oneLine: 'Dots placed by two values, popping in, with an optional trend line',
  useWhen: 'showing whether two measures move together across many items (e.g. height vs weight)',
  notIf: 'a third value matters (size) → bubble-chart; change over time → line-graph',
  slots: ['points[{x, y, label?, group?}]', 'xLabel?', 'yLabel?', 'highlight?{index, label}', 'x/y prefix/suffix?'],
  options: { trend: ['on', 'off'], emphasis: ['highlight-point'] },
  stagings: ['all-at-once', 'build-up', 'focus-and-fade'],
  cost: '3 (+1 with trend)',
  recall: true,
};

export interface ScatterPoint {
  x: number;
  y: number;
  label?: string;
  /** Color group name (legend shows each group once). */
  group?: string;
}

export interface AxisFormat {
  prefix?: string;
  suffix?: string;
  decimals?: number;
}

export interface ScatterPlotProps extends LifecycleProps {
  points: ScatterPoint[];
  width: number;
  height: number;
  xLabel?: string;
  yLabel?: string;
  xFormat?: AxisFormat;
  yFormat?: AxisFormat;
  /** Least-squares trend line that draws on after the dots. */
  trend?: boolean;
  /** Call out one point (index into `points`). */
  highlight?: { index: number; label: string };
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
}

/** Shared geometry for x/y charts (scatter, bubble). */
export const xyLayout = (args: {
  width: number;
  height: number;
  xs: number[];
  ys: number[];
  xFormat: AxisFormat;
  yFormat: AxisFormat;
  xLabel?: string;
  yLabel?: string;
  legend: boolean;
  topExtra: number;
  pad?: number;
  /** Pixels kept free inside the axes (so big bubbles don't cross them). */
  inset?: number;
  xMin?: number;
  xMax?: number;
  yMin?: number;
  yMax?: number;
}) => {
  const { width, height, xs, ys, xFormat, yFormat, xLabel, yLabel, legend, topExtra, pad = 0 } = args;
  const fx = makeFormatter(xFormat.decimals ?? Math.max(...xs.map(decimalsOf)), xFormat.prefix, xFormat.suffix);
  const fy = makeFormatter(yFormat.decimals ?? Math.max(...ys.map(decimalsOf)), yFormat.prefix, yFormat.suffix);
  const range = (vals: number[]): [number, number] => {
    const lo = Math.min(...vals);
    const hi = Math.max(...vals);
    const p = (hi - lo || 1) * pad;
    return [lo - p, hi + p];
  };
  const [x0, x1] = range(xs);
  const [y0, y1] = range(ys);
  const xs_: NiceScale = niceScale(args.xMin ?? x0, args.xMax ?? x1, 5, args.xMin, args.xMax);
  const ys_: NiceScale = niceScale(args.yMin ?? y0, args.yMax ?? y1, 4, args.yMin, args.yMax);
  const cap = theme.fontSizes.caption;
  const titleW = yLabel ? cap * 2 : 0;
  const left = titleW + tickLabelWidth(ys_.ticks, makeFormatter(yFormat.decimals ?? decimalsOf(ys_.step), yFormat.prefix, yFormat.suffix)) + theme.space(2);
  const legendH = legend ? LEGEND_H + theme.space(2) : 0;
  const top = legendH + topExtra;
  const bottom = cap * 2.4 + (xLabel ? cap * 1.8 : 0);
  const right = theme.space(4);
  const plotW = Math.max(1, width - left - right);
  const plotH = Math.max(1, height - top - bottom);
  const inset = args.inset ?? 0;
  const xAt = (v: number): number => left + inset + ((v - xs_.min) / (xs_.max - xs_.min || 1)) * (plotW - inset * 2);
  const yAt = (v: number): number => top + inset + (1 - (v - ys_.min) / (ys_.max - ys_.min || 1)) * (plotH - inset * 2);
  // Tick labels use the step's precision (e.g. 50, 60 — not 50.0) unless decimals are given.
  const fxTick = makeFormatter(xFormat.decimals ?? decimalsOf(xs_.step), xFormat.prefix, xFormat.suffix);
  const fyTick = makeFormatter(yFormat.decimals ?? decimalsOf(ys_.step), yFormat.prefix, yFormat.suffix);
  return { fx, fy, fxTick, fyTick, xs: xs_, ys: ys_, left, top, plotW, plotH, xAt, yAt, titleW, legendH };
};

export const groupsOf = (pts: { group?: string }[]): string[] => {
  const out: string[] = [];
  for (const p of pts) if (p.group !== undefined && !out.includes(p.group)) out.push(p.group);
  return out;
};

export const ScatterPlot: React.FC<ScatterPlotProps> = ({
  points,
  width,
  height,
  xLabel,
  yLabel,
  xFormat = {},
  yFormat = {},
  trend = false,
  highlight,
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
  const colorOf = (p: ScatterPoint): string => (p.group === undefined ? theme.colors.primary : seriesColorAt(groups.indexOf(p.group)));
  const L = xyLayout({
    width,
    height,
    xs: points.map((p) => p.x),
    ys: points.map((p) => p.y),
    xFormat,
    yFormat,
    xLabel,
    yLabel,
    legend: groups.length > 1,
    topExtra: theme.space(2),
    pad: 0.04,
    xMin,
    xMax,
    yMin,
    yMax,
  });
  const baselineY = L.top + L.plotH;

  // ── Timing: dots pop left → right ──
  const order = points.map((_, i) => i).sort((a, b) => points[a].x - points[b].x);
  const rank = new Array<number>(n);
  order.forEach((idx, k) => {
    rank[idx] = k;
  });
  const dotStagger = Math.min(3, 45 / n);
  const dotsStart = startFrame + 10;
  const dotAt = (i: number): number => dotsStart + rank[i] * dotStagger;
  const dotsDone = dotsStart + (n - 1) * dotStagger + 10;
  const trendStart = dotsDone;
  const trendDraw = easeAt(frame, trendStart, 30);
  const hlStart = trend ? trendStart + 24 : dotsDone;
  const hlP = highlight ? progressAt(frame, fps, hlStart, 'bouncy') : 0;
  const dotR = theme.strokeWidth * 2.5;

  // ── Trend (least squares), clipped to the plot box ──
  let trendLine: { x1: number; y1: number; x2: number; y2: number } | null = null;
  if (trend && n >= 2) {
    const mx = points.reduce((s, p) => s + p.x, 0) / n;
    const my = points.reduce((s, p) => s + p.y, 0) / n;
    const sxx = points.reduce((s, p) => s + (p.x - mx) ** 2, 0);
    const sxy = points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0);
    const slope = sxx === 0 ? 0 : sxy / sxx;
    const at = (x: number): number => my + slope * (x - mx);
    const xa = Math.min(...points.map((p) => p.x));
    const xb = Math.max(...points.map((p) => p.x));
    trendLine = { x1: L.xAt(xa), y1: L.yAt(at(xa)), x2: L.xAt(xb), y2: L.yAt(at(xb)) };
  }

  const hp = highlight && highlight.index >= 0 && highlight.index < n ? points[highlight.index] : undefined;

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={chartRootStyle(exit)}>
      {groups.length > 1 && (
        <SvgLegend
          items={groups.map((g, k) => ({ label: g, color: seriesColorAt(k) }))}
          x={L.left}
          opacityOf={(k) => Math.min(1, progressAt(frame, fps, startFrame + k * 4, 'snappy')) * enter}
        />
      )}
      <YGrid ticks={L.ys.ticks} yAt={L.yAt} left={L.left} plotW={L.plotW} progress={enter} fmt={(v) => L.fyTick(v)} baseline={L.ys.min} />
      <XGrid ticks={L.xs.ticks} xAt={L.xAt} top={L.top} plotH={L.plotH} progress={enter} fmt={(v) => L.fxTick(v)} skip={L.xs.min} />
      <Baseline x={L.left} y={baselineY} w={L.plotW} progress={enter} />
      <Baseline x={L.left} y={L.top} w={L.plotH} progress={enter} vertical />
      {yLabel && <AxisTitle x={theme.fontSizes.caption * 0.8} y={L.top + L.plotH / 2} text={yLabel} opacity={enter} rotate />}
      {xLabel && <AxisTitle x={L.left + L.plotW / 2} y={height - theme.fontSizes.caption * 0.3} text={xLabel} opacity={enter} />}

      {points.map((p, i) => {
        const pr = progressAt(frame, fps, dotAt(i), 'bouncy');
        const isHl = hp !== undefined && highlight?.index === i;
        const dim = hp && !isHl ? 1 - 0.5 * Math.min(1, hlP) : 1;
        return (
          <circle
            key={`p-${i}`}
            cx={L.xAt(p.x)}
            cy={L.yAt(p.y)}
            r={dotR * Math.max(0, pr)}
            fill={withAlpha(colorOf(p), 0.85)}
            stroke={theme.colors.background}
            strokeWidth={theme.strokeWidth / 2}
            opacity={dim}
          />
        );
      })}

      {trendLine && trendDraw > 0 && (
        <line
          x1={trendLine.x1}
          y1={trendLine.y1}
          x2={trendLine.x1 + (trendLine.x2 - trendLine.x1) * trendDraw}
          y2={trendLine.y1 + (trendLine.y2 - trendLine.y1) * trendDraw}
          stroke={theme.colors.secondary}
          strokeWidth={theme.strokeWidth}
          strokeLinecap={theme.lineCap}
        />
      )}

      {hp && highlight && (() => {
        const x = L.xAt(hp.x);
        const y = L.yAt(hp.y);
        const valueText = `${L.fx(hp.x)} · ${L.fy(hp.y)}`;
        const { w, h } = calloutSize(valueText, highlight.label);
        const gap = theme.space(3);
        const above = y - h - gap >= L.top - theme.space(1);
        const cxRaw = x + gap;
        const cx = cxRaw + w > L.left + L.plotW ? x - gap - w : cxRaw;
        const cy = above ? y - h - gap : y + gap;
        return (
          <g>
            <circle cx={x} cy={y} r={dotR * 2.4 * hlP} fill={withAlpha(theme.colors.text, 0.18)} />
            <circle cx={x} cy={y} r={dotR * 1.3 * Math.min(1.2, hlP)} fill={colorOf(hp)} stroke={theme.colors.text} strokeWidth={theme.strokeWidth} />
            <Callout x={cx} y={cy} valueText={valueText} label={highlight.label} progress={hlP} />
          </g>
        );
      })()}
    </svg>
  );
};

export default ScatterPlot;
